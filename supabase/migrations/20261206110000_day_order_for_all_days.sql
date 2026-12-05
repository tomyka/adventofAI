-- R-33 holds for every day, also days 1 to 5 (R-34, #32): a player still does the days in order, and on days that are not
-- scored "done" is a one-click marker, a hand-in row with the text "Atlikta". Only day 1 needs just its date.
-- This replaces the day_unlocked() of 20261206100000_first_scored_day.sql, which dropped the order up to day 6.
create or replace function public.day_unlocked(d int) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.day_open(d) and (
    coalesce((select s.unlock_all from public.settings s where s.id = 1), false)
    or d = 1
    or exists (select 1 from public.submissions x where x.day = d - 1 and x.member_id = public.my_member_id())
    or public.is_evaluated(d - 1)
  )
$$;
