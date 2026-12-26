# Family Games

Crosswords, sudoku, Wordle and Memory for a phone. A plain web page: no server, no accounts, no tracking.

- Names, photos and scores stay in the browser of each phone.
- A challenge link holds the whole game (which puzzle, a first name, a score, and for a home-made crossword its words and clues) after the `#`, so it is not sent to the web host.
- The look follows the season. Try `?season=summer`.
- Sudokus are made on the phone by `sudoku.js`. Each has one solution and never needs guessing. Changing that file changes the puzzles behind old challenge links.
- The questions of the family games are in `family.js`.
- Crossword themes are in `packs.js`. Run `node dev/check.js` after a change, and `node dev/test.js` to play every game in a test browser.

## Optional puzzle writer

`server/` holds a small function that asks Claude for a crossword about any topic. It is switched off: `config.js` has no address, so the page makes no calls to it. The AI key belongs in the secrets of that server, never in this repository. `dev/ai-test.mjs` tests it with a stand-in for Claude.
