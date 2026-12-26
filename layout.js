// Turns a list of words and clues into a real, interlocking crossword. The same seed always gives the same puzzle.
const MAXW = 13, MAXH = 15;
function makePuzzle(entries, rng, tries = 40) {
  let best = null;
  const S = 40;
  for (let t = 0; t < tries; t++) {
    const g = Array(S * S).fill("");
    const placed = [];
    let r0 = 99, r1 = -1, c0 = 99, c1 = -1, crosses = 0;
    const put = (e, dir, r, c) => {
      for (let i = 0; i < e.word.length; i++) g[(dir === "a" ? r : r + i) * S + (dir === "a" ? c + i : c)] = e.word[i];
      const re = dir === "a" ? r : r + e.word.length - 1, ce = dir === "a" ? c + e.word.length - 1 : c;
      r0 = Math.min(r0, r); c0 = Math.min(c0, c); r1 = Math.max(r1, re); c1 = Math.max(c1, ce);
      placed.push({ e, dir, r, c });
    };
    const order = entries.map((e) => ({ e, k: e.word.length + rng() * 5 })).sort((a, b) => b.k - a.k).map((x) => x.e);
    put(order[0], "a", 20, 14);
    let todo = order.slice(1);
    for (let pass = 0; pass < 3; pass++) {
      const left = [];
      for (const e of todo) {
        let top = null;
        const L = e.word.length;
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
          const ch = g[r * S + c];
          if (!ch) continue;
          for (let i = 0; i < L; i++) if (e.word[i] === ch) for (const dir of ["a", "d"]) {
            const dr = dir === "a" ? 0 : 1, dc = 1 - dr, sr = r - dr * i, sc = c - dc * i;
            const er = sr + dr * (L - 1), ec = sc + dc * (L - 1);
            if (Math.max(r1, er) - Math.min(r0, sr) >= MAXH || Math.max(c1, ec) - Math.min(c0, sc) >= MAXW) continue;
            if (g[(sr - dr) * S + sc - dc] || g[(er + dr) * S + ec + dc]) continue;
            let x = 0, ok = true;
            for (let k = 0; k < L && ok; k++) {
              const rr = sr + dr * k, cc = sc + dc * k, have = g[rr * S + cc];
              if (have) { if (have !== e.word[k]) ok = false; else x++; }
              else if (g[(rr + dc) * S + cc + dr] || g[(rr - dc) * S + cc - dr]) ok = false;
            }
            if (!ok || x === L) continue;
            const s = x * 10 + rng() * 6;
            if (!top || s > top.s) top = { dir, r: sr, c: sc, s, x };
          }
        }
        if (top) { put(e, top.dir, top.r, top.c); crosses += top.x; } else left.push(e);
      }
      todo = left;
    }
    const score = placed.length * 3 + crosses;
    if (!best || score > best.score) best = { placed, score };
  }
  const p = best.placed;
  const r0 = Math.min(...p.map((x) => x.r)), c0 = Math.min(...p.map((x) => x.c));
  const h = Math.max(...p.map((x) => x.dir === "d" ? x.r + x.e.word.length : x.r + 1)) - r0;
  const w = Math.max(...p.map((x) => x.dir === "a" ? x.c + x.e.word.length : x.c + 1)) - c0;
  const sol = Array(w * h).fill(".");
  for (const x of p) for (let i = 0; i < x.e.word.length; i++) {
    sol[(x.r - r0 + (x.dir === "d" ? i : 0)) * w + x.c - c0 + (x.dir === "a" ? i : 0)] = x.e.word[i];
  }
  const starts = [...new Set(p.map((x) => (x.r - r0) * w + x.c - c0))].sort((a, b) => a - b);
  const words = p.map((x) => ({
    n: starts.indexOf((x.r - r0) * w + x.c - c0) + 1, dir: x.dir, r: x.r - r0, c: x.c - c0,
    len: x.e.word.length, clue: x.e.clue, hint: x.e.hint,
  })).sort((a, b) => a.dir === b.dir ? a.n - b.n : a.dir < b.dir ? -1 : 1);
  return { w, h, solution: sol.join(""), words };
}
