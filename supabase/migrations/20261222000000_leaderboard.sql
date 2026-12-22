-- Lokdharshan: the weekly leaderboard (2026-12-22), after 20261220000000_soul_hardening.sql.
-- A player appears only under a public name they chose (souls.name, set and cleared through set_name()); no email
-- and no account id ever leaves. leaderboard() gives two short lists, read only from verdicts the server judged
-- (lives.judged_at, written only by functions/_shared/soul.ts): the highest punya of one life this week, and the
-- fewest lives (lives.n) to Vaikuntha or Satyaloka (brahmaloka).
-- Only lives the server saw begin count (server_born): a life begun offline starts where the browser says (its id,
-- which seeds its span and start, its number n, its "fresh"), and the judge bounds it but cannot witness it, so such
-- lives could be ground out offline, many a day, keeping only the best. A server-born life's n is the server's too
-- (one more than the life before, or a fresh start, which costs the soul its practice), and it counts against the
-- 48 lives a day. Offline lives are still judged and still carry over as before; they only stay off the board.

-- ---- souls.name: the public name, or null (not shown at all) ----
-- 2 to 20 characters, trimmed, single spaces; Latin letters and digits, Devanagari (but not its dandas) and Tamil,
-- space, _ and -. Unique whatever the case, so one player cannot pass for another.
alter table public.souls add column name text
  constraint souls_name_shape check (
    name is null or (
      char_length(name) between 2 and 20
      and name = btrim(name)
      and name !~ '\s\s'
      and name ~ '^[A-Za-z0-9 _ऀ-ॣ०-ॿ஀-௿-]+$'));
create unique index souls_name_unique on public.souls (lower(name)) where name is not null;
-- (the browser has no right to the column: its insert and update rights on souls are column by column, migration
-- 20261210000000, and name is not among them; set_name() below is the only way in)

-- ---- set_name: the player's own name, set or (with null or blank) cleared ----
-- Inner runs of spaces are made one. Refusals: 42501 not signed in, P0002 no soul yet (the first sync makes it),
-- 22023 not a name the board takes, 23505 taken by another player.
create or replace function public.set_name(p_name text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  v text := nullif(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'), '');
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if v is not null and (char_length(v) not between 2 and 20 or v !~ '^[A-Za-z0-9 _ऀ-ॣ०-ॿ஀-௿-]+$') then
    raise exception 'A name is 2 to 20 letters, digits, spaces, _ or -' using errcode = '22023';
  end if;
  begin
    update public.souls set name = v where user_id = uid;
  exception when unique_violation then
    raise exception 'That name is taken' using errcode = '23505';
  end;
  if not found then raise exception 'No soul yet: play a moment, then try again' using errcode = 'P0002'; end if;
  return v;
end $$;
revoke all on function public.set_name(text) from public, anon;
grant execute on function public.set_name(text) to authenticated;

-- ---- leaderboard: names and numbers only, at most 20 of each ----
-- { punya: [{ name, punya }], moksha: [{ name, lives }] }
create index lives_judged_week on public.lives (judged_at desc) where judged_at is not null and server_born;
create index lives_moksha on public.lives (soul_id, n) where verdict in ('vaikuntha', 'brahmaloka') and judged_at is not null and server_born;

create or replace function public.leaderboard() returns jsonb
language sql stable security definer set search_path = '' as $$
  with week as (
    select s.name, max(l.punya) as punya
    from public.lives l join public.souls s on s.user_id = l.soul_id
    where s.name is not null and l.server_born and l.judged_at is not null and l.punya is not null
      and l.judged_at > now() - interval '7 days'
    group by s.user_id, s.name
    order by punya desc, s.name
    limit 20),
  freed as (
    select s.name, min(l.n) as lives, min(l.judged_at) as first
    from public.lives l join public.souls s on s.user_id = l.soul_id
    where s.name is not null and l.server_born and l.judged_at is not null
      and l.verdict in ('vaikuntha', 'brahmaloka')
    group by s.user_id, s.name
    order by lives, first, s.name
    limit 20)
  select jsonb_build_object(
    'punya', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'punya', punya) order by punya desc, name) from week), '[]'::jsonb),
    'moksha', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'lives', lives) order by lives, first, name) from freed), '[]'::jsonb))
$$;
revoke all on function public.leaderboard() from public;
grant execute on function public.leaderboard() to anon, authenticated;
