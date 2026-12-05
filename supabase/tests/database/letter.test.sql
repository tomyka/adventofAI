-- Secret letter to Santa: participants read only the pieces that have come back. The first scored day also brings
-- back the five pieces of the unscored days 1 to 5 (R-34). Run with `supabase test db`.
begin;
select plan(14);

delete from public.evaluations;
delete from public.members;
insert into public.members (id, email, name, plays, is_admin) values
  ('00000000-0000-0000-0000-00000000000a', 'tata@x.lt', 'Tėtis', false, true),
  ('00000000-0000-0000-0000-00000000000b', 'p@x.lt', 'Kajus', true, false);
delete from public.letter_pieces;
-- piece i comes back as the (25 - i)th, so the first pieces revealed are pieces 24, 23 and so on;
-- piece 12 is left out so a participant can try to add a valid row
insert into public.letter_pieces (piece, text, rank)
  select i, 'žodis' || i || ' ', 25 - i from generate_series(1, 24) i where i <> 12;

create function pg_temp.as_user(mail text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('email', mail, 'role', 'authenticated')::text, true);
$$;

-- ---------- participant ----------
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select is((select count(*) from public.letter_pieces)::int, 0, 'no scored day: participant sees no piece');
reset role;
insert into public.evaluations (day, scores) values (6, '{}'), (7, '{}');
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select is((select count(*) from public.letter_pieces)::int, 7, 'two scored days: participant sees seven pieces (two plus the five of days 1 to 5)');
select is((select array_agg(piece order by piece) from public.letter_pieces), array[18, 19, 20, 21, 22, 23, 24], 'only the pieces with the lowest ranks');
select is(public.letter_revealed(), 7, 'revealed count is the scored days plus the five of days 1 to 5');
select throws_ok($$insert into public.letter_pieces (piece, text, rank) values (12, 'apgaulė', 13)$$, '42501', null, 'participant cannot add a piece');
select throws_ok($$truncate public.letter_pieces$$, '42501', null, 'participant cannot empty the letter');
update public.letter_pieces set text = 'apgaulė' where piece = 24;
delete from public.letter_pieces where piece = 23;
reset role;
select is((select text from public.letter_pieces where piece = 24), 'žodis24 ', 'participant cannot change a piece');
select is((select count(*) from public.letter_pieces)::int, 23, 'participant cannot delete a piece');
insert into public.letter_pieces (piece, text, rank) values (12, 'žodis12 ', 13);

-- ---------- stranger ----------
set local role authenticated;
select pg_temp.as_user('svetimas@x.lt');
select is((select count(*) from public.letter_pieces)::int, 0, 'stranger sees no piece');
select is(public.letter_revealed(), 0, 'stranger gets no revealed count');

-- ---------- anonymous ----------
reset role;
set local role anon;
select throws_ok($$select count(*) from public.letter_pieces$$, '42501', null, 'anonymous cannot read the letter');

-- ---------- admin ----------
reset role;
set local role authenticated;
select pg_temp.as_user('tata@x.lt');
select is((select count(*) from public.letter_pieces)::int, 24, 'admin reads the whole letter');
-- swapping ranks in one statement works because the unique rank check waits until commit
select lives_ok($$update public.letter_pieces set rank = case piece when 1 then 23 when 2 then 24 when 23 then 1 when 24 then 2 else rank end, text = text$$, 'admin reorders the pieces');
reset role;
select is((select rank from public.letter_pieces where piece = 1), 23, 'new order saved');

select * from finish();
rollback;
