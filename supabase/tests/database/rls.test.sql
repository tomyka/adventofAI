-- Role checks for the family calendar, run with `supabase test db`.
begin;
select plan(23);

-- fixtures (as the table owner); start from an empty family, everything rolls back at the end
delete from public.evaluations;
delete from public.members;
insert into public.members (id, email, name, plays, is_admin) values
  ('00000000-0000-0000-0000-00000000000a', 'tata@x.lt', 'Tėtis', false, true),
  ('00000000-0000-0000-0000-00000000000b', 'p@x.lt', 'Paulius', true, false),
  ('00000000-0000-0000-0000-00000000000c', 'g@x.lt', 'Goda', true, false);
update public.settings set season_year = extract(year from now() at time zone 'Europe/Vilnius')::int,
  treats = '[{"n":"Šokoladas","q":1}]';
-- pretend today is December 3 of the season by unlocking nothing and only using days 1..3 when open
update public.settings set unlock_all = false;
insert into public.submissions (day, member_id, what) values (1, '00000000-0000-0000-0000-00000000000c', 'Godos darbas');

create function pg_temp.as_user(mail text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('email', mail, 'role', 'authenticated')::text, true);
$$;
-- day 1 must be open for the tests: unlock everything for the participant part
update public.settings set unlock_all = true;

-- ---------- participant: Paulius ----------
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select is((select count(*) from public.members)::int, 3, 'participant sees the family list');
select lives_ok($$insert into public.submissions (day, member_id, what) values (1, '00000000-0000-0000-0000-00000000000b', 'mano')$$, 'participant hands in own work');
select throws_ok($$insert into public.submissions (day, member_id, what) values (2, '00000000-0000-0000-0000-00000000000c', 'apgaulė')$$, '42501', null, 'participant cannot hand in for someone else');
select is((select count(*) from public.submissions where member_id = '00000000-0000-0000-0000-00000000000c')::int, 0, 'other work hidden before scoring');
select is((select count(*) from public.submission_status() where day = 1)::int, 2, 'status of everyone is visible without content');
select throws_ok($$insert into public.evaluations (day, scores) values (1, '{}')$$, '42501', null, 'participant cannot score');
select is((select count(*) from public.settings)::int, 1, 'settings readable');
update public.settings set model = 'hack/model';
reset role;
select isnt((select model from public.settings), 'hack/model', 'participant cannot change settings');
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select lives_ok($$insert into public.chats (day, member_id, messages) values (1, '00000000-0000-0000-0000-00000000000b', '[]')$$, 'participant saves own chat');
select throws_ok($$insert into public.chats (day, member_id, messages) values (1, '00000000-0000-0000-0000-00000000000c', '[]')$$, '42501', null, 'participant cannot write someone else''s chat');
update public.members set is_admin = true where email = 'p@x.lt';
reset role;
select is((select is_admin from public.members where email = 'p@x.lt'), false, 'participant cannot make themself admin');

-- ---------- stranger: signed in with Google, not added by the admin ----------
set local role authenticated;
select pg_temp.as_user('svetimas@x.lt');
select is((select count(*) from public.members)::int, 0, 'stranger sees no members');
select is((select count(*) from public.submission_status())::int, 0, 'stranger sees no status');
select throws_ok($$insert into public.submissions (day, member_id, what) values (1, '00000000-0000-0000-0000-00000000000b', 'x')$$, '42501', null, 'stranger cannot hand in');

-- ---------- anonymous ----------
reset role;
set local role anon;
select is((select count(*) from public.submissions)::int, 0, 'anonymous reads nothing');

-- ---------- admin ----------
reset role;
set local role authenticated;
select pg_temp.as_user('tata@x.lt');
select is((select count(*) from public.submissions where day = 1)::int, 2, 'admin reads all work to score it');
select lives_ok($$insert into public.evaluations (day, scores) values (1, '{"00000000-0000-0000-0000-00000000000b":[5,5,5,5],"00000000-0000-0000-0000-00000000000c":[1,1,1,1]}')$$, 'admin scores the day');

-- ---------- after scoring ----------
select pg_temp.as_user('p@x.lt');
select is((select count(*) from public.submissions where day = 1)::int, 2, 'everyone''s work visible after scoring');
update public.submissions set what = 'pakeista' where day = 1 and member_id = '00000000-0000-0000-0000-00000000000b';
select is((select what from public.submissions where day = 1 and member_id = '00000000-0000-0000-0000-00000000000b'), 'mano', 'own work locked after scoring');

-- ---------- treat wheel ----------
select pg_temp.as_user('g@x.lt');
select throws_ok($$select public.spin_wheel(1, '00000000-0000-0000-0000-00000000000b')$$, 'P0001', 'only the winner or an admin can spin', 'someone else cannot spin the winner''s wheel');
select throws_ok($$select public.spin_wheel(1, '00000000-0000-0000-0000-00000000000c')$$, 'P0001', 'not a winner of day 1', 'a loser cannot spin');
select pg_temp.as_user('p@x.lt');
select is(public.spin_wheel(1, '00000000-0000-0000-0000-00000000000b'), 'Šokoladas', 'winner spins and gets a treat');
select is(public.spin_wheel(1, '00000000-0000-0000-0000-00000000000b'), 'Šokoladas', 'spinning again returns the same treat, no second prize');

select * from finish();
rollback;
