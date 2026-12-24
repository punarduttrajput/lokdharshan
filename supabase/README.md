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
| `migrations/20261219000000_soul_fresh.sql` | `lives.fresh` (the first life after "begin again", sent by the browser on the life's row too, so a life begun offline is honoured), and a trigger that sets the soul's practice to nought when such a row arrives. |
| `migrations/20261220000000_soul_hardening.sql` | The server's clock on every row (`lives.born_at`, `karma_events.created_at`, `lives.ended_at` when the end arrives, `souls.created_at`); a life's end, once told, cannot be changed or taken away; a new life from the browser only when the one before has ended (or was left over two hours ago), and at most 48 lives a day; a save rewritten at most 20 times a minute; `raise_practice()`, so the practice only rises. |
| `migrations/20261222000000_leaderboard.sql` | `souls.name`, a player's public name (2 to 20 letters, digits, spaces, `_` or `-`, Latin, Devanagari or Tamil; unique whatever the case), set and cleared only through `set_name()`; `leaderboard()`, for anyone: the highest punya of one life judged this week, and the fewest lives to Vaikuntha or Satyaloka, 20 names each, names and numbers only. Only lives the server judged and saw begin (`server_born`) count. Applied 2026-12-22. |
| `deploy/build.mjs` | Writes `deploy/js/data/{janma,worlds}.js`, the trimmed data the functions are deployed with. |
| `functions/judge` | `POST { life_id }` → the verdict of an ended life. Judged once; after that it stands. |
| `functions/birth` | `POST { life_id, n, boons, fresh }` → the birth. Judges the life before first if it ended offline. |
| `functions/_shared/soul.ts` | The caller's account, a service-role client, and judging one life (with the ages its acts claim bounded by the server's clocks). |
| `../js/life/cloud.js` | The browser side: sign-in, the sync, and the two calls (each falls back to the browser if slow or offline). |
| `../tests/*.test.mjs` | `node tests/judge.test.mjs`, `node tests/sync.test.mjs` and `node tests/server-copy.test.mjs`. |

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
  the bundle carries two trimmed data files, both written by `node supabase/deploy/build.mjs` (do not edit them by
  hand): `supabase/deploy/js/data/janma.js` (now with each option's text too) and `worlds.js` (the stations of the
  worlds a life walks), uploaded at `js/data/janma.js` and `js/data/worlds.js`. `node tests/server-copy.test.mjs`
  replays acts of every kind against the game's data and fails on any value the judge reads that the copies do not
  hold as the game does (so a field the judge begins to read must be added to `build.mjs`).
- After any change to `js/life/judge.js`, `js/life/karma.js` or the data files (`js/data/janma.js`, `worlds.js`,
  `lokas.js`, `devatas.js`), run `node supabase/deploy/build.mjs`, then deploy both functions again. Phase D (2026-12-10) was deployed this way: version 2 of `judge` and `birth`.
  Phase E (2026-12-12, the `calm` deed, the siddha, the bali and bhogavati situations): version 3 of both.
  Phase F (2026-12-13, the `arpana`, `renounce` and `vision` deeds and the verdict's ways out; the janma copy is
  unchanged): version 4 of both.
  The play-test fixes (2026-12-13: three new childhood situations, `nachiketa`, `aruni` and `upamanyu`, and more
  birthplaces in `birthOf`, with a soul that carries nothing born in any of the three leanings): version 5 of both.
  The 2026-12-19 fixes (`lives.fresh`, the ages bounded by the server's clocks, and arpana closing Svarga to a death
  defending others): the migration applied as `soul_fresh`, then version 7 of both, through the MCP server.
  The 2026-12-20 hardening (deployed 2026-12-22): `20261220000000_soul_hardening.sql` applied as `soul_hardening`
  through the MCP server, then `judge` and `birth` deployed again with the data copy (the yaksha's answers are carried
  whole, so `supabase/deploy/js/data/janma.js` was uploaded with them): version 9 of both.
  The 2026-12-22 play-test fixes (`samskaraOf` breaks a guna tie toward rajas, so sattva carries over only when it
  led): `birth` version 10, `judge` version 11 (its version 10 went up with a stale `worlds.js` copy and was replaced
  at once).
  The six story missions (2026-12-24: the `solve` deed, five more kept safe, the `fish`, `naga`, `dove`, `herbs` and
  `savitri` situations; no migration): `judge` version 13, `birth` version 12.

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
  those lives stay in the book. A first life begun offline says so on its own row (`lives.fresh`): its arrival sets
  the practice to nought, and the judge gives it no samskara, nor the offline lives after it any from before it.
- The book takes each act once (an insert on `(life_id, seq)`). A batch sent again whose acts are already there, the
  same, goes through; other acts in their places mean the life was played on from one save on two devices. The book
  keeps the first to arrive: the browser stops sending that life, takes up the cloud's save when it holds that life,
  and shows the player why (`cloud.status().error`).
- When the birth function's answer comes too late, the browser plays its own birth, and the row the function may
  still write is the one the judge reads. The browser reads that row back when it sends the life's own, and takes up
  its number, span and starting gunas and tapas (its place and leaning stay: the world is already built).
- The age an act claims is bounded by the server's clocks: no older than `AGE0 + minutes since the start (to the act's
  created_at) × 1.2 × 1.5 + 8` years; an act claiming more is judged at that age, and the age at death the same by
  `ended_at`. The start of a life the birth function made is its `born_at`. A life begun offline (`server_born`
  false) has no birth the server saw: its start is the last the server heard from the soul before it (and before
  the offline lives sent with it), the newest act or row to arrive, or the soul's creation. Its span is held to the
  longest its id could have drawn, its starting gunas are the judged life before's (or none), never the browser's,
  and it raises the soul's practice at most one siddhi beyond what it was (`judge.js` `offlineStart`,
  `practiceAfter`). A guest's life in progress when they first sign in is such a life, so its acts may be taken as
  younger than they were.
- No life escapes judgement: `birth` (and `judge`, for a life begun offline) first judges every life before it not
  yet judged that has acts in the book, one whose end never arrived as a plain death (`cause` `{ kind: 'untold' }`).
  The next birth carries from the newest judged life that left a samskara, so an empty row sent in between hides
  nothing. A life that ended offline and was left in the browser (split, refused) blocks the browser's next row for
  two hours unless the birth function makes it. `YEARS_PER_MINUTE`
  in `_shared/soul.ts` must match `js/life/soul.js` (`node tests/sync.test.mjs` checks). Test `?fast` signed out.
- Deploy order for the 2026-12-20 hardening: the migration first (`judge` and `birth` now call `raise_practice` and
  read `souls.created_at`), then both functions. The browser needs no change.
- Deploy order for the 2026-12-19 fixes: apply `20261219000000_soul_fresh.sql` first (the browser now sends
  `lives.fresh`, which an older database refuses), then deploy `judge` and `birth` again, then the site.
- The `missions` table in GAME_PLAN.md is not made: missions travel in the save (`souls.state`) for now.
