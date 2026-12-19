// POST { life_id, n, boons } → the next birth, chosen here from the last life's verdict and samskara (GAME_PLAN.md 4).
// The browser makes the life's id (so a life begun offline has one too) and says which Svarga boons it bought;
// boons are allowed only as far as the last life's judged punya pays for them, and only once. The chances of the
// birth are drawn from the life's id (karma.js seeded), as the browser draws them: when this answer comes too late
// for the browser, which then plays its own birth, the row written here names the same birth.
import { birthOf, seeded, BOONS } from '../../../js/life/karma.js';
import { caller, cors, isUuid, json, judgeRow, knock } from '../_shared/soul.ts';

const again = (had: Record<string, any>) => json({ n: had.n, place: had.place, lean: had.lean, span: had.span, g: had.g0, server: had.server_born, again: true });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { user, admin } = await caller(req);
    if (!user) return json({ error: 'Sign in first' }, 401);
    // fresh: the player began again as a new soul, so nothing carries over (it can only take away, never give)
    const { life_id, n, boons = [], fresh = false } = await req.json().catch(() => ({}));
    if (!isUuid(life_id)) return json({ error: 'life_id must be a uuid' }, 400);
    if (!Number.isInteger(n) || n < 1 || n > 100000) return json({ error: 'n must be a small positive whole number' }, 400);

    // the soul (a guest's first birth after signing in creates it)
    await admin.from('souls').upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true });

    // asked twice (a retry): the birth already chosen stands
    const { data: had } = await admin.from('lives').select('*').eq('id', life_id).eq('soul_id', user.id).maybeSingle();
    if (had) return again(had);
    if (!(await knock(admin, user.id))) return json({ error: 'Too soon: ask again in a moment' }, 429);
    const { data: soul } = await admin.from('souls').select('practice').eq('user_id', user.id).single();

    // the life before (the latest row to arrive: born_at is the server's clock), judged now if it ended while offline.
    // (A life the soul began again with offline came with fresh on its row, which set the practice to nought then:
    // migration 20261219000000; the life before is then of the new soul's own cycle)
    const { data: prev } = await admin.from('lives').select('*').eq('soul_id', user.id).order('born_at', { ascending: false }).limit(1).maybeSingle();
    let verdict: Record<string, any> | null = null;
    if (prev?.cause) verdict = await judgeRow(admin, user.id, prev);
    const allowed: string[] = [];
    if (fresh) { verdict = null; if (soul) soul.practice = 0; await admin.from('souls').update({ practice: 0 }).eq('user_id', user.id); }
    // the boons a life in Svarga paid for are spent once, by the first birth after it
    if (verdict?.end === 'svarga' && !prev.boons_granted_at) {
      let left = verdict.punya ?? 0;
      for (const b of BOONS) if (Array.isArray(boons) && boons.includes(b.id) && b.cost <= left) { allowed.push(b.id); left -= b.cost; }
      const { data: took } = await admin.from('lives').update({ boons: allowed, boons_granted_at: new Date().toISOString() }).eq('id', prev.id).is('boons_granted_at', null).select('id');
      if (!took?.length) allowed.length = 0; // (spent a moment ago by another birth)
    }
    const B = birthOf({ samskara: verdict?.samskara ?? null, boons: allowed, practice: soul?.practice ?? 0 }, seeded(life_id));
    // the number the player sees: theirs, unless the life before shows it should be higher (not after beginning again)
    const num = fresh ? n : Math.max(n, (prev?.n ?? 0) + 1);
    const { error } = await admin.from('lives').insert({ id: life_id, soul_id: user.id, n: num, place: B.place, lean: B.lean, span: B.span, g0: B.g, tapas0: B.tapas, server_born: true, fresh: !!fresh });
    if (error?.code === '23505') { // the browser's own row came first (its answer was too late): that birth stands
      const { data: row } = await admin.from('lives').select('*').eq('id', life_id).eq('soul_id', user.id).maybeSingle();
      if (row) return again(row);
    }
    if (error) throw error;
    return json({ n: num, ...B, boons: allowed, server: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'The birth could not be chosen' }, 500);
  }
});
