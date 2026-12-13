# The server: souls, lives and Chitragupta's book (Phase C)

The game is played from the browser's own save, so it works with no server at all: with `js/config.js` empty, every
player is a guest and no sign-in is shown. With a Supabase project configured, a player can sign in by email link:
- Their save goes up whole, so they can take up the same soul on another device.
- Each life's acts go into `karma_events`, an append-only book.
- Yama's verdict comes from the `judge` function, which replays the book by the game's own rules (`js/life/judge.js`
  and `js/life/karma.js`, imported directly, so the browser and the server can never disagree on a rule).
- The next birth comes from the `birth` function, from the judged samskara, the soul's practice, and the Svarga
  boons the judged punya can pay for.

Nothing waits on the network during play. Offline, the browser decides as before and sends the acts later.

## What is where

| Path | What it is |
|---|---|
| `migrations/20261210000000_soul_ledger.sql` | Tables `souls`, `lives`, `karma_events`; row security (each player only their own); column rights (the browser cannot write a verdict, or change or erase an event). |
| `migrations/20261213000000_soul_guards.sql` | The server's clock for `lives.born_at` (the browser may no longer set it) and `souls.updated_at` (moves only when the save changes, so a device writes only over the copy it last saw); `lives.boons_granted_at` (Svarga boons spent once) and `lives.tapas0`; a 256 KB cap on a save, 4000 acts a life; `knock()`, one function call a moment apart per player. |
| `deploy/build.mjs` | Writes `deploy/js/data/{janma,worlds,ripus}.js`, the trimmed data the functions are deployed with. |
| `functions/judge` | `POST { life_id }` → the verdict of an ended life. Judged once; after that it stands. |
| `functions/birth` | `POST { life_id, n, boons, fresh }` → the birth. Judges the life before first if it ended offline. |
| `functions/_shared/soul.ts` | The caller's account, a service-role client, and judging one life. |
| `../js/life/cloud.js` | The browser side: sign-in, the sync, and the two calls (each falls back to the browser if slow or offline). |
| `../tests/*.test.mjs` | `node tests/judge.test.mjs` and `node tests/sync.test.mjs`. |

## Setting it up (once)

1. Create a project at supabase.com (the free tier is enough to start).
2. Install the Supabase CLI, then from the repository root:
   ```
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase db push
   supabase functions deploy judge --no-verify-jwt
   supabase functions deploy birth --no-verify-jwt
   ```
   (`--no-verify-jwt`: each function checks the caller's sign-in itself with `auth.getUser()`, and the gateway's
   own JWT check can refuse tokens signed with Supabase's newer signing keys.)
   (`link` asks for the database password. If it complains that there is no `supabase/config.toml`, run
   `supabase init` first and keep the files already here.)
3. In the dashboard, under **Authentication → URL Configuration**, set the Site URL to the game's address (for
   GitHub Pages, `https://<user>.github.io/lokdharshan/`) and add `http://localhost:5180/` to the redirect URLs for
   testing. Email sign-in is on by default. The sign-in link works only in the browser that asked for it.
   Supabase's built-in email sends only a few emails an hour, and its templates can't be edited. With your own
   SMTP (Authentication → Emails → Set up SMTP), you can add the code to the Magic Link template, for example
   `<p>Or type this code: {{ .Token }}</p>`. A player who opens the email on another device can then type the
   code into the game, which already has a box for it.
4. Put the project URL and the anon public key (Project Settings → API) in `js/config.js`. Both are public by
   design: row security is what keeps each soul to its own player. Never put the service-role key in the site.

## The live project

The project `ngjdmsynsgthmlfbjgtx` was set up on 2026-12-10 through the Supabase MCP server, not the CLI:
- The migration was applied as `soul_ledger`.
- Both functions were deployed with JWT verification off. Each bundle carries the rule files under their repository
  paths: `judge.js` and `karma.js` whole, and for `js/data/janma.js` the trimmed copy kept in
  `supabase/deploy/js/data/janma.js` (only what the judge reads: each choice's gunas, tags and wrongs, the yaksha's
  right answers, the last thoughts, which endings return). `node tests/server-copy.test.mjs` checks it against the game.
- Since 2026-12-13 the judge also checks the names of shrines, places and inner enemies against the game's data, so
  the bundle carries three trimmed data files, all written by `node supabase/deploy/build.mjs` (do not edit them by
  hand): `supabase/deploy/js/data/janma.js` (now with each option's text too), `worlds.js` (the stations of the
  worlds a life walks) and `ripus.js`, uploaded at `js/data/janma.js`, `js/data/worlds.js` and `js/data/ripus.js`.
- After any change to `js/life/judge.js`, `js/life/karma.js` or the data files (`js/data/janma.js`, `worlds.js`,
  `lokas.js`, `devatas.js`, `ripus.js`), run `node supabase/deploy/build.mjs`, then deploy both functions again. Phase D (2026-12-10) was deployed this way: version 2 of `judge` and `birth`.
  Phase E (2026-12-12, the `calm` deed, the siddha, the bali and bhogavati situations): version 3 of both.
  Phase F (2026-12-13, the `arpana`, `renounce` and `vision` deeds and the verdict's ways out; the janma copy is
  unchanged): version 4 of both.
  The play-test fixes (2026-12-13: three new childhood situations, `nachiketa`, `aruni` and `upamanyu`, and more
  birthplaces in `birthOf`, with a soul that carries nothing born in any of the three leanings): version 5 of both.

## Things to know

- The functions import `../../../js/life/judge.js` from outside `supabase/functions`. The CLI bundles relative
  imports, but check the first deploy: if it refuses, copy `judge.js`, `karma.js` and `js/data/janma.js` into
  `functions/_shared/` with the same layout.
- A guest who signs in: if the account has no soul yet, this browser's soul becomes it (only the life in progress
  has its acts sent, since an ended life keeps no ledger in the browser). If the account already has a soul and this
  browser has lived too, the player chooses which one to keep on this device.
- Signing in with a different account in a browser whose soul is another account's: that soul is put aside in this
  browser (`lokdharshan.soul.v1.<account id>`) and taken up again when its account signs back in; it is never given
  to the new account. A device already linked takes up the cloud's save when another device has saved since and
  nothing changed here, or when the cloud's is further along (more lives); otherwise it writes over the copy it saw.
- "Begin again as a new soul" asks the next birth `fresh`, so nothing carries over from the account's old lives;
  those lives stay in the book.
- The `missions` table in GAME_PLAN.md is not made: missions travel in the save (`souls.state`) for now.
