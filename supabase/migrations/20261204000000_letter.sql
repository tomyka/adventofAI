-- Secret letter to Santa (#14): the admin writes it, it is torn into 24 pieces, and each scored day
-- brings one piece back in a shuffled order. Participants can read only the pieces that have come back.

create table public.letter_pieces (
  piece int primary key check (piece between 1 and 24),     -- place in the 4x6 grid, reading order
  text text not null check (length(text) between 1 and 120),
  rank int not null check (rank between 1 and 24),          -- the order pieces come back in
  constraint letter_rank_unique unique (rank) deferrable initially deferred
);

-- how many pieces are back: one per scored day, nothing for people outside the family
create function public.letter_revealed() returns int
language sql stable security definer set search_path = '' as $$
  select case when public.is_member() then (select count(*)::int from public.evaluations) else 0 end
$$;

alter table public.letter_pieces enable row level security;

create policy letter_read on public.letter_pieces for select to authenticated using (
  public.is_admin() or rank <= public.letter_revealed());
create policy letter_admin_write on public.letter_pieces for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- TRUNCATE ignores row level security, so the API roles do not get it; anonymous visitors get nothing at all
revoke all on public.letter_pieces from anon;
revoke truncate, references, trigger on public.letter_pieces from authenticated;

revoke all on function public.letter_revealed() from public, anon;
grant execute on function public.letter_revealed() to authenticated;
