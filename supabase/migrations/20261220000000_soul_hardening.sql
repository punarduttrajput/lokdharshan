-- Lokdharshan: the book hardened (2026-12-20), after 20261219000000_soul_fresh.sql.
-- The server's clocks are the only clocks on a row; a life's end, once told, stands; a soul may begin a new life only
-- when the one before has ended, and only so many a day; a save is not rewritten many times a minute; and the soul's
-- practice only ever rises, in one statement. (functions/_shared/soul.ts reads these clocks to bound the ages a life
-- begun offline claims; it judges every life before a birth, whether or not its end was sent.)

-- ---- the server's clocks: a row's time is when it arrived, whatever is sent ----
-- (lives.born_at and karma_events.created_at were already not the browser's to write: born_at's insert right was
-- taken back in 20261213000000, and created_at was never granted. These triggers hold it so for every writer.)
alter table public.souls add column created_at timestamptz not null default now();   -- (rows already there: now)
create index karma_events_soul_at on public.karma_events (soul_id, created_at desc);

create or replace function public.karma_events_clock() returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_at := now();
  return new;
end $$;
create trigger karma_events_clock before insert on public.karma_events for each row execute function public.karma_events_clock();
-- (no update of karma_events for the browser; for the service role, created_at stays as it came)
create or replace function public.karma_events_keep_clock() returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_at := old.created_at;
  return new;
end $$;
create trigger karma_events_keep_clock before update on public.karma_events for each row execute function public.karma_events_keep_clock();

-- ---- a new life: its time of arrival; the one before must have ended; at most 48 a day ----
-- A row already there (the browser's upsert of a row the birth function made: on conflict it does nothing, but a
-- before-insert trigger still runs first) passes untouched. For the browser (role authenticated) the life before,
-- the newest row, must have its end told or have been judged, unless it arrived over two hours ago (no life lasts
-- that long in play: it was left, and the birth function judges it as untold). The functions (service role) judge
-- every life before a birth themselves, so only the day's count holds them. Refusals use 23514, which the browser
-- takes as the book refusing the life for good (js/life/cloud.js REFUSED).
create or replace function public.lives_arrive() returns trigger language plpgsql set search_path = '' as $$
declare
  prev record;
  today int;
begin
  new.born_at := now();
  if exists (select 1 from public.lives where id = new.id) then return new; end if;
  select count(*) into today from public.lives where soul_id = new.soul_id and born_at > now() - interval '1 day';
  if today >= 48 then
    raise exception 'A soul may begin at most 48 lives a day' using errcode = '23514';
  end if;
  if current_user = 'authenticated' then
    select cause, judged_at, born_at into prev from public.lives where soul_id = new.soul_id order by born_at desc limit 1;
    if found and prev.cause is null and prev.judged_at is null and prev.born_at > now() - interval '2 hours' then
      raise exception 'The life before has not ended' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger lives_arrive before insert on public.lives for each row execute function public.lives_arrive();

-- ---- a life's end, once told, stands ----
-- For the browser: the cause and last thought are told once (a resend of the same goes through; anything else,
-- taking the cause away included, is refused with 42501, which the browser takes as refused for good); ended_at is
-- the server's clock when the cause first arrives, and the last thought comes only with or after the cause. The
-- functions (service role) write as before.
create or replace function public.lives_end() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  new.born_at := old.born_at;
  if old.cause is not null then
    if new.cause is distinct from old.cause or new.last_thought is distinct from old.last_thought then
      raise exception 'The end of this life has been told already' using errcode = '42501';
    end if;
    new.ended_at := old.ended_at;
  elsif new.cause is null then
    new.last_thought := old.last_thought;
    new.ended_at := old.ended_at;
  else
    new.ended_at := now();
  end if;
  return new;
end $$;
create trigger lives_end before update on public.lives for each row execute function public.lives_end();

-- ---- a save rewritten at most 20 times a minute (the browser syncs every 30 s, and on a few events) ----
-- (the window and its count are written only here: the browser has no right to either column)
alter table public.souls add column writes_at timestamptz, add column writes int not null default 0;
create or replace function public.souls_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.updated_at := now();
    new.created_at := now();
  elsif new.state is distinct from old.state or new.lives is distinct from old.lives then
    new.updated_at := now();
    if current_user = 'authenticated' then
      if old.writes_at is null or old.writes_at < now() - interval '1 minute' then
        new.writes_at := now(); new.writes := 1;
      else
        new.writes_at := old.writes_at; new.writes := old.writes + 1;
        if new.writes > 20 then
          raise exception 'The save is written too often: wait a moment' using errcode = '54000';
        end if;
      end if;
    end if;
  else
    new.updated_at := old.updated_at;
  end if;
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  return new;
end $$;

-- ---- the soul's practice only rises, in one statement (two judgements at once cannot lower it) ----
create or replace function public.raise_practice(p_user uuid, p_practice int) returns int
language sql volatile set search_path = '' as $$
  update public.souls set practice = greatest(practice, p_practice) where user_id = p_user returning practice
$$;

revoke all on function public.raise_practice(uuid, int) from public, anon, authenticated;
grant execute on function public.raise_practice(uuid, int) to service_role;
revoke all on function public.karma_events_clock(), public.karma_events_keep_clock(), public.lives_arrive(), public.lives_end(), public.souls_touch() from public, anon, authenticated;
