-- R-33 (#28): a player hands in a day only after finishing the day before.
-- Day N takes a new hand-in when its date has come (day_open) AND the day before is done:
-- this member handed it in, or it is closed by scoring (then it counts as missed, so nobody is stuck).
-- Day 1 needs only its date. unlock_all (the admin's test switch) skips the order, as it skips the date.
-- Only inserts follow the order: editing an earlier hand-in is not affected (subs_update is unchanged).
create function public.day_unlocked(d int) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.day_open(d) and (
    coalesce((select s.unlock_all from public.settings s where s.id = 1), false)
    or d = 1
    or exists (select 1 from public.submissions x where x.day = d - 1 and x.member_id = public.my_member_id())
    or public.is_evaluated(d - 1)
  )
$$;
revoke all on function public.day_unlocked(int) from public, anon;
grant execute on function public.day_unlocked(int) to authenticated;

drop policy subs_insert on public.submissions;
create policy subs_insert on public.submissions for insert to authenticated with check (
  member_id = public.my_member_id() and public.day_unlocked(day) and not public.is_evaluated(day));
