-- Persona findings (#4, #10, #16, R-14, R-16, R-22): closed treat wheel after a re-score, treat renames,
-- first hand-in time, private member emails, winners among players only, the team day, no delete of a
-- day that gave out treats. Run with `supabase test db`.
begin;
select plan(106);

-- fixtures (as the table owner); start from an empty family, everything rolls back at the end
delete from public.evaluations;
delete from public.members;
insert into public.members (id, email, name, plays, is_admin) values
  ('00000000-0000-0000-0000-00000000000a', 'tata@x.lt', 'Tėtis', false, true),
  ('00000000-0000-0000-0000-00000000000b', 'p@x.lt', 'Kajus', true, false),
  ('00000000-0000-0000-0000-00000000000c', 'g@x.lt', 'Austėja', true, false);
update public.settings set unlock_all = true, treats = '[{"n":"Šokoladas","q":5}]';
insert into public.submissions (day, member_id, what) values
  (1, '00000000-0000-0000-0000-00000000000b', 'Kajaus 1'), (1, '00000000-0000-0000-0000-00000000000c', 'Austėjos 1'),
  (2, '00000000-0000-0000-0000-00000000000b', 'Kajaus 2'), (2, '00000000-0000-0000-0000-00000000000c', 'Austėjos 2'),
  (3, '00000000-0000-0000-0000-00000000000b', 'Kajaus 3');
insert into public.submissions (day, member_id, what, submitted_at) values
  (4, '00000000-0000-0000-0000-00000000000b', 'Kajaus 4', '2026-12-04 08:00:00+00'),
  (5, '00000000-0000-0000-0000-00000000000b', 'Kajaus 5', '2026-12-05 08:00:00+00');

create function pg_temp.as_user(mail text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('email', mail, 'role', 'authenticated')::text, true);
$$;

-- =============== #10: member emails and admin flags are for admins only ===============

-- ---------- participant ----------
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select is((select count(*) from (select id, name, plays, hidden, sort, created_at from public.members) t)::int, 3,
  'participant reads names, plays, hidden, sort and join time of the family');
select throws_ok($$select email from public.members$$, '42501', null, 'participant cannot read emails');
select throws_ok($$select is_admin from public.members$$, '42501', null, 'participant cannot read admin flags');
select throws_ok($$select * from public.members$$, '42501', null, 'participant cannot read whole member rows');
select is(public.is_admin(), false, 'participant learns they are not admin');
select is(public.my_member_id(), '00000000-0000-0000-0000-00000000000b'::uuid, 'participant learns their own member id');
select throws_ok($$select * from public.admin_members()$$, 'P0001', 'only an admin can read members', 'participant cannot list members with emails');
update public.members set name = 'Apgavikas' where id = '00000000-0000-0000-0000-00000000000c';
select throws_ok($$update public.members set is_admin = true where email = 'p@x.lt'$$, '42501', null, 'participant cannot find members by email');
reset role;
select is((select name from public.members where id = '00000000-0000-0000-0000-00000000000c'), 'Austėja', 'participant cannot rename another member');

-- ---------- other participant ----------
set local role authenticated;
select pg_temp.as_user('g@x.lt');
select is(public.my_member_id(), '00000000-0000-0000-0000-00000000000c'::uuid, 'other participant learns their own member id');
select throws_ok($$select email from public.members where id = '00000000-0000-0000-0000-00000000000b'$$, '42501', null, 'other participant cannot read Kajus''s email');

-- ---------- stranger ----------
select pg_temp.as_user('svetimas@x.lt');
select is((select count(*) from (select id, name from public.members) t)::int, 0, 'stranger sees no members');
select is(public.is_admin(), false, 'stranger is not admin');
select throws_ok($$select * from public.admin_members()$$, 'P0001', 'only an admin can read members', 'stranger cannot list members with emails');

-- ---------- anonymous ----------
reset role;
set local role anon;
select throws_ok($$select id from public.members$$, '42501', null, 'anonymous cannot read members');
-- privileges are checked, not called: a denied EXECUTE crashes the local Postgres 17.6 image
select is(has_function_privilege('anon', 'public.admin_members()', 'execute'), false, 'anonymous cannot call admin_members');

-- ---------- admin ----------
reset role;
set local role authenticated;
select pg_temp.as_user('tata@x.lt');
select is(public.is_admin(), true, 'admin learns they are admin');
select is((select array_agg(email order by email) from public.admin_members()), array['g@x.lt', 'p@x.lt', 'tata@x.lt'],
  'admin lists members with emails');
select is((select count(*) from public.admin_members() where is_admin)::int, 1, 'admin sees admin flags');
select lives_ok($$insert into public.members (email, name) values ('naujas@x.lt', 'Naujokas')$$, 'admin adds a member');
select lives_ok($$update public.members set name = 'Kajutis', is_admin = false where id = '00000000-0000-0000-0000-00000000000b'$$, 'admin edits a member');
reset role;
select is((select name from public.members where id = '00000000-0000-0000-0000-00000000000b'), 'Kajutis', 'admin edit saved');
delete from public.members where email = 'naujas@x.lt';

-- the API roles never get TRUNCATE, which ignores row level security
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select throws_ok($$truncate public.submissions cascade$$, '42501', null, 'participant cannot empty hand-ins');
select throws_ok($$truncate public.members cascade$$, '42501', null, 'participant cannot empty the family');

-- =============== R-16: an edit keeps the first hand-in time ===============

-- ---------- participant ----------
update public.submissions set submitted_at = now(), edited_at = '2026-12-05 00:00:00+00'
  where day = 4 and member_id = '00000000-0000-0000-0000-00000000000b';
reset role;
select is((select submitted_at from public.submissions where day = 4), '2026-12-04 08:00:00+00'::timestamptz,
  'participant cannot move the hand-in time');
select is((select edited_at from public.submissions where day = 4), null::timestamptz, 'no content change: no edit time, even if sent');
set local role authenticated;
select pg_temp.as_user('p@x.lt');
update public.submissions set what = 'Kajaus 4 pataisytas', submitted_at = now()
  where day = 4 and member_id = '00000000-0000-0000-0000-00000000000b';
reset role;
select is((select submitted_at from public.submissions where day = 4), '2026-12-04 08:00:00+00'::timestamptz,
  'an edit keeps the first hand-in time');
select isnt((select edited_at from public.submissions where day = 4), null, 'an edit records the edit time');
set local role authenticated;
select pg_temp.as_user('p@x.lt');
update public.submissions set edited_at = null where day = 4;
reset role;
select isnt((select edited_at from public.submissions where day = 4), null, 'participant cannot clear the edit time');
-- an upsert, as the app sends it, is an edit too
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select lives_ok($$insert into public.submissions (day, member_id, what, bonus, submitted_at)
  values (5, '00000000-0000-0000-0000-00000000000b', 'Kajaus 5 dar kartą', true, now())
  on conflict (day, member_id) do update set what = excluded.what, bonus = excluded.bonus, submitted_at = excluded.submitted_at$$,
  'participant re-submits with an upsert');
reset role;
select is((select submitted_at from public.submissions where day = 5), '2026-12-05 08:00:00+00'::timestamptz,
  'an upsert keeps the first hand-in time');
select isnt((select edited_at from public.submissions where day = 5), null, 'an upsert that changes the work records the edit time');
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select isnt((select edited_at from public.submission_status() where day = 4), null, 'participant sees the edit time in the status');

-- a first hand-in cannot be backdated by a participant
select lives_ok($$insert into public.submissions (day, member_id, what, submitted_at, edited_at)
  values (6, '00000000-0000-0000-0000-00000000000b', 'Kajaus 6', '2026-12-01 00:00:00+00', '2026-12-01 00:00:00+00')$$,
  'participant hands in with a past time');
reset role;
select is((select submitted_at from public.submissions where day = 6), now(), 'participant''s hand-in time is the server time');
select is((select edited_at from public.submissions where day = 6), null::timestamptz, 'a first hand-in has no edit time');
-- the service role (persona seeds) may backdate
set local role service_role;
insert into public.submissions (day, member_id, what, submitted_at)
  values (7, '00000000-0000-0000-0000-00000000000b', 'Kajaus 7', '2026-12-01 00:00:00+00');
reset role;
select is((select submitted_at from public.submissions where day = 7), '2026-12-01 00:00:00+00'::timestamptz,
  'service role keeps a backdated hand-in time');
set local role authenticated;
select pg_temp.as_user('p@x.lt');

-- ---------- other participant ----------
select pg_temp.as_user('g@x.lt');
update public.submissions set what = 'apgaulė' where day = 4 and member_id = '00000000-0000-0000-0000-00000000000b';
select isnt((select edited_at from public.submission_status() where day = 4 and member_id = '00000000-0000-0000-0000-00000000000b'), null,
  'other participant sees that Kajus edited');
reset role;
select is((select what from public.submissions where day = 4), 'Kajaus 4 pataisytas', 'other participant cannot edit Kajus''s work');

-- ---------- stranger and anonymous ----------
set local role authenticated;
select pg_temp.as_user('svetimas@x.lt');
select is((select count(*) from public.submission_status())::int, 0, 'stranger sees no status');
reset role;
set local role anon;
select is(has_function_privilege('anon', 'public.submission_status()', 'execute'), false, 'anonymous cannot call submission_status');

-- =============== R-14: a re-score after a spin closes the wheel for that day ===============
reset role;
set local role authenticated;
select pg_temp.as_user('tata@x.lt');
-- day 1: a tie; day 2: Kajus wins; day 3: only Kajus handed in
insert into public.evaluations (day, scores) values
  (1, '{"00000000-0000-0000-0000-00000000000b":[5,5,5,5],"00000000-0000-0000-0000-00000000000c":[5,5,5,5]}'),
  (2, '{"00000000-0000-0000-0000-00000000000b":[5,5,5,5],"00000000-0000-0000-0000-00000000000c":[1,1,1,1]}'),
  (3, '{"00000000-0000-0000-0000-00000000000b":[3,3,3,3]}');

-- ---------- stranger on an open day ----------
select pg_temp.as_user('svetimas@x.lt');
select throws_ok($$select public.spin_wheel(3, '00000000-0000-0000-0000-00000000000b')$$, 'P0001', 'only the winner or an admin can spin',
  'stranger cannot spin for the winner of an open day');

-- ---------- participant ----------
select pg_temp.as_user('p@x.lt');
select is(public.spin_wheel(1, '00000000-0000-0000-0000-00000000000b'), 'Šokoladas', 'tie on day 1: Kajus spins');
update public.evaluations set scores = '{"00000000-0000-0000-0000-00000000000b":[1,1,1,1]}' where day = 1;
reset role;
select is((select treats_closed from public.evaluations where day = 1), false, 'participant cannot re-score and close the wheel');
set local role authenticated;

-- ---------- admin: saving the same scores again is not a re-score ----------
select pg_temp.as_user('tata@x.lt');
update public.evaluations set evaluated_at = now(),
  scores = '{"00000000-0000-0000-0000-00000000000c":[5,5,5,5],"00000000-0000-0000-0000-00000000000b":[5,5,5,5]}' where day = 1;
select is((select treats_closed from public.evaluations where day = 1), false, 'same scores saved again: wheel stays open');

-- ---------- other participant: the other tied winner still spins (R-5) ----------
select pg_temp.as_user('g@x.lt');
select is(public.spin_wheel(1, '00000000-0000-0000-0000-00000000000c'), 'Šokoladas', 'tie on day 1: Austėja spins too');

-- ---------- admin re-scores day 2 after Kajus spun ----------
select pg_temp.as_user('p@x.lt');
select is(public.spin_wheel(2, '00000000-0000-0000-0000-00000000000b'), 'Šokoladas', 'day 2: Kajus spins');
select pg_temp.as_user('tata@x.lt');
select lives_ok($$update public.evaluations set
  scores = '{"00000000-0000-0000-0000-00000000000b":[1,1,1,1],"00000000-0000-0000-0000-00000000000c":[5,5,5,5]}' where day = 2$$,
  'admin re-scores day 2 after the spin');
select is((select treats_closed from public.evaluations where day = 2), true, 're-score after a spin closes the wheel');
select is((select treats_won ->> '00000000-0000-0000-0000-00000000000b' from public.evaluations where day = 2), 'Šokoladas',
  'Kajus keeps the treat he won');
select throws_ok($$select public.spin_wheel(2, '00000000-0000-0000-0000-00000000000c')$$, 'P0001', 'no more spins for day 2',
  'admin cannot spin for the new winner');

-- ---------- new winner of day 2 ----------
select pg_temp.as_user('g@x.lt');
select throws_ok($$select public.spin_wheel(2, '00000000-0000-0000-0000-00000000000c')$$, 'P0001', 'no more spins for day 2',
  'the new winner cannot spin a second treat for the day');
select pg_temp.as_user('p@x.lt');
select is(public.spin_wheel(2, '00000000-0000-0000-0000-00000000000b'), 'Šokoladas', 'Kajus still gets his treat name back');

-- ---------- admin cannot undo a given treat or reopen the wheel ----------
select pg_temp.as_user('tata@x.lt');
update public.evaluations set treats_won = '{}', treats_closed = false where day = 2;
select is((select treats_won ? '00000000-0000-0000-0000-00000000000b' from public.evaluations where day = 2), true,
  'a given treat stays recorded');
select is((select treats_closed from public.evaluations where day = 2), true, 'a closed wheel stays closed');
-- the app's upsert after a spin closes the wheel and keeps the treats
select lives_ok($$insert into public.evaluations (day, scores, bonus, treats_won, evaluated_at)
  values (1, '{"00000000-0000-0000-0000-00000000000b":[4,4,4,4],"00000000-0000-0000-0000-00000000000c":[5,5,5,5]}', '{}', '{}', now())
  on conflict (day) do update set scores = excluded.scores, bonus = excluded.bonus, treats_won = excluded.treats_won,
  evaluated_at = excluded.evaluated_at$$, 'admin re-scores day 1 with an upsert');
select is((select treats_closed from public.evaluations where day = 1), true, 'upsert re-score after the spins closes the wheel');
select is((select count(*) from public.evaluations, jsonb_object_keys(treats_won) where day = 1)::int, 2,
  'upsert re-score keeps both tied winners'' treats');
-- a bonus change is a re-score too
select pg_temp.as_user('tata@x.lt');
update public.evaluations set bonus = '{"00000000-0000-0000-0000-00000000000b":true}' where day = 3;
select is((select treats_closed from public.evaluations where day = 3), false, 're-score before any spin keeps the wheel open');
select pg_temp.as_user('p@x.lt');
select is(public.spin_wheel(3, '00000000-0000-0000-0000-00000000000b'), 'Šokoladas', 'day 3: Kajus spins after the early re-score');

-- ---------- stranger and anonymous ----------
select pg_temp.as_user('svetimas@x.lt');
select throws_ok($$select public.spin_wheel(2, '00000000-0000-0000-0000-00000000000c')$$, 'P0001', 'only the winner or an admin can spin',
  'stranger cannot spin');
reset role;
set local role anon;
select is(has_function_privilege('anon', 'public.spin_wheel(int, uuid)', 'execute'), false, 'anonymous cannot spin');

-- =============== #4: renaming a treat keeps the treats already won ===============

-- ---------- participant, other participant, stranger, anonymous ----------
select is(has_function_privilege('anon', 'public.save_treats(jsonb)', 'execute'), false, 'anonymous cannot save treats');
select is(has_function_privilege('authenticated', 'public.save_treats(jsonb)', 'execute'), true, 'signed-in callers reach the admin check');
reset role;
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select throws_ok($$select public.save_treats('[{"n":"Knyga","q":1}]')$$, 'P0001', 'only an admin can save treats', 'participant cannot save treats');
select pg_temp.as_user('g@x.lt');
select throws_ok($$select public.save_treats('[{"n":"Knyga","q":1}]')$$, 'P0001', 'only an admin can save treats', 'other participant cannot save treats');
select pg_temp.as_user('svetimas@x.lt');
select throws_ok($$select public.save_treats('[{"n":"Knyga","q":1}]')$$, 'P0001', 'only an admin can save treats', 'stranger cannot save treats');

-- ---------- admin ----------
select pg_temp.as_user('tata@x.lt');
select lives_ok($$select public.save_treats('[{"n":"Juodas šokoladas","q":5,"o":"Šokoladas"},{"n":"Knyga","q":1}]')$$, 'admin renames a treat');
select is((select treats from public.settings), '[{"n":"Juodas šokoladas","q":5},{"n":"Knyga","q":1}]'::jsonb, 'treats saved without the old name');
select is((select count(*) from public.evaluations, jsonb_each_text(treats_won) w where w.value = 'Juodas šokoladas')::int, 4,
  'every treat won under the old name follows the rename');
select lives_ok($$select public.save_treats('[{"n":"Knyga","q":5,"o":"Juodas šokoladas"},{"n":"Juodas šokoladas","q":1,"o":"Knyga"}]')$$,
  'admin swaps two names');
select is((select count(*) from public.evaluations, jsonb_each_text(treats_won) w where w.value = 'Knyga')::int, 4,
  'a swap renames each treat once');
select throws_ok($$select public.save_treats('[{"n":"Knyga","q":1},{"n":"Knyga ","q":2}]')$$, 'P0001', 'duplicate treat name Knyga',
  'duplicate names refused');
select throws_ok($$select public.save_treats('[{"n":"  ","q":1}]')$$, 'P0001', 'treat name is empty', 'empty name refused');
select throws_ok($$select public.save_treats('[{"n":"Knyga","q":-1}]')$$, 'P0001', 'treat quantity must be a whole number from 0 to 99',
  'negative quantity refused');

-- =============== #16: only players win, as winners() and players() in src/lib/game.ts ===============
reset role;
-- Mama scores but does not play, Ugnė plays but has left (hidden), Nojus plays but hands nothing in
insert into public.members (id, email, name, plays, hidden, is_admin) values
  ('00000000-0000-0000-0000-00000000000d', 'm@x.lt', 'Mama', false, false, false),
  ('00000000-0000-0000-0000-00000000000e', 'h@x.lt', 'Ugnė', true, true, false),
  ('00000000-0000-0000-0000-00000000000f', 'n@x.lt', 'Nojus', true, false, false);
update public.settings set treats = '[{"n":"Saldainis","q":20}]';
insert into public.submissions (day, member_id, what) values
  (8, '00000000-0000-0000-0000-00000000000b', 'Kajaus 8'), (8, '00000000-0000-0000-0000-00000000000c', 'Austėjos 8'),
  (8, '00000000-0000-0000-0000-00000000000d', 'Mamos 8'), (8, '00000000-0000-0000-0000-00000000000e', 'Ugnės 8'),
  (20, '00000000-0000-0000-0000-00000000000b', 'Kajaus 20'), (20, '00000000-0000-0000-0000-00000000000c', 'Austėjos 20'),
  (20, '00000000-0000-0000-0000-00000000000d', 'Mamos 20'),
  (24, '00000000-0000-0000-0000-00000000000b', 'Kajaus 24'), (24, '00000000-0000-0000-0000-00000000000c', 'Austėjos 24');
set local role authenticated;
select pg_temp.as_user('tata@x.lt');
insert into public.evaluations (day, scores, bonus) values
  (8, '{"00000000-0000-0000-0000-00000000000b":[3,3,3,3],"00000000-0000-0000-0000-00000000000c":[1,1,1,1],
        "00000000-0000-0000-0000-00000000000d":[5,5,5,5],"00000000-0000-0000-0000-00000000000e":[5,5,5,5]}', '{}'),
  (20, '{"00000000-0000-0000-0000-00000000000b":[5,5,5,5],"00000000-0000-0000-0000-00000000000c":[1,1,1,1],
         "00000000-0000-0000-0000-00000000000d":[5,5,5,5]}', '{}'),
  (24, '{"00000000-0000-0000-0000-00000000000b":[5,5,5,2],"00000000-0000-0000-0000-00000000000c":[5,5,5,5]}',
       '{"00000000-0000-0000-0000-00000000000b":true}');

-- ---------- a member who does not play ----------
select pg_temp.as_user('m@x.lt');
select throws_ok($$select public.spin_wheel(8, '00000000-0000-0000-0000-00000000000d')$$, 'P0001', 'not a winner of day 8',
  'a member who does not play is never a winner, even with the most points');
-- ---------- admin ----------
select pg_temp.as_user('tata@x.lt');
select throws_ok($$select public.spin_wheel(8, '00000000-0000-0000-0000-00000000000e')$$, 'P0001', 'not a winner of day 8',
  'admin cannot spin for a player who has left');
-- ---------- other participant ----------
select pg_temp.as_user('g@x.lt');
select throws_ok($$select public.spin_wheel(8, '00000000-0000-0000-0000-00000000000c')$$, 'P0001', 'not a winner of day 8',
  'other participant with fewer points is not a winner');
-- ---------- stranger ----------
select pg_temp.as_user('svetimas@x.lt');
select throws_ok($$select public.spin_wheel(8, '00000000-0000-0000-0000-00000000000b')$$, 'P0001', 'only the winner or an admin can spin',
  'stranger cannot spin for the winner among players');
-- ---------- participant ----------
select pg_temp.as_user('p@x.lt');
select is(public.spin_wheel(8, '00000000-0000-0000-0000-00000000000b'), 'Saldainis', 'the best player wins, not the non-players');

-- =============== R-22: on the team day everyone who handed in wins ===============
reset role;
select is(public.team_day(20), true, 'day 20 is the team day, as team: 1 in src/lib/content.ts');
select is(public.team_day(19), false, 'day 19 is not the team day');
set local role authenticated;
-- ---------- other participant: fewer points, still a winner ----------
select pg_temp.as_user('g@x.lt');
select is(public.spin_wheel(20, '00000000-0000-0000-0000-00000000000c'), 'Saldainis', 'team day: Austėja spins with fewer points');
-- ---------- participant ----------
select pg_temp.as_user('p@x.lt');
select is(public.spin_wheel(20, '00000000-0000-0000-0000-00000000000b'), 'Saldainis', 'team day: Kajus spins too');
select is(public.spin_wheel(20, '00000000-0000-0000-0000-00000000000b'), 'Saldainis', 'team day: still one treat each');
reset role;
select is((select count(*) from public.evaluations, jsonb_object_keys(treats_won) where day = 20)::int, 2,
  'team day gave one treat to each of the two players');
set local role authenticated;
-- ---------- a member who does not play ----------
select pg_temp.as_user('m@x.lt');
select throws_ok($$select public.spin_wheel(20, '00000000-0000-0000-0000-00000000000d')$$, 'P0001', 'not a winner of day 20',
  'team day: a member who does not play does not spin');
-- ---------- admin ----------
select pg_temp.as_user('tata@x.lt');
select throws_ok($$select public.spin_wheel(20, '00000000-0000-0000-0000-00000000000f')$$, 'P0001', 'not a winner of day 20',
  'team day: a player who did not hand in does not spin');
-- ---------- stranger ----------
select pg_temp.as_user('svetimas@x.lt');
select throws_ok($$select public.spin_wheel(20, '00000000-0000-0000-0000-00000000000c')$$, 'P0001', 'only the winner or an admin can spin',
  'team day: stranger cannot spin');
-- ---------- anonymous ----------
reset role;
set local role anon;
select is(has_function_privilege('anon', 'public.team_day(int)', 'execute'), false, 'anonymous cannot call team_day');

-- =============== day 24 counts double, bonus included (score() in src/lib/game.ts) ===============
reset role;
set local role authenticated;
-- Kajus (5+5+5+2 + 2) * 2 = 38, Austėja (5+5+5+5) * 2 = 40
select pg_temp.as_user('p@x.lt');
select throws_ok($$select public.spin_wheel(24, '00000000-0000-0000-0000-00000000000b')$$, 'P0001', 'not a winner of day 24',
  'day 24: the bonus is doubled with the rest, so 38 loses to 40');
select pg_temp.as_user('g@x.lt');
select is(public.spin_wheel(24, '00000000-0000-0000-0000-00000000000c'), 'Saldainis', 'day 24: Austėja wins with 40');

-- =============== #16: a scored day with treats given cannot be deleted or reset ===============
-- ---------- participant, other participant, stranger ----------
select pg_temp.as_user('p@x.lt');
delete from public.evaluations where day = 8;
select pg_temp.as_user('g@x.lt');
delete from public.evaluations where day = 8;
select pg_temp.as_user('svetimas@x.lt');
delete from public.evaluations where day = 8;
-- ---------- anonymous ----------
reset role;
set local role anon;
delete from public.evaluations where day = 8;
reset role;
select is((select count(*) from public.evaluations where day = 8)::int, 1, 'only an admin reaches the delete of a scored day');

-- ---------- admin ----------
set local role authenticated;
select pg_temp.as_user('tata@x.lt');
select throws_ok($$delete from public.evaluations where day = 8$$, 'P0001', 'day 8 gave out treats and cannot be deleted',
  'admin cannot delete a day that gave out treats');
select throws_ok($$update public.evaluations set day = 13 where day = 8$$, 'P0001', 'a scored day cannot move to another day',
  'admin cannot move a scored day to another day');
select lives_ok($$insert into public.evaluations (day, scores, treats_won, treats_closed)
  values (11, '{}', '{"00000000-0000-0000-0000-00000000000b":"Saldainis"}', true)$$, 'admin scores a new day sending treats');
select is((select treats_won from public.evaluations where day = 11), '{}'::jsonb, 'a new score starts with no treats given');
select is((select treats_closed from public.evaluations where day = 11), false, 'a new score starts with the wheel open');
update public.evaluations set treats_won = '{"00000000-0000-0000-0000-00000000000b":"Saldainis"}' where day = 11;
select is((select treats_won from public.evaluations where day = 11), '{}'::jsonb, 'admin cannot hand out a treat without the wheel');
select lives_ok($$delete from public.evaluations where day = 11$$, 'admin deletes a scored day that gave out no treats');
reset role;
select is((select count(*) from public.evaluations where day = 11)::int, 0, 'the day without treats is deleted');

-- the service role (persona seeds) may seed a day with treats given
set local role service_role;
insert into public.evaluations (day, scores, treats_won)
  values (12, '{}', '{"00000000-0000-0000-0000-00000000000b":"Saldainis"}');
reset role;
select is((select treats_won ->> '00000000-0000-0000-0000-00000000000b' from public.evaluations where day = 12), 'Saldainis',
  'service role seeds a day with treats given');

-- =============== security review: day_open and is_evaluated are for signed-in callers ===============
select is(has_function_privilege('anon', 'public.day_open(int)', 'execute'), false, 'anonymous cannot call day_open');
select is(has_function_privilege('anon', 'public.is_evaluated(int)', 'execute'), false, 'anonymous cannot call is_evaluated');
select is(has_function_privilege('authenticated', 'public.day_open(int)', 'execute'), true, 'row policies still reach day_open');
select is(has_function_privilege('authenticated', 'public.is_evaluated(int)', 'execute'), true, 'row policies still reach is_evaluated');

select * from finish();
rollback;
