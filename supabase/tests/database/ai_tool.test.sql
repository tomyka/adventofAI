-- R-36 (#34): the AI tool of a member. Everyone in the family reads it, only an admin changes it, and only two values
-- exist. Run with `supabase test db`.
begin;
select plan(7);

delete from public.evaluations;
delete from public.submissions;
delete from public.members;
insert into public.members (id, email, name, plays, is_admin) values
  ('00000000-0000-0000-0000-00000000000a', 'tata@x.lt', 'Tėtis', false, true),
  ('00000000-0000-0000-0000-00000000000b', 'p@x.lt', 'Kajus', true, false);

create function pg_temp.as_user(mail text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('email', mail, 'role', 'authenticated')::text, true);
$$;

select is((select ai_tool from public.members where id = '00000000-0000-0000-0000-00000000000b'), 'gemini', 'the default is Gemini');
select throws_ok($$update public.members set ai_tool = 'bard' where id = '00000000-0000-0000-0000-00000000000b'$$, '23514', null, 'only gemini and chatgpt exist');

-- ---------- participant ----------
set local role authenticated;
select pg_temp.as_user('p@x.lt');
select lives_ok($$select ai_tool from public.members$$, 'a participant reads the tool of members');
update public.members set ai_tool = 'chatgpt' where id = '00000000-0000-0000-0000-00000000000b';
reset role;
select is((select ai_tool from public.members where id = '00000000-0000-0000-0000-00000000000b'), 'gemini', 'a participant cannot change it, not even their own');

-- ---------- stranger ----------
set local role authenticated;
select pg_temp.as_user('svetimas@x.lt');
select is((select count(*) from public.members)::int, 0, 'a stranger reads no member');

-- ---------- admin ----------
select pg_temp.as_user('tata@x.lt');
select lives_ok($$update public.members set ai_tool = 'chatgpt' where id = '00000000-0000-0000-0000-00000000000b'$$, 'an admin sets it');
reset role;
select is((select ai_tool from public.members where id = '00000000-0000-0000-0000-00000000000b'), 'chatgpt', 'the new tool is saved');

select * from finish();
rollback;
