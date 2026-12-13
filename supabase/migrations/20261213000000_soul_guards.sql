-- Lokdharshan: guards on the soul ledger (2026-12-13), after 20261210000000_soul_ledger.sql.
-- The server, not the browser, keeps the time of a birth and of a save; the Svarga boons a life paid for are spent
-- once; and what one account may store, and how often it may ask the functions, is bounded.

-- ---- lives: the time of birth is the server's; the boons are spent once; the tapas a life was born with ----
alter table public.lives
  add column boons_granted_at timestamptz,   -- birth function: when the next birth took the boons this life paid for
  add column tapas0 int;                     -- birth function: the tapas the life began with (the judge's measure)
-- born_at keeps its default, now(): the time the row arrives. The browser no longer sends it (js/life/cloud.js);
-- lives are ordered by it, so the life before a birth is the last row to arrive, not the one the browser dated last
revoke insert (born_at) on public.lives from authenticated;

-- ---- souls: updated_at is the server's clock, and moves only when the save itself changes ----
-- (the browser writes its save only over the copy it last saw: update ... where updated_at = <what it saw>; the
-- functions' own writes, practice and knocked_at, leave updated_at alone so they do not look like another device)
create or replace function public.souls_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.updated_at := now();
  elsif new.state is distinct from old.state or new.lives is distinct from old.lives then
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;
  return new;
end $$;
create trigger souls_touch before insert or update on public.souls for each row execute function public.souls_touch();

-- ---- what one account may store ----
-- a save of 256 KB at most (not valid: rows already there are not checked; every write from now on is)
alter table public.souls add constraint souls_state_size check (pg_column_size(state) < 262144) not valid;
-- at most 4000 acts in one life: seq is the act's place in the life's ledger, and (life_id, seq) is unique
alter table public.karma_events add constraint karma_events_seq_cap check (seq < 4000) not valid;
-- a life lasts at most 94 years (karma.js SPAN_MAX); n is a life's number
alter table public.lives add constraint lives_span_n check ((span is null or span between 1 and 200) and n <= 100000) not valid;

-- ---- how often the functions may be asked: one call a moment apart from each player ----
alter table public.souls add column knocked_at timestamptz;   -- written only by knock(), for the functions
-- true, and the time noted, when the player's last call is at least p_secs old; false: too soon. A player with no
-- soul row yet has nothing to throttle on, and is let through (the functions answer that case themselves)
create or replace function public.knock(p_user uuid, p_secs double precision default 1.5) returns boolean
language sql volatile set search_path = '' as $$
  with k as (
    update public.souls set knocked_at = now()
    where user_id = p_user and (knocked_at is null or knocked_at < now() - make_interval(secs => p_secs))
    returning 1)
  select exists (select 1 from k) or not exists (select 1 from public.souls where user_id = p_user)
$$;
revoke all on function public.knock(uuid, double precision) from public, anon, authenticated;
grant execute on function public.knock(uuid, double precision) to service_role;
revoke all on function public.souls_touch() from public, anon, authenticated;
