-- Lokdharshan, Phase C (GAME_PLAN.md section 4): the soul, its lives, and Chitragupta's book.
-- One soul per account. The browser writes what was done; only the server functions (service role) write what it
-- was worth: the verdict, punya, papa and gunas of a life, and the soul's practice.

-- ---- souls: one per player ----
create table public.souls (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb not null default '{}'::jsonb,   -- the browser's whole save, so another device can take it up
  lives      int not null default 0,
  practice   int not null default 0,                -- server: the best tapas reached, from the siddhis gained
  updated_at timestamptz not null default now()
);

-- ---- lives: one per janma ----
create table public.lives (
  id           uuid primary key,                    -- made in the browser at birth, so an offline life has one too
  soul_id      uuid not null references public.souls (user_id) on delete cascade,
  n            int not null check (n > 0),
  born_at      timestamptz not null default now(),
  place        text,
  lean         text check (lean in ('s', 'r', 't')),
  span         int,
  g0           jsonb,                               -- the gunas the life began with
  server_born  boolean not null default false,      -- true when the birth function chose it
  -- written by the browser at the end of the life
  cause        jsonb,
  last_thought text,
  ended_at     timestamptz,
  -- written by the birth function of the next life: the Svarga boons it allowed (their cost checked against punya)
  boons        text[] not null default '{}',
  -- written only by the judge function
  verdict      text,
  punya        int,
  papa         int,
  g            jsonb,
  naraka       int,
  samskara     jsonb,
  judged_at    timestamptz
);
-- (n is the life's number as the player saw it; it starts again at 1 when they begin again as a new soul, so lives
-- are ordered by birth)
create index lives_soul_born on public.lives (soul_id, born_at desc);

-- ---- karma_events: Chitragupta's book, append-only ----
create table public.karma_events (
  id         bigint generated always as identity primary key,
  soul_id    uuid not null references public.souls (user_id) on delete cascade,
  life_id    uuid not null references public.lives (id) on delete cascade,
  seq        int not null check (seq >= 0),         -- the act's place in the life's ledger
  t          real,                                  -- the age at which it was done
  type       text not null check (char_length(type) <= 32),
  data       jsonb not null default '{}'::jsonb check (pg_column_size(data) < 4096),
  created_at timestamptz not null default now(),
  unique (life_id, seq)
);
create index karma_events_soul on public.karma_events (soul_id);

-- ---- row security: each player sees and writes only their own ----
alter table public.souls enable row level security;
alter table public.lives enable row level security;
alter table public.karma_events enable row level security;

create policy "own soul" on public.souls for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "read own lives" on public.lives for select to authenticated using (soul_id = (select auth.uid()));
create policy "begin own life" on public.lives for insert to authenticated with check (soul_id = (select auth.uid()));
-- once judged, a life is closed to the browser
create policy "end own life" on public.lives for update to authenticated
  using (soul_id = (select auth.uid()) and judged_at is null) with check (soul_id = (select auth.uid()));
create policy "read own book" on public.karma_events for select to authenticated using (soul_id = (select auth.uid()));
create policy "write own book" on public.karma_events for insert to authenticated
  with check (soul_id = (select auth.uid()) and exists (select 1 from public.lives l where l.id = life_id and l.soul_id = (select auth.uid()) and l.judged_at is null));

-- ---- column rights: the browser may not write a verdict, nor change or erase the book ----
revoke all on public.souls, public.lives, public.karma_events from anon, authenticated;
grant select on public.souls, public.lives, public.karma_events to authenticated;
grant insert (user_id, state, lives, updated_at) on public.souls to authenticated;
grant update (user_id, state, lives, updated_at) on public.souls to authenticated;   -- (user_id: for upsert; the policy pins it)
grant insert (id, soul_id, n, born_at, place, lean, span, g0) on public.lives to authenticated;
grant update (cause, last_thought, ended_at) on public.lives to authenticated;
grant insert (soul_id, life_id, seq, t, type, data) on public.karma_events to authenticated;
-- (no update or delete on karma_events for anyone but the service role)
-- the server functions write as the service role; newer projects no longer grant it new tables by default
grant select, insert, update, delete on public.souls, public.lives, public.karma_events to service_role;
