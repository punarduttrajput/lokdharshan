// POST { life_id, n, boons } → the next birth, chosen here from the last life's verdict and samskara (GAME_PLAN.md 4).
// The browser makes the life's id (so a life begun offline has one too) and says which Svarga boons it bought;
// boons are allowed only as far as the last life's judged punya pays for them, and only once. The chances of the
// birth are drawn from the life's id (karma.js seeded), as the browser draws them: when this answer comes too late
// for the browser, which then plays its own birth, the row written here names the same birth.
import { birthOf, seeded, BOONS } from '../../../js/life/karma.js';
import { caller, carriedFrom, cors, isUuid, json, judgeBefore, knock } from '../_shared/soul.ts';

const again = (had: Record<string, any>) => json({ n: had.n, place: had.place, lean: had.lean, span: had.span, g: had.g0, server: had.server_born, again: true });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { user, admin } = await caller(req);
    if (!user) return json({ error: 'Sign in first' }, 401);
    // fresh: the player began again as a new soul, so nothing carries over (it can only take away, never give)
    const body = await req.json().catch(() => ({}));
    const { life_id, n, boons = [] } = body ?? {}, fresh = body?.fresh === true; // (only a plain true: never "no", 1 or {})
    if (!isUuid(life_id)) return json({ error: 'life_id must be a uuid' }, 400);
    if (!Number.isInteger(n) || n < 1 || n > 100000) return json({ error: 'n must be a small positive whole number' }, 400);

    // the soul (a guest's first birth after signing in creates it)
    await admin.from('souls').upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true });

    // asked twice (a retry): the birth already chosen stands
    const { data: had } = await admin.from('lives').select('*').eq('id', life_id).eq('soul_id', user.id).maybeSingle();
    if (had) return again(had);
    if (!(await knock(admin, user.id))) return json({ error: 'Too soon: ask again in a moment' }, 429);
    // Every life before not yet judged is judged now, oldest first: one that ended offline, and one whose end was
    // never sent (judged as a plain death: no life escapes its judgement by not ending, _shared/soul.ts UNTOLD).
    // The life carried from is the newest judged since the soul last began again that left a samskara: a row sent
    // empty in between leaves none, so it cannot hide the life before it. (A life the soul began again with offline
    // came with fresh on its row, which set the practice to nought then: migration 20261219000000.)
    await judgeBefore(admin, user.id, null);
    const { data: soul } = await admin.from('souls').select('practice').eq('user_id', user.id).single();
    const prev = fresh ? null : await carriedFrom(admin, user.id, null);
    const verdict = prev && { end: prev.verdict, punya: prev.punya ?? 0, samskara: prev.samskara };
    // (the number the player sees follows the newest row of all)
    const { data: last } = await admin.from('lives').select('n').eq('soul_id', user.id).order('born_at', { ascending: false }).limit(1).maybeSingle();
    const allowed: string[] = [];
    if (fresh) { if (soul) soul.practice = 0; await admin.from('souls').update({ practice: 0 }).eq('user_id', user.id); }
    // the boons a life in Svarga paid for are spent once, by the first birth after it
    if (prev && verdict?.end === 'svarga' && !prev.boons_granted_at) {
      let left = verdict.punya;
      for (const b of BOONS) if (Array.isArray(boons) && boons.includes(b.id) && b.cost <= left) { allowed.push(b.id); left -= b.cost; }
      const { data: took } = await admin.from('lives').update({ boons: allowed, boons_granted_at: new Date().toISOString() }).eq('id', prev.id).is('boons_granted_at', null).select('id');
      if (!took?.length) allowed.length = 0; // (spent a moment ago by another birth)
    }
    const B = birthOf({ samskara: verdict?.samskara ?? null, boons: allowed, practice: soul?.practice ?? 0 }, seeded(life_id));
    // the number the player sees: theirs, unless the life before shows it should be higher (not after beginning again)
    const num = fresh ? n : Math.max(n, (last?.n ?? 0) + 1);
    const { error } = await admin.from('lives').insert({ id: life_id, soul_id: user.id, n: num, place: B.place, lean: B.lean, span: B.span, g0: B.g, tapas0: B.tapas, server_born: true, fresh });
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
