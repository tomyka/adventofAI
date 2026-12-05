-- R-34 (#32): scoring starts on day 6. Days 1 to 5 carry the task only.
-- Day 6 needs only its date (no earlier hand-in to wait for), and the first scored day also brings back the
-- letter pieces of days 1 to 5, so the 24 pieces are all back on day 24. Nothing is deleted: hand-ins of days 1 to 5
-- that exist stay, and the app no longer offers or shows them.
create function public.first_scored_day() returns int
language sql immutable as $$ select 6 $$;
revoke all on function public.first_scored_day() from public, anon;
grant execute on function public.first_scored_day() to authenticated;

-- days up to the first scored day need only their date; later days still follow the order of R-33
create or replace function public.day_unlocked(d int) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.day_open(d) and (
    coalesce((select s.unlock_all from public.settings s where s.id = 1), false)
    or d <= public.first_scored_day()
    or exists (select 1 from public.submissions x where x.day = d - 1 and x.member_id = public.my_member_id())
    or public.is_evaluated(d - 1)
  )
$$;

-- pieces back: nothing before the first scored day, then one per scored day plus the five of the unscored days
create or replace function public.letter_revealed() returns int
language sql stable security definer set search_path = '' as $$
  select case when public.is_member() then (
    select case when count(*) = 0 then 0 else least(24, count(*)::int + public.first_scored_day() - 1) end
    from public.evaluations
  ) else 0 end
$$;
