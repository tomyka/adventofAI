-- Persona findings: private member emails (#10), first hand-in time (R-16), no second spin after a
-- re-score (R-14, #4), treat renames that keep the treats already won (#4), winners among players only
-- and no delete of a day that gave out treats (#16), the team day (R-22) and security review fixes.

-- ---------- #10: emails and admin flags are for admins only ----------
-- Column privileges hide email and is_admin from every API caller; a signed-in member still reads
-- the safe columns through members_read, learns their own role from my_member_id() and is_admin(),
-- and an admin reads full rows through admin_members().
revoke all on public.members from anon;
revoke select on public.members from authenticated;
grant select (id, name, plays, hidden, sort, created_at) on public.members to authenticated;

-- TRUNCATE ignores row level security, so the API roles never get it
revoke truncate, references, trigger on public.members, public.settings, public.submissions, public.evaluations
  from authenticated, anon;

create function public.admin_members() returns setof public.members
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'only an admin can read members'; end if;
  return query select * from public.members m order by m.sort, m.created_at;
end $$;

revoke all on function public.admin_members() from public, anon;
grant execute on function public.admin_members() to authenticated;

-- ---------- R-16: an edit keeps the first hand-in time ----------
alter table public.submissions add column edited_at timestamptz;

create function public.submissions_keep_first_time() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.submitted_at := old.submitted_at;
  if (new.link, new.what, new.prompt, new.bonus) is distinct from (old.link, old.what, old.prompt, old.bonus) then
    new.edited_at := now();
  else
    new.edited_at := old.edited_at;
  end if;
  return new;
end $$;

revoke all on function public.submissions_keep_first_time() from public, anon, authenticated;

create trigger submissions_keep_first_time before update on public.submissions
  for each row execute function public.submissions_keep_first_time();

-- a first hand-in gets the server time, so nobody backdates it; only the service role (persona seeds)
-- and the table owner may set a past time. current_user is the role PostgREST switched to for the request.
-- Beware: inside a SECURITY DEFINER function current_user is its owner (postgres), so a definer function
-- that inserts into submissions skips this clamp and must set submitted_at itself.
create function public.submissions_first_time_now() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('service_role', 'postgres') then
    new.submitted_at := now();
    new.edited_at := null;
  end if;
  return new;
end $$;

revoke all on function public.submissions_first_time_now() from public, anon, authenticated;

create trigger submissions_first_time_now before insert on public.submissions
  for each row execute function public.submissions_first_time_now();

drop function public.submission_status();
create function public.submission_status()
returns table (day int, member_id uuid, submitted_at timestamptz, edited_at timestamptz, bonus boolean)
language sql stable security definer set search_path = '' as $$
  select s.day, s.member_id, s.submitted_at, s.edited_at, s.bonus from public.submissions s where public.is_member()
$$;

revoke all on function public.submission_status() from public, anon;
grant execute on function public.submission_status() to authenticated;

-- ---------- R-14, #16: a re-score after a spin closes the wheel for that day ----------
-- A day never gives out more treats than its first spins. Treats are given only by spin_wheel and
-- renamed only by save_treats; both are SECURITY DEFINER, so inside them current_user is the owner
-- (postgres). For every API caller (the admin included):
--   - a new score starts with no treats given and the wheel open (insert trigger);
--   - an update keeps treats_won as it was, and changing the scores or bonus after a treat was given
--     closes the wheel for good (update trigger);
--   - a day that gave out treats cannot be deleted, and no scored day moves to another day number,
--     so the day cannot be scored again with a fresh wheel (delete and update triggers).
-- The service role (persona seeds) and the owner may seed treats and delete; the update rules hold for all.
alter table public.evaluations add column treats_closed boolean not null default false;

create function public.evaluations_keep_treats() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.day <> old.day then raise exception 'a scored day cannot move to another day'; end if;
  if current_user in ('service_role', 'postgres') then
    -- every treat already given stays; spin_wheel adds one, save_treats may rename one
    new.treats_won := old.treats_won || new.treats_won;
  else
    new.treats_won := old.treats_won;
  end if;
  new.treats_closed := old.treats_closed or (old.treats_won <> '{}'::jsonb
    and (new.scores is distinct from old.scores or new.bonus is distinct from old.bonus));
  return new;
end $$;

revoke all on function public.evaluations_keep_treats() from public, anon, authenticated;

create trigger evaluations_keep_treats before update on public.evaluations
  for each row execute function public.evaluations_keep_treats();

create function public.evaluations_start_empty() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('service_role', 'postgres') then
    new.treats_won := '{}'::jsonb;
    new.treats_closed := false;
  end if;
  return new;
end $$;

revoke all on function public.evaluations_start_empty() from public, anon, authenticated;

create trigger evaluations_start_empty before insert on public.evaluations
  for each row execute function public.evaluations_start_empty();

-- deleting a day that gave out treats and scoring it again would reopen the wheel and lose the record
create function public.evaluations_keep_given_days() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('service_role', 'postgres') and old.treats_won <> '{}'::jsonb then
    raise exception 'day % gave out treats and cannot be deleted', old.day;
  end if;
  return old;
end $$;

revoke all on function public.evaluations_keep_given_days() from public, anon, authenticated;

create trigger evaluations_keep_given_days before delete on public.evaluations
  for each row execute function public.evaluations_keep_given_days();

-- ---------- R-22: on the team day everyone who handed in wins ----------
-- Mirrors `team: 1` in src/lib/content.ts, which is on day 20 (the 20th task in D). Move both together.
create function public.team_day(d int) returns boolean
language sql immutable set search_path = '' as $$
  select d = 20
$$;

revoke all on function public.team_day(int) from public, anon, authenticated;

-- ---------- security review: the policy helpers are for signed-in callers ----------
-- Only the row policies (all `to authenticated`) call these; the signed-out welcome page never does.
revoke all on function public.day_open(int) from public, anon;
grant execute on function public.day_open(int) to authenticated;
revoke all on function public.is_evaluated(int) from public, anon;
grant execute on function public.is_evaluated(int) to authenticated;

-- same as before, plus the closed-wheel check after "already won" so a winner still gets their treat back,
-- a caller check that also refuses strangers, winners among players only (#16), the team day (R-22),
-- day 24 counting double, and a lock on the treat list so two days cannot take the last treat at once
create or replace function public.spin_wheel(d int, winner uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  e public.evaluations;
  best numeric;
  mine numeric;
  pool text[];
  pick text;
begin
  -- coalesce: for a stranger my_member_id() is null, and "not null" would let the call through
  if not (public.is_admin() or coalesce(public.my_member_id() = winner, false)) then
    raise exception 'only the winner or an admin can spin';
  end if;
  select * into e from public.evaluations where day = d for update;
  if not found then raise exception 'day % is not scored yet', d; end if;
  if e.treats_won ? winner::text then return e.treats_won ->> winner::text; end if;
  if e.treats_closed then raise exception 'no more spins for day %', d; end if;

  -- points per player, as score() and winners() in src/lib/game.ts count them: players only (plays and
  -- not hidden, as players()), only if they handed in; the four criteria plus BONUS = 2 for the bonus
  -- task, all doubled on day 24 (`dbl` in content.ts), so the bonus is worth bonusPoints(d): 2, or 4 on day 24
  select max(p), max(p) filter (where id = winner) into best, mine from (
    select m.id,
      ((select coalesce(sum(x::numeric), 0) from jsonb_array_elements_text(coalesce(e.scores -> m.id::text, '[]')) x)
        + case when coalesce((e.bonus ->> m.id::text)::boolean, false) then 2 else 0 end)
      * case when d = 24 then 2 else 1 end as p
    from public.members m
    where m.plays and not m.hidden
      and exists (select 1 from public.submissions s where s.day = d and s.member_id = m.id)
  ) t;
  -- the winners are the players with the most points; on the team day every player who handed in (R-22)
  if mine is null or coalesce(best, 0) = 0 or (mine < best and not public.team_day(d)) then
    raise exception 'not a winner of day %', d;
  end if;

  -- one spin at a time counts the treats left, so two days' winners cannot both take the last one
  perform 1 from public.settings where id = 1 for update;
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

-- ---------- #4: renaming a treat keeps the treats already won ----------
-- items: [{"n": name, "q": quantity, "o": previous name if renamed}]. Treats won are stored by name,
-- so a rename moves every won treat to the new name in the same transaction. Returns the saved list.
create function public.save_treats(items jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  it jsonb;
  n text;
  o text;
  q numeric;
  clean jsonb := '[]'::jsonb;
  renames jsonb := '{}'::jsonb;
begin
  if not public.is_admin() then raise exception 'only an admin can save treats'; end if;
  if jsonb_typeof(items) is distinct from 'array' then raise exception 'treats must be a list'; end if;
  if jsonb_array_length(items) > 60 then raise exception 'too many treats'; end if;

  for it in select value from jsonb_array_elements(items) loop
    if jsonb_typeof(it -> 'n') is distinct from 'string' or btrim(it ->> 'n') = '' then
      raise exception 'treat name is empty';
    end if;
    n := btrim(it ->> 'n');
    if length(n) > 60 then raise exception 'treat name is longer than 60 characters'; end if;
    if clean @> jsonb_build_array(jsonb_build_object('n', n)) then raise exception 'duplicate treat name %', n; end if;

    if jsonb_typeof(it -> 'q') is distinct from 'number' then
      raise exception 'treat quantity must be a whole number from 0 to 99';
    end if;
    q := (it ->> 'q')::numeric;
    if q <> trunc(q) or q < 0 or q > 99 then raise exception 'treat quantity must be a whole number from 0 to 99'; end if;

    if jsonb_typeof(it -> 'o') = 'string' and it ->> 'o' <> n then
      o := it ->> 'o';
      if renames ? o then raise exception 'duplicate previous treat name %', o; end if;
      renames := renames || jsonb_build_object(o, n);
    elsif jsonb_typeof(it -> 'o') not in ('string', 'null') then
      raise exception 'previous treat name must be text';
    end if;

    clean := clean || jsonb_build_array(jsonb_build_object('n', n, 'q', q::int));
  end loop;

  -- one pass over each day, so swapping two names renames every treat exactly once
  if renames <> '{}'::jsonb then
    update public.evaluations ev
      set treats_won = (select jsonb_object_agg(w.key, coalesce(renames ->> w.value, w.value))
                        from jsonb_each_text(ev.treats_won) w)
      where exists (select 1 from jsonb_each_text(ev.treats_won) w where renames ? w.value);
  end if;
  update public.settings set treats = clean, updated_at = now() where id = 1;
  return clean;
end $$;

revoke all on function public.save_treats(jsonb) from public, anon;
grant execute on function public.save_treats(jsonb) to authenticated;
