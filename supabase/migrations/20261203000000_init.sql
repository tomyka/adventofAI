-- AI advento kalendorius: family data with roles enforced by row level security.
-- Identity comes from the verified Google email in the Supabase JWT; the admin links
-- each email to a member row, so nobody can act as somebody else.

create table public.members (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and email like '%@%'),
  name text not null check (length(name) between 1 and 24),
  plays boolean not null default true,      -- takes part in the daily tasks
  is_admin boolean not null default false,  -- scores, edits settings and members
  hidden boolean not null default false,    -- left the game; history stays
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  season_year int not null default 2026,
  unlock_all boolean not null default false,
  model text not null default 'google/gemini-3.5-flash',
  day_models jsonb not null default '{}'::jsonb,       -- {"21": "anthropic/claude-sonnet-5.5"}
  gemini_days int[] not null default '{}',             -- days done in the Gemini app instead
  skill_url text check (skill_url is null or skill_url ~ '^https://(gemini\.google\.com|g\.co)/'),
  treats jsonb not null default '[]'::jsonb,           -- [{"n": "Šokoladas", "q": 3}]
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

create table public.submissions (
  day int not null check (day between 1 and 24),
  member_id uuid not null references public.members (id) on delete cascade,
  link text check (link is null or link ~ '^https://'),
  what text check (length(what) <= 4000),
  prompt text check (length(prompt) <= 4000),
  bonus boolean not null default false,
  html text check (length(html) <= 300000),
  img text check (length(img) <= 400000),
  submitted_at timestamptz not null default now(),
  primary key (day, member_id),
  check (coalesce(link, '') <> '' or coalesce(what, '') <> '' or coalesce(html, '') <> '' or coalesce(img, '') <> '')
);

create table public.evaluations (
  day int primary key check (day between 1 and 24),
  scores jsonb not null,       -- {"<member uuid>": [idea, done, ai, effort]} each 1..5
  bonus jsonb not null default '{}'::jsonb,
  treats_won jsonb not null default '{}'::jsonb,
  evaluated_at timestamptz not null default now()
);

create table public.chats (
  day int not null check (day between 1 and 24),
  member_id uuid not null references public.members (id) on delete cascade,
  messages jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (day, member_id)
);

-- ---------- helpers (security definer so policies can read members without recursion) ----------
create function public.my_member_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.members where email = lower(auth.jwt() ->> 'email') and not hidden
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.members
    where email = lower(auth.jwt() ->> 'email') and not hidden), false)
$$;

create function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.my_member_id() is not null
$$;

-- a day opens at local midnight in Lithuania on December <day> of the season
create function public.day_open(d int) returns boolean
language sql stable security definer set search_path = '' as $$
  select s.unlock_all or (now() at time zone 'Europe/Vilnius')::date >= make_date(s.season_year, 12, d)
  from public.settings s where s.id = 1
$$;

create function public.is_evaluated(d int) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.evaluations where day = d)
$$;

-- ---------- row level security ----------
alter table public.members enable row level security;
alter table public.settings enable row level security;
alter table public.submissions enable row level security;
alter table public.evaluations enable row level security;
alter table public.chats enable row level security;

create policy members_read on public.members for select to authenticated using (public.is_member());
create policy members_admin_write on public.members for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy settings_read on public.settings for select to authenticated using (public.is_member());
create policy settings_admin_write on public.settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- own work always; everybody's work once the day is scored, so nobody copies before that
create policy subs_read on public.submissions for select to authenticated using (
  public.is_admin() or member_id = public.my_member_id() or public.is_evaluated(day));
create policy subs_insert on public.submissions for insert to authenticated with check (
  member_id = public.my_member_id() and public.day_open(day) and not public.is_evaluated(day));
create policy subs_update on public.submissions for update to authenticated
  using (member_id = public.my_member_id() and not public.is_evaluated(day))
  with check (member_id = public.my_member_id() and public.day_open(day) and not public.is_evaluated(day));

create policy evals_read on public.evaluations for select to authenticated using (public.is_member());
create policy evals_admin_write on public.evaluations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy chats_own on public.chats for all to authenticated
  using (member_id = public.my_member_id())
  with check (member_id = public.my_member_id() and public.day_open(day));

-- who has handed in what day (no content), for the "Pateikta / Dar nepateikė" cards
create function public.submission_status()
returns table (day int, member_id uuid, submitted_at timestamptz, bonus boolean)
language sql stable security definer set search_path = '' as $$
  select s.day, s.member_id, s.submitted_at, s.bonus from public.submissions s where public.is_member()
$$;

-- the day's winner (or an admin) spins the treat wheel; the server picks the treat
create function public.spin_wheel(d int, winner uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  e public.evaluations;
  pts jsonb;
  best numeric;
  mine numeric;
  pool text[];
  pick text;
begin
  if not (public.is_admin() or public.my_member_id() = winner) then
    raise exception 'only the winner or an admin can spin';
  end if;
  select * into e from public.evaluations where day = d for update;
  if not found then raise exception 'day % is not scored yet', d; end if;
  if e.treats_won ? winner::text then return e.treats_won ->> winner::text; end if;

  -- points per member: sum of the four criteria plus 2 for the bonus, only if they handed in
  select max(p), max(p) filter (where m = winner::text) into best, mine from (
    select k as m,
      (select coalesce(sum(x::numeric), 0) from jsonb_array_elements_text(v) x)
      + case when (e.bonus ->> k)::boolean then 2 else 0 end as p
    from jsonb_each(e.scores) as t(k, v)
    where exists (select 1 from public.submissions s where s.day = d and s.member_id = k::uuid)
  ) t;
  if mine is null or mine < best or best = 0 then raise exception 'not a winner of day %', d; end if;

  -- treats still left: bought quantity minus treats already won across all days
  select array_agg(n) into pool from (
    select t ->> 'n' as n, generate_series(1, greatest(0,
      (t ->> 'q')::int - (select count(*) from public.evaluations ev, jsonb_each_text(ev.treats_won) w
                          where w.value = t ->> 'n'))) as i
    from public.settings s, jsonb_array_elements(s.treats) t where s.id = 1
  ) left_treats;
  if pool is null then raise exception 'no treats left'; end if;
  pick := pool[1 + floor(random() * array_length(pool, 1))::int];
  update public.evaluations set treats_won = treats_won || jsonb_build_object(winner::text, pick) where day = d;
  return pick;
end $$;

revoke all on function public.spin_wheel(int, uuid) from public, anon;
grant execute on function public.spin_wheel(int, uuid) to authenticated;
revoke all on function public.submission_status() from public, anon;
grant execute on function public.submission_status() to authenticated;
