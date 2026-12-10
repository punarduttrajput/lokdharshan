// POST { life_id, n, boons } → the next birth, chosen here from the last life's verdict and samskara (GAME_PLAN.md 4).
// The browser makes the life's id (so a life begun offline has one too) and says which Svarga boons it bought;
// boons are allowed only as far as the last life's judged punya pays for them.
import { birthOf, BOONS } from '../../../js/life/karma.js';
import { caller, cors, json, judgeRow } from '../_shared/soul.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { user, admin } = await caller(req);
    if (!user) return json({ error: 'Sign in first' }, 401);
    // fresh: the player began again as a new soul, so nothing carries over (it can only take away, never give)
    const { life_id, n, boons = [], fresh = false } = await req.json().catch(() => ({}));
    if (typeof life_id !== 'string' || !/^[0-9a-f-]{36}$/i.test(life_id)) return json({ error: 'life_id is needed' }, 400);

    // the soul (a guest's first birth after signing in creates it)
    await admin.from('souls').upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true });
    const { data: soul } = await admin.from('souls').select('practice').eq('user_id', user.id).single();

    // asked twice (a retry): the birth already chosen stands
    const { data: had } = await admin.from('lives').select('*').eq('id', life_id).eq('soul_id', user.id).maybeSingle();
    if (had) return json({ n: had.n, place: had.place, lean: had.lean, span: had.span, g: had.g0, server: had.server_born, again: true });

    // the life before: judged now if it ended while offline
    const { data: prev } = await admin.from('lives').select('*').eq('soul_id', user.id).order('born_at', { ascending: false }).limit(1).maybeSingle();
    let verdict: Record<string, any> | null = null;
    if (prev?.cause) verdict = await judgeRow(admin, user.id, prev);
    const allowed: string[] = [];
    if (fresh) { verdict = null; if (soul) soul.practice = 0; await admin.from('souls').update({ practice: 0 }).eq('user_id', user.id); }
    if (verdict?.end === 'svarga') {
      let left = verdict.punya ?? 0;
      for (const b of BOONS) if (Array.isArray(boons) && boons.includes(b.id) && b.cost <= left) { allowed.push(b.id); left -= b.cost; }
      await admin.from('lives').update({ boons: allowed }).eq('id', prev.id);
    }
    const B = birthOf({ samskara: verdict?.samskara ?? null, boons: allowed, practice: soul?.practice ?? 0 });
    // the number the player sees: theirs, unless the life before shows it should be higher (not after beginning again)
    const num = fresh ? (Number.isInteger(n) ? n : 1) : Math.max(Number.isInteger(n) ? n : 1, (prev?.n ?? 0) + 1);
    const { error } = await admin.from('lives').insert({ id: life_id, soul_id: user.id, n: num, place: B.place, lean: B.lean, span: B.span, g0: B.g, server_born: true });
    if (error) throw error;
    return json({ n: num, ...B, boons: allowed, server: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'The birth could not be chosen' }, 500);
  }
});
