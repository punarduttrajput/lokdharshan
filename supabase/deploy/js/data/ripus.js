// Written by supabase/deploy/build.mjs from js/data/ripus.js: do not edit by hand. Only what js/life/judge.js reads.
export const RIPUS = [
  {"id":"kama","name":"Kama","virtue":"Asankalpa"},
  {"id":"krodha","name":"Krodha","virtue":"Kshama"},
  {"id":"lobha","name":"Lobha","virtue":"Santosha"},
  {"id":"moha","name":"Moha","virtue":"Viveka"},
  {"id":"mada","name":"Mada","virtue":"Vinaya"},
  {"id":"matsarya","name":"Matsarya","virtue":"Mudita"},
];
export const ripuById = (id) => RIPUS.find((r) => r.id === id);
