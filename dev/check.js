// Checks every theme: node dev/check.js
const fs = require("fs"), vm = require("vm"), c = vm.createContext({});
const src = ["park.js", "words.js", "packs.js", "layout.js", "sudoku.js", "family.js"].map((f) => fs.readFileSync(__dirname + "/../" + f, "utf8")).join("\n") + ";this.x={PARKING,ABOUT,toMe,toYou,wrongOnes,CHOICES,WORLD,SPOT,SUDOKU,ANSWERS,PACKS,SEASONAL,makePuzzle}";
// The two helpers that sudoku.js borrows from app.js
const app = fs.readFileSync(__dirname + "/../app.js", "utf8"), dice = app.match(/function dice[\s\S]*?\n}/)[0], mix = app.match(/function shuffle.*/)[0];
vm.runInContext(dice + "\n" + mix + "\n" + src, c);
const { SUDOKU, PACKS, SEASONAL, makePuzzle, ANSWERS } = c.x;
const rnd = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let bad = 0, words = 0; const fail = (...a) => { bad++; console.log(...a); };
if (new Set(ANSWERS).size !== ANSWERS.length) fail("double answers");
for (const id of Object.values(SEASONAL).flat()) if (!PACKS.some((p) => p.id === id)) fail("no theme", id);
for (const p of PACKS) {
  const seen = new Set();
  for (const e of p.entries) {
    words++;
    if (!/^[A-Z]{3,11}$/.test(e.word) || !e.clue || !e.hint) fail(p.title, "form", e);
    if (seen.has(e.word)) fail(p.title, "double", e.word); seen.add(e.word);
    for (const t of [e.clue, e.hint]) if (new RegExp(`\\b${e.word.replace(/S$/, "")}`, "i").test(t)) fail(p.title, "answer in clue", e.word, t);
  }
  let least = 99;
  for (let s = 1; s <= 25; s++) {
    const z = makePuzzle(p.entries, rnd(s)), y = makePuzzle(p.entries, rnd(s));
    if (z.solution !== y.solution) fail("not repeatable", p.title);
    least = Math.min(least, z.words.length);
    const at = (r, k) => r < 0 || k < 0 || r >= z.h || k >= z.w ? "." : z.solution[r * z.w + k], listed = new Set(z.words.map((w) => w.dir + w.r + "," + w.c + "," + w.len));
    if (listed.size !== z.words.length || z.w > 13 || z.h > 15) fail("shape", p.title, s);
    for (let r = 0; r < z.h; r++) for (let k = 0; k < z.w; k++) for (const [d, dr, dc] of [["a", 0, 1], ["d", 1, 0]])
      if (at(r, k) !== "." && at(r - dr, k - dc) === "." && at(r + dr, k + dc) !== ".") { let n = 0; while (at(r + dr * n, k + dc * n) !== ".") n++; if (!listed.has(d + r + "," + k + "," + n)) fail("stray run", p.title, s); }
  }
  if (least < 14) fail("few words", p.title, least);
}
// Counted by plain trial, separately from the reasoning that made the puzzle.
const count = (v) => {
  let at = -1, opts;
  for (let i = 0; i < 81; i++) if (!v[i]) { const o = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !SUDOKU.peers[i].some((p) => v[p] === d)); if (!opts || o.length < opts.length) { opts = o; at = i; } }
  if (at < 0) return 1;
  let n = 0; for (const d of opts) { v[at] = d; n += count(v); if (n > 1) break; } v[at] = 0; return n;
};
let sudokus = 0;
for (const level of [0, 1, 2]) for (let s = 1; s <= 200; s++) {
  const seed = s * 104729, p = SUDOKU.make(seed, level), v = [...p.given].map((x) => +x || 0); sudokus++;
  if (SUDOKU.make(seed, level).given !== p.given) fail("sudoku not repeatable", level, seed);
  if (count([...v]) !== 1) fail("sudoku without one solution", level, seed);
  // Fill some squares in any order, as people do: there must always be a next hint, and it must be right.
  const r = rnd(s), w = v.map((x, i) => x || (r() < .3 ? +p.solution[i] : 0)); let h;
  while (w.includes(0)) { h = SUDOKU.next(w, 2); if (!h || +p.solution[h.i] !== h.n) { fail("bad hint", level, seed); break; } w[h.i] = h.n; }
}
const { ABOUT, toMe, toYou, wrongOnes, CHOICES, WORLD, SPOT } = c.x;
for (const a of ABOUT) { if (/[{}]/.test(toMe(a.q) + toYou(a.q)) || a.wrong.length !== 6 || !a.q.endsWith("?")) fail("question", a.q); for (const w of a.wrong) { const o = wrongOnes(w, a.wrong, Math.random); if (o.length < 2 || o.includes(w)) fail("wrong answers", a.q, w, o); } }
for (const x of CHOICES) if (x.pick.length !== 3) fail("choice", x.q);
for (const x of WORLD) if (!x.t || !(x.y > 1900 && x.y < 2027)) fail("event", x);
for (const s of ["christmas", "winter", "spring", "summer", "autumn"]) for (const l of ["land", "town", "sea"]) { const all = [...SPOT.any, ...SPOT[s], ...SPOT[l]].map((x) => x.t); if (new Set(all).size !== all.length || all.some((x) => !x)) fail("bingo", s, l, all.filter((x, i) => all.indexOf(x) !== i)); }
// The car park: after every move the board is full, settled and playable, and the same moves give the same game.
const { PARKING } = c.x; let parks = 0;
for (let n = 0; n <= 70; n++) for (let s = 1; s <= 4; s++) {
  const a = { seed: n * 1000 + s, count: n || undefined }, b = { ...a }, r = rnd(s + n); PARKING.start(a); PARKING.start(b); parks++;
  while (a.left && !PARKING.won(a)) {
    const all = [...PARKING.moves(a.board), ...[...a.board.keys()].filter((i) => a.board[i] >= 10).map((i) => [i])], m = all[Math.floor(r() * all.length)], before = a.points;
    if (!PARKING.move(a, ...m) || !PARKING.move(b, ...m)) { fail("park: refused", n, m); break; }
    if (a.board.length !== 56 || a.board.some((v) => v == null || !(a.cars.includes(v) || (v >= 10 && v < 16))) || PARKING.groups(a.board).length || !PARKING.moves(a.board).length || a.points < before) { fail("park: board", n, s); break; }
  }
  if (JSON.stringify(a) !== JSON.stringify(b)) fail("park: not repeatable", n, s);
}
console.log(parks, "car parks");
console.log(PACKS.length, "themes,", words, "clues,", sudokus, "sudokus,", bad, "problems");
