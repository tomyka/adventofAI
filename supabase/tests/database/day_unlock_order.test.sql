-- R-33 (#28): a day takes a new hand-in only after the day before is done. Run with `supabase test db`.
begin;
select plan(16);

-- fixtures (as the table owner): an admin who does not play, two players, one stranger who has no row
delete from public.evaluations;
delete from public.submissions;
delete from public.members;
insert into public.members (id, email, name, plays, is_admin) values
  ('00000000-0000-0000-0000-00000000000a', 'tata@x.lt', 'Tėtis', false, true),
  ('00000000-0000-0000-0000-00000000000b', 'p@x.lt', 'Kajus', true, false),
  ('00000000-0000-0000-0000-00000000000c', 'g@x.lt', 'Austėja', true, false);
-- last year's season: every date has passed, so only the order decides; the admin's test switch is off
update public.settings set season_year = extract(year from now() at time zone 'Europe/Vilnius')::int - 1,
  unlock_all = false;

create function pg_temp.as_user(mail text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('email', mail, 'role', 'authenticated')::text, true);
$$;

-- ---------- participant: Kajus ----------
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select is(public.day_unlocked(1), true, 'day 1 needs only its date');
select is(public.day_unlocked(2), false, 'day 2 is locked before day 1 is handed in');
select throws_ok($$insert into public.submissions (day, member_id, what) values (2, '00000000-0000-0000-0000-00000000000b', 'per anksti')$$, '42501', null, 'cannot hand in day 2 before day 1');
select lives_ok($$insert into public.submissions (day, member_id, what) values (1, '00000000-0000-0000-0000-00000000000b', 'pirma')$$, 'hands in day 1');
select is(public.day_unlocked(2), true, 'day 2 unlocks after day 1 is handed in');
select lives_ok($$insert into public.submissions (day, member_id, what) values (2, '00000000-0000-0000-0000-00000000000b', 'antra')$$, 'hands in day 2');
select throws_ok($$insert into public.submissions (day, member_id, what) values (4, '00000000-0000-0000-0000-00000000000b', 'peršoka')$$, '42501', null, 'cannot skip day 3');
update public.submissions set what = 'pataisyta' where day = 1 and member_id = '00000000-0000-0000-0000-00000000000b';
select is((select what from public.submissions where day = 1 and member_id = '00000000-0000-0000-0000-00000000000b'), 'pataisyta', 'editing an earlier hand-in is not affected');

-- ---------- participant who has done nothing: Austėja ----------
select pg_temp.as_user('g@x.lt');
select throws_ok($$insert into public.submissions (day, member_id, what) values (2, '00000000-0000-0000-0000-00000000000c', 'peršoka')$$, '42501', null, 'another player is held to the order too');

-- ---------- admin: follows the order when handing in; scoring closes day 1, which counts as done for someone who missed it ----------
reset role;
set local role authenticated;
select pg_temp.as_user('tata@x.lt');
select throws_ok($$insert into public.submissions (day, member_id, what) values (2, '00000000-0000-0000-0000-00000000000a', 'admino')$$, '42501', null, 'an admin who hands in follows the order as well');
select lives_ok($$insert into public.evaluations (day, scores) values (1, '{"00000000-0000-0000-0000-00000000000b":[5,5,5,5]}')$$, 'admin scores day 1');

select pg_temp.as_user('g@x.lt');
select is(public.day_unlocked(2), true, 'a closed day counts as done, so a player who missed it is not stuck');
select lives_ok($$insert into public.submissions (day, member_id, what) values (2, '00000000-0000-0000-0000-00000000000c', 'pavėluota')$$, 'the player who missed day 1 can hand in day 2');

-- ---------- the test switch skips the order ----------
reset role;
update public.settings set unlock_all = true;
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select lives_ok($$insert into public.submissions (day, member_id, what) values (5, '00000000-0000-0000-0000-00000000000b', 'bandymas')$$, 'unlock_all skips the order');

-- ---------- the date still counts, and strangers and anonymous get nothing ----------
reset role;
update public.settings set unlock_all = false, season_year = extract(year from now() at time zone 'Europe/Vilnius')::int + 1;
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select is(public.day_unlocked(1), false, 'a day whose date has not come stays locked whatever else is done');
reset role;
-- checked through the privilege, not by calling it: a refused call as anon crashes this local Postgres (it does so for day_open too)
select is(has_function_privilege('anon', 'public.day_unlocked(int)', 'execute'), false, 'anonymous cannot call it');

select * from finish();
rollback;
