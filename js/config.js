// The Supabase project the game keeps souls in (GAME_PLAN.md 4, Phase C). Both values are public by design: the
// anon key only lets a signed-in player reach their own rows, as the row security in supabase/migrations allows.
// Left empty, the game is played as a guest in this browser only, with no sign-in shown (see supabase/README.md).
export const CLOUD = {
  url: '',      // e.g. 'https://abcdefghijklmnop.supabase.co'
  anonKey: '',  // Project Settings → API → anon public key
};
