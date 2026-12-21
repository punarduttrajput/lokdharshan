// Shared by the judge and birth functions: who is calling, a service-role client, and judging one life.
// The rules are the game's own files (js/life/judge.js and karma.js, pure JS), bundled in at deploy, with the trimmed
// data copies of supabase/deploy/js/data in place of js/data (supabase/deploy/build.mjs writes them).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { judgeLife, boundAges, boundCause, offlineStart, practiceAfter } from '../../../js/life/judge.js';
import { SPAN_MAX } from '../../../js/life/karma.js';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
export const isUuid = (s: unknown) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

// the player, from their own token; and a client that may write what the browser may not
export async function caller(req: Request) {
  const url = Deno.env.get('SUPABASE_URL')!;
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } }, auth: { persistSession: false } });
  const { data } = await asUser.auth.getUser();
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  return { user: data.user, admin };
}

// one call at a time from each player, a moment apart (souls.knocked_at, migration 20261213000000): false means wait
export async function knock(admin: SupabaseClient, soulId: string) {
  const { data, error } = await admin.rpc('knock', { p_user: soulId, p_secs: 1.5 });
  if (error) throw error;
  return data === true;
}

const verdictOf = (l: Record<string, unknown>) => ({ end: l.verdict, punya: l.punya, papa: l.papa, g: l.g, naraka: l.naraka, samskara: l.samskara, judged: true });
const PAGE = 1000; // PostgREST returns at most this many rows a request (max_rows), so the book is read a page at a time
// the end of a life whose end never came (its cause was never sent): judged all the same, as a plain death, so that
// no life escapes its judgement by not ending (birth judges every life before it)
export const UNTOLD = { kind: 'untold' };

// The ages acts claim are bounded by the server's clocks (judge.js boundAges; the bound is in the comment there).
// A life the birth function made began when its row was written (born_at). A life begun offline has no birth the
// server saw: it began after the last the server heard from the soul before it (and before the offline lives just
// before it, which may have arrived with it in one batch): the newest act or row of the soul to arrive before them,
// or the soul's own creation for a first life (souls.created_at, migration 20261220000000). So a life made up and
// sent straight to the book cannot claim more years than the time since then would have given an honest player.
// (The ?fast of a local preview is faster than this: test it signed out.)
export const YEARS_PER_MINUTE = 1.2; // js/life/soul.js (not bundled: it is the browser's save); tests/sync.test.mjs checks the two agree
async function startOf(admin: SupabaseClient, soulId: string, life: Record<string, any>) {
  if (life.server_born) return Date.parse(life.born_at);
  // the offline lives just before it (back to the last the birth function made): the batch it came with
  const { data: before } = await admin.from('lives').select('born_at, server_born').eq('soul_id', soulId).lt('born_at', life.born_at).order('born_at', { ascending: false }).limit(50);
  let first = life.born_at;
  for (const l of before ?? []) { if (l.server_born) break; first = l.born_at; }
  const { data: ev } = await admin.from('karma_events').select('created_at').eq('soul_id', soulId).lt('created_at', first).order('created_at', { ascending: false }).limit(1).maybeSingle();
  const { data: row } = await admin.from('lives').select('born_at').eq('soul_id', soulId).lt('born_at', first).order('born_at', { ascending: false }).limit(1).maybeSingle();
  const heard = Math.max(...[ev?.created_at, row?.born_at].map((x) => Date.parse(x ?? '')).filter(Number.isFinite));
  if (Number.isFinite(heard)) return heard;
  const { data: s } = await admin.from('souls').select('created_at').eq('user_id', soulId).maybeSingle();
  const made = Date.parse(s?.created_at ?? ''), arrived = Date.parse(first);
  return Number.isFinite(made) ? Math.min(made, arrived) : arrived;
}

// The judged life a new one carries from: the newest one judged since the soul last began again that left a
// samskara (a life with no acts in the book leaves none, so a row sent empty cannot hide the life before it; a
// liberation leaves none, and the next birth after it is asked fresh). before: born before this (iso), or any.
export async function carriedFrom(admin: SupabaseClient, soulId: string, before: string | null) {
  let f = admin.from('lives').select('born_at').eq('soul_id', soulId).eq('fresh', true);
  if (before) f = f.lt('born_at', before);
  const { data: since } = await f.order('born_at', { ascending: false }).limit(1).maybeSingle();
  let q = admin.from('lives').select('*').eq('soul_id', soulId).not('judged_at', 'is', null).not('samskara', 'is', null);
  if (before) q = q.lt('born_at', before);
  if (since) q = q.gte('born_at', since.born_at);
  const { data: prev } = await q.order('born_at', { ascending: false }).limit(1).maybeSingle();
  return prev as Record<string, any> | null;
}

