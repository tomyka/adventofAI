-- R-36 (#34): a member may use ChatGPT instead of Gemini. The admin sets it per member; the app reads it to show
-- the right name, address and wording. It is not secret, so members read it like the other safe columns, and only the
-- admin writes it (members_admin_write is unchanged).
alter table public.members
  add column ai_tool text not null default 'gemini' check (ai_tool in ('gemini', 'chatgpt'));

grant select (ai_tool) on public.members to authenticated;
