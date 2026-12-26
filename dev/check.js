// Checks every theme: node dev/check.js
const fs = require("fs"), vm = require("vm"), c = vm.createContext({});
const src = ["words.js", "packs.js", "layout.js"].map((f) => fs.readFileSync(__dirname + "/../" + f, "utf8")).join("\n") + ";this.x={ANSWERS,PACKS,SEASONAL,makePuzzle}";
vm.runInContext(src, c);
const { PACKS, SEASONAL, makePuzzle, ANSWERS } = c.x;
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
console.log(PACKS.length, "themes,", words, "clues,", bad, "problems");
