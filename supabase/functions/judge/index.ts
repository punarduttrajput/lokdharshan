// POST { life_id } → the verdict of a life that has ended, read from the events stored for it (GAME_PLAN.md 4).
// The browser shows this verdict; it never decides it while the player is signed in and online.
import { caller, cors, isUuid, json, judgeRow, knock } from '../_shared/soul.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { user, admin } = await caller(req);
    if (!user) return json({ error: 'Sign in first' }, 401);
    const { life_id } = await req.json().catch(() => ({}));
    if (!isUuid(life_id)) return json({ error: 'life_id must be a uuid' }, 400);
    const { data: life, error } = await admin.from('lives').select('*').eq('id', life_id).eq('soul_id', user.id).maybeSingle();
    if (error) throw error;
    if (!life) return json({ error: 'No such life' }, 404);
    if (!life.cause) return json({ error: 'This life has not ended' }, 409);
    // (a verdict already given is only read again; reading the book anew waits its turn)
    if (!life.judged_at && !(await knock(admin, user.id))) return json({ error: 'Too soon: ask again in a moment' }, 429);
    return json(await judgeRow(admin, user.id, life));
  } catch (e) {
    console.error(e);
    return json({ error: 'The book could not be read' }, 500);
  }
});
