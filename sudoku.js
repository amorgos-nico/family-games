// Makes sudokus that can always be solved by reasoning, never by guessing, so each has exactly one solution.
// The same seed and level always give the same puzzle, on every phone. Changing this file changes the puzzles behind old links.
const SUDOKU = (() => {
  const units = [], peers = [];
  for (let b = 0; b < 9; b++) units.push(Array.from({ length: 9 }, (_, i) => (Math.floor(b / 3) * 3 + Math.floor(i / 3)) * 9 + (b % 3) * 3 + i % 3));
  for (let r = 0; r < 9; r++) units.push(Array.from({ length: 9 }, (_, i) => r * 9 + i));
  for (let c = 0; c < 9; c++) units.push(Array.from({ length: 9 }, (_, i) => i * 9 + c));
  for (let i = 0; i < 81; i++) peers.push([...new Set(units.filter((u) => u.includes(i)).flat())].filter((x) => x !== i));
  const bits = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
  const digit = (m) => 32 - Math.clz32(m); // the number that belongs to a single bit

  // cand[i] holds the numbers that still fit in an empty square, as bits
  function look(v) { return v.map((x, i) => { if (x) return 0; let m = 511; for (const p of peers[i]) if (v[p]) m &= ~(1 << v[p] - 1); return m; }); }
  // The next number that follows by reasoning. Level 0: one spot left in a box. 1: also rows, columns and single numbers. 2: also pairs.
  function next(v, level, cand = look(v)) {
    const only = (from, to) => {
      for (let u = from; u < to; u++) for (let d = 0; d < 9; d++) {
        const at = units[u].filter((i) => cand[i] >> d & 1);
        if (at.length === 1) return { i: at[0], n: d + 1, unit: u, how: "spot" };
      }
    };
    const found = only(0, 9); if (found || !level) return found;
    const line = only(9, 27); if (line) return line;
    const i = cand.findIndex((m) => m && !(m & m - 1));
    if (i >= 0) return { i, n: digit(cand[i]), unit: 9 + Math.floor(i / 9), how: "number" };
    if (level < 2) return;
    let changed = false;
    const drop = (cells, m) => { for (const c of cells) if (cand[c] & m) { cand[c] &= ~m; changed = true; } };
    for (const u of units) for (let d = 0; d < 9; d++) {
      const at = u.filter((c) => cand[c] >> d & 1); if (at.length < 2 || at.length > 3) continue;
      for (const o of units) if (o !== u && at.every((c) => o.includes(c))) drop(o.filter((c) => !at.includes(c)), 1 << d);
    }
    for (const u of units) for (const a of u) if (bits(cand[a]) === 2) {
      const twin = u.find((b) => b > a && cand[b] === cand[a]);
      if (twin != null) drop(u.filter((c) => c !== a && c !== twin), cand[a]);
    }
    if (!changed) return;
    const s = next(v, 2, cand);
    return s && { ...s, how: "think" };
  }
  function solves(v, level) {
    v = [...v]; let left = v.filter((x) => !x).length;
    // Work with the same notes all the way through, which is what makes this fast enough for an old phone.
    const cand = look(v);
    while (left) {
      const s = next(v, level, cand); if (!s) return false;
      v[s.i] = s.n; cand[s.i] = 0; left--;
      for (const p of peers[s.i]) { cand[p] &= ~(1 << s.n - 1); if (!v[p] && !cand[p]) return false; }
    }
    return true;
  }
  function full(rng) {
    const v = Array(81).fill(0);
    const fill = () => {
      const cand = look(v); let at = -1, few = 10;
      for (let i = 0; i < 81; i++) if (!v[i]) { const n = bits(cand[i]); if (n < few) { few = n; at = i; } }
      if (at < 0) return true;
      for (const n of shuffle(Array.from({ length: 9 }, (_, d) => d + 1).filter((d) => cand[at] >> d - 1 & 1), rng)) { v[at] = n; if (fill()) return true; }
      v[at] = 0; return false;
    };
    fill(); return v;
  }
  function make(seed, level) {
    const rng = dice(seed), keep = [42, 34, 26][level];
    for (let t = 0; ; t++) {
      const sol = full(rng), v = [...sol]; let n = 81;
      for (const i of shuffle(Array.from({ length: 41 }, (_, i) => i), rng)) {
        const pair = i === 40 ? [40] : [i, 80 - i]; if (n - pair.length < keep) continue;
        pair.forEach((c) => v[c] = 0);
        if (solves(v, level)) n -= pair.length; else pair.forEach((c) => v[c] = sol[c]);
      }
      const good = level < 2 ? n <= keep + 2 : n <= 29 && !solves(v, 1);
      if (good || t === 90) return { given: v.map((x) => x || " ").join(""), solution: sol.join("") };
    }
  }
  return { make, next, units, peers };
})();
