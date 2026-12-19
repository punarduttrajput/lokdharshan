// Shared by the judge and birth functions: who is calling, a service-role client, and judging one life.
// The rules are the game's own files (js/life/judge.js and karma.js, pure JS), bundled in at deploy, with the trimmed
// data copies of supabase/deploy/js/data in place of js/data (supabase/deploy/build.mjs writes them).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { judgeLife } from '../../../js/life/judge.js';
import { birthOf, AGE0 } from '../../../js/life/karma.js';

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

// The age an act claims (t) is the browser's word; the server's own clocks bound it. A life the birth function made
// was born when its row was written (born_at), and an act cannot be older than the time since then allows when it
// reaches the book (created_at; an act sent late, from offline, only arrives later, so the bound only loosens): at the
// game's pace, half again, and eight years more (two, and the five that Bhogavati's afternoon passes, live.js). An act
// that claims more is taken at that age (the judge's limits a year then hold it). A life begun offline has its row
// arrive with its acts, so the server saw no time of its birth, and its acts stand as dated. (The ?fast of a local
// preview is faster than this: test it signed out.)
export const YEARS_PER_MINUTE = 1.2; // js/life/soul.js (not bundled: it is the browser's save); tests/sync.test.mjs checks the two agree
export function boundAges(events: Record<string, any>[], life: Record<string, any>) {
  const born = Date.parse(life.born_at);
  if (!life.server_born || !Number.isFinite(born)) return events;
  return events.map((e) => {
    const at = Date.parse(e.created_at), most = AGE0 + (Math.max(0, at - born) / 60000) * YEARS_PER_MINUTE * 1.5 + 8;
    return typeof e.t === 'number' && Number.isFinite(at) && e.t > most ? { ...e, t: Math.floor(most * 10) / 10 } : e;
  });
}

// Chitragupta reads one life from the book kept here. A life is judged once; after that the stored verdict stands.
export async function judgeRow(admin: SupabaseClient, soulId: string, life: Record<string, any>) {
  if (life.judged_at) return verdictOf(life);
  const read: Record<string, any>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin.from('karma_events').select('seq, t, type, data, created_at').eq('life_id', life.id).order('seq').range(from, from + PAGE - 1);
    if (error) throw error;
    read.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  const events = boundAges(read, life);
  const { data: s } = await admin.from('souls').select('practice').eq('user_id', soulId).maybeSingle();
  // the gunas it began with: as the birth function chose them; for a life begun offline, from the judged life
  // before it, else as the browser began it (the judge clamps them). Lives are in the order their rows arrived
  // (born_at is the server's clock). A life the soul began again with (fresh) carries nothing, and the lives after it
  // never reach back past it to the old soul's
  let g0 = life.g0;
  if (!life.server_born) {
    if (life.fresh) g0 = birthOf({ samskara: null }).g;
    else {
      const { data: since } = await admin.from('lives').select('born_at').eq('soul_id', soulId).eq('fresh', true).lt('born_at', life.born_at)
        .order('born_at', { ascending: false }).limit(1).maybeSingle();
      let q = admin.from('lives').select('samskara').eq('soul_id', soulId).lt('born_at', life.born_at).not('judged_at', 'is', null);
      if (since) q = q.gte('born_at', since.born_at);
      const { data: prev } = await q.order('born_at', { ascending: false }).limit(1).maybeSingle();
      if (prev) g0 = birthOf({ samskara: prev.samskara }).g;
    }
  }
  // the tapas it was born with: as the birth function gave it; for a life begun offline, half the soul's practice
  // (nothing, for a life begun again: its row's arrival set the practice to nought, migration 20261219000000)
  const tapas0 = life.tapas0 ?? (life.fresh ? 0 : Math.floor((s?.practice ?? 0) * 0.5));
  const r = judgeLife(events, { g: g0, cause: life.cause, last: life.last_thought, span: life.span, tapas0 });
  const now = new Date().toISOString();
  const { data: done, error: e2 } = await admin.from('lives')
    .update({ verdict: r.end, punya: r.punya, papa: r.papa, g: r.g, naraka: r.naraka, samskara: r.samskara, judged_at: now, ended_at: life.ended_at ?? now })
    .eq('id', life.id).is('judged_at', null).select().maybeSingle();
  if (e2) throw e2;
  if (!done) { // judged a moment ago by another call: that verdict stands
    const { data: again } = await admin.from('lives').select('*').eq('id', life.id).single();
    return verdictOf(again);
  }
  // the yoga practised is not lost: the soul keeps its best
  if (r.practice > (s?.practice ?? 0)) await admin.from('souls').update({ practice: r.practice }).eq('user_id', soulId);
  return verdictOf(done);
}
