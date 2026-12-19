-- Lokdharshan: "begin again" honoured for a life begun offline (2026-12-19), after 20261213000000_soul_guards.sql.
-- The birth function sets the soul's practice to nought when its birth is asked for fresh; a life begun offline never
-- asks it. Now the browser says so on the life's own row (js/life/cloud.js), and the row's arrival does the same.
-- It can only take away: the practice a new soul would carry is nought anyway.

alter table public.lives add column fresh boolean not null default false;   -- the first life after beginning again
grant insert (fresh) on public.lives to authenticated;

-- the row's arrival (an insert, not a resend: an upsert that finds the row there inserts nothing, and fires nothing)
create or replace function public.lives_fresh() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.souls set practice = 0 where user_id = new.soul_id;
  return null;
end $$;
create trigger lives_fresh after insert on public.lives for each row when (new.fresh) execute function public.lives_fresh();
revoke all on function public.lives_fresh() from public, anon, authenticated;

-- the judge finds the latest such life before an offline one, so as not to reach back past it (functions/_shared)
create index lives_soul_fresh on public.lives (soul_id, born_at desc) where fresh;
