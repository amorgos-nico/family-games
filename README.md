# Family Games

Crosswords, sudoku, Wordle and Memory for a phone. A plain web page: no accounts, no tracking.

- Names, photos and scores stay in the browser of each phone, unless the shared album below is switched on.
- A challenge link holds the whole game (which puzzle, a first name, a score, and for a home-made crossword its words and clues) after the `#`, so it is not sent to the web host.
- The look follows the season. Try `?season=summer`.
- Sudokus are made on the phone by `sudoku.js`. Each has one solution and never needs guessing. Changing that file changes the puzzles behind old challenge links.
- The questions of the family games are in `family.js`.
- The car park game is in `park.js`: the rules, the levels and the screens. The names and faces of its drivers are never in this code. Everyone can add their own photo, or one person fills them in for others. They are kept behind the family code (`park_cast`), or on the phone when there is no album.
- Crossword themes are in `packs.js`. Run `node dev/check.js` after a change, and `node dev/test.js` to play every game in a test browser.

## Invitation

`invite.js` is the front door of the games, `meals/` and `mystery/`. They open for a phone that has had the invitation link once: the address of the game with `#family=` and the family code. Without it there is only a screen to paste the link.

- The check compares the code with `FAMILY_PRINT` in `config.js` and needs no server. Leave it empty to open the games to everyone.
- This code is public, so the door keeps passers-by out and no more. The photos and Claude are guarded by the server, which checks the code itself.
- A phone that is in can pass the link on: More, Invite someone.
- An iPhone app on the home screen has its own storage. The invitation stays in the address, so adding the game to the home screen takes it along; an older icon asks for the link once.
- A new code means a new `*_family_code.sql` and the same fingerprint in `config.js`. `node dev/invite-test.js` checks that they match and tries the door.

## Optional shared album

`supabase/functions/album` keeps small square copies of family photos, so that everyone can play with them. It is off while `ALBUM_URL` in `config.js` is empty.

- A phone joins with a family link: the address of the game with `#family=` and the family code. The part after `#` is not sent to the web host. The code can also be pasted under Photos.
- The code is the only lock, so make it long and random (at least 16 letters and digits; 60 bits of chance or more). The database holds only `sha256("family:" + code)`, lower case without spaces or dashes, in `settings` under `family_code`; the newest `*_family_code.sql` migration sets it. That fingerprint may be public because the code is too random to guess, the code itself never. Changing it shuts out every phone until it gets the new link.
- Every phone keeps its own copy, so games work when the server is asleep. Anyone in the family can remove a photo; it goes from the server at once, and from other phones when they next open the game.
- Who, where and when stay on the phone where they were typed.
- `dev/album-test.mjs` tests the server and two phones together, with a real Postgres.

## Optional puzzle writer

`supabase/functions/puzzle` holds a small function that asks Claude for a crossword about any topic. It is switched off: `config.js` has no address, so the page makes no calls to it. The AI key belongs in the secrets of that server, never in this repository. `dev/ai-test.mjs` tests it with a stand-in for Claude.

## Optional games with Claude

`live.js`, `live.css` and `supabase/functions/games` hold three games in which Claude plays along: a photo hunt, draw and guess, and a story. They are switched off and hidden while `LIVE_URL` in `config.js` is empty. `dev/live-test.mjs` plays them with a stand-in for Claude.

## Putting the server online

The GitHub integration of Supabase (working directory `.`, production branch `main`, deploy to production on, automatic branching off) applies new files in `supabase/migrations` and deploys the functions named in `supabase/config.toml` at every push to `main`. Never change a migration that has been applied; add a new one.