// Every life of the soul not yet judged (born before `before`, or all), oldest first: each with acts in the book, or
// an end told, is judged now, with UNTOLD for an end never sent. (A life with neither is a row and nothing more: it is
// passed over.) At most `most` at a call.
export async function judgeBefore(admin: SupabaseClient, soulId: string, before: string | null, most = 20) {
  let q = admin.from('lives').select('*').eq('soul_id', soulId).is('judged_at', null);
  if (before) q = q.lt('born_at', before);
  const { data: open, error } = await q.order('born_at', { ascending: true }).limit(most);
  if (error) throw error;
  for (const l of open ?? []) {
    if (!l.cause) {
      const { count, error: e } = await admin.from('karma_events').select('seq', { count: 'exact', head: true }).eq('life_id', l.id);
      if (e) throw e;
      if (!count) continue;
    }
    await judgeRow(admin, soulId, l, true);
  }
}

// Chitragupta reads one life from the book kept here. A life is judged once; after that the stored verdict stands.
// priorDone: the lives before it were judged just now (judgeBefore), so they need not be looked for again.
export async function judgeRow(admin: SupabaseClient, soulId: string, life: Record<string, any>, priorDone = false) {
  if (life.judged_at) return verdictOf(life);
  const verified = !!life.server_born;
  // a life begun offline reads from the judged lives before it: they are judged first, oldest first
  if (!verified && !priorDone) await judgeBefore(admin, soulId, life.born_at);
  const read: Record<string, any>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin.from('karma_events').select('seq, t, type, data, created_at').eq('life_id', life.id).order('seq').range(from, from + PAGE - 1);
    if (error) throw error;
    read.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  const from = await startOf(admin, soulId, life);
  const events = boundAges(read, from, YEARS_PER_MINUTE);
  // (ended_at is the server's clock when the end arrived, migration 20261220000000)
  const cause = boundCause(life.cause ?? UNTOLD, from, Date.parse(life.ended_at ?? '') || Date.now(), YEARS_PER_MINUTE);
  const { data: s } = await admin.from('souls').select('practice').eq('user_id', soulId).maybeSingle();
  // where it began: as the birth function chose (its gunas and span). A life begun offline: the gunas the judged
  // life before it carried (none after beginning again, fresh, or with no such life), and no longer a span than its
  // birth could have drawn (judge.js offlineStart); never the browser's word
  let g0 = life.g0, span = life.span;
  if (!verified) {
    const prev = life.fresh ? null : await carriedFrom(admin, soulId, life.born_at);
    const S = offlineStart(life.id, prev);
    g0 = S.g; span = Math.min(+life.span > 0 ? +life.span : SPAN_MAX, S.span);
  }
  // the tapas it was born with: as the birth function gave it; for a life begun offline, half the soul's practice
  // (nothing, for a life begun again: its row's arrival set the practice to nought, migration 20261219000000)
  const tapas0 = life.tapas0 ?? (life.fresh ? 0 : Math.floor((s?.practice ?? 0) * 0.5));
  const r = judgeLife(events, { g: g0, cause, last: life.last_thought, span, tapas0 });
  const now = new Date().toISOString();
  // (a life with no acts in the book carries nothing into the next: carriedFrom passes it over)
  const { data: done, error: e2 } = await admin.from('lives')
    .update({ verdict: r.end, punya: r.punya, papa: r.papa, g: r.g, naraka: r.naraka, samskara: read.length ? r.samskara : null, judged_at: now, ended_at: life.ended_at ?? now })
    .eq('id', life.id).is('judged_at', null).select().maybeSingle();
  if (e2) throw e2;
  if (!done) { // judged a moment ago by another call: that verdict stands
    const { data: again } = await admin.from('lives').select('*').eq('id', life.id).single();
    return verdictOf(again);
  }
  // the yoga practised is not lost: the soul keeps its best, raised in one statement so that two judgements at once
  // cannot lower it (raise_practice, migration 20261220000000). A life the server did not see begin raises it at
  // most one siddhi further (judge.js practiceAfter)
  const p = practiceAfter(s?.practice ?? 0, r.practice, verified);
  if (p > (s?.practice ?? 0)) { const { error: e3 } = await admin.rpc('raise_practice', { p_user: soulId, p_practice: p }); if (e3) throw e3; }
  return verdictOf(done);
}
