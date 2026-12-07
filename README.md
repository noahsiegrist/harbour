# Wiehnachts Rätsel

A static, mobile-first Christmas puzzle collection with a German interface. Seven games with 64 levels: 16 ice puzzles and eight levels in each other game: Eisrutschen, Geschenkeschieben, Lichter aus, Lichterkette, Sternenwende, Bimaru, and Nonograms. The five interactive games lead the library; the two paper-style games live under “Klassische Logikrätsel”.

Each game unlocks independently in level order. Saved or completed levels remain available. Progress, best stars, hints and moves survive reloads. There is no account or backend.

## Run and verify

- `npm run dev`: serve http://localhost:5173 (no build required).
- `npm test`: rules, save validation, Bimaru/Nonogram uniqueness, level counts, solvability and ice dead-end checks.
- `node scripts/check-library.mjs`: all seven games in touch emulation, home ordering, level selection, wins/unlocks, swipe, undo, hints, checking and save recovery.
- `node scripts/check-pixel8a.mjs`: 393/412 CSS-pixel widths, 740/820/915 heights and enlarged text.

Browser scripts need the dev server, the Playwright dev dependency (`npm install`) and Chromium at `/usr/bin/chromium`. They use isolated headless contexts. The primary target is Pixel 8a portrait, tested in browser emulation, not on a physical device.

## Netlify

Live: https://wiehnachts-raetsel.netlify.app

The site is deployed from `dist` with `netlify.toml`. To publish updates from this linked checkout, run `npx netlify-cli deploy --prod --dir dist --no-build`. GitHub pushes do not yet trigger deployment automatically.

Run the browser checks against production with `GAME_URL=https://wiehnachts-raetsel.netlify.app node scripts/check-library.mjs`.

## Expert ice campaign

Eight 6×6 expert ice puzzles require at least 10–19 moves. They appear first and unlock independently of the original eight warm-up puzzles. Existing boards and saves are preserved. `python3 scripts/harder-ice.py` reproducibly appends missing expert boards. Every reachable stop still has a path to the goal.

## Add levels

Append to `dist/levels.json`. Keep released IDs and definitions unchanged: saved boards depend on them. Level order within each game follows the JSON array. Do not reorder existing records. Old `island`, `collection` and `order` fields remain as content metadata; the library unlocks by game type.

Every level has `id`, `type`, `title`, and `size`.

- **Bimaru** (`bimaru`): `fleet`, `rows`, `cols`, `clues` (index to state), `solution`.
- **Nonogram** (`nonogram`): `solution`; row/column clues are derived from it.
- **Lichter aus** (`lights`), **Sternenwende** (`stars`): `start`, with 0 off and 1 on. Generate starts using legal moves from the solved board. Hints solve the current board over GF(2).
- **Lichterkette** (`network`): `start`, `solution`, `source`. Cable masks: north=1, east=2, south=4, west=8. Any fully connected network with no open ends wins; the stored solution is only used for hints.
- **Eisrutschen** (`ice`): `start` with one 1 for the snowball, `walls` as cell indices, `goal` as a cell index. A move slides until an obstacle or boundary, not until passing the goal. Hints search the current position. Published levels guarantee a route from every reachable stop.
- **Geschenkeschieben** (`slide`): `size: 3`, `start` as a solvable permutation of 0–8. Zero is the empty space. Goal: 1–8 then 0. Hints use A* from the current board.

Marking games use 0 unknown, 1 filled, 2 empty. All answers are necessarily inspectable in static assets: this is a casual solo game.

`node scripts/expand-library.mjs` appends missing levels to reach eight of each game. It leaves existing records unchanged. The original `generate.py` and `mix.mjs` are development regeneration tools, not release update tools: they overwrite the collection. Do not regenerate released boards under existing IDs.

## Saves and rewards

Every move writes schema version 1 to localStorage under `little-harbour:v1`. Export/import transfers saves between devices or domains. Clearing browser data, private browsing expiry, or changing origins can lose access to a local save. No permanent-storage guarantee or automatic cross-device sync is claimed. Concurrent tabs are not synchronized.

Three stars without hints, two with one hint, one with more; the best score is retained. All completions unlock the next level in that game. No time pressure or streak penalties.
