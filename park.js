// The family car park: slide two cars, three the same drive away. The drivers are the family.
// Names and faces are never in this code: they come from the family server (or this phone) and are filled in under Who is who.
const PARK = {
  title: "Family Park", screen: "park", min: 1, max: 4, duel: true,
  what: "Everyone gets the same car park and 20 moves. The highest score wins. Play here one after the other, or play first and send the link.",
  note: "Is someone far away? Play it yourself, then send them the same car park as a challenge.",
  start(g) { PARKING.start(g); if (g.count) games = games.filter((x) => x.kind !== "park" || !x.count); },
  play: (g) => parkGame(g),
};

/* ---------- the rules, without a screen ---------- */
// A cell holds a car (0-5, one for each driver in the order of ROLES), a bonus (10-15, of the same drivers) or null.
// Changing the rules changes the car parks behind challenge links that were already sent.
const PARKING = (() => {
  const W = 7, H = 8, N = W * H, MOVES = 20;
  const row = (i) => Math.floor(i / W), col = (i) => i % W, bonus = (v) => v >= 10;
  const near = (a, b) => Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b)) === 1;
  const chance = (g, n) => dice((Math.imul(g.seed + 1, 48271) ^ Math.imul(n + 1, 2654435761)) | 0);
  // The cars that drive in are fixed per column, so everyone with the same car park gets the same ones.
  const arriving = (g, c) => g.cars[Math.floor(chance(g, 1000 + c + W * g.drawn[c]++)() * g.cars.length)];

  function groups(b) {
    const hit = new Map(), runs = [];
    const scan = (at, len) => { for (let s = 0; s < len;) { let e = s + 1; const v = b[at(s)]; while (e < len && b[at(e)] === v) e++; if (v != null && !bonus(v) && e - s > 2) runs.push(Array.from({ length: e - s }, (_, k) => at(s + k))); s = e; } };
    for (let r = 0; r < H; r++) scan((k) => r * W + k, W);
    for (let c = 0; c < W; c++) scan((k) => k * W + c, H);
    const out = [];
    for (const run of runs) {
      const joined = [...new Set(run.map((i) => hit.get(i)).filter(Boolean))], all = { cells: new Set(run), v: b[run[0]] };
      for (const j of joined) { j.cells.forEach((i) => all.cells.add(i)); out.splice(out.indexOf(j), 1); }
      all.cells.forEach((i) => hit.set(i, all)); out.push(all);
    }
    return out.map((x) => ({ v: x.v, cells: [...x.cells].sort((p, q) => p - q) }));
  }
  function moves(b) {
    const out = [];
    for (let i = 0; i < N; i++) for (const j of [col(i) < W - 1 ? i + 1 : -1, i + W < N ? i + W : -1]) {
      if (j < 0) continue;
      if (bonus(b[i]) || bonus(b[j])) { out.push([i, j]); continue; }
      if (b[i] === b[j]) continue;
      const t = [...b]; [t[i], t[j]] = [t[j], t[i]];
      if (groups(t).length) out.push([i, j]);
    }
    return out;
  }
  function fill(g, rng) {
    do {
      g.board = [];
      for (let i = 0; i < N; i++) { let v; do v = g.cars[Math.floor(rng() * g.cars.length)]; while ((col(i) > 1 && g.board[i - 1] === v && g.board[i - 2] === v) || (i >= 2 * W && g.board[i - W] === v && g.board[i - 2 * W] === v)); g.board.push(v); }
    } while (moves(g.board).length < 3);
  }
  // Level n: a little harder each time, and easy for a long while.
  function level(n) {
    const rng = dice(n * 7919), size = n < 4 ? 4 : n > 14 && n % 4 === 3 ? 6 : 5, kind = n < 3 ? 0 : (n + 1) % 4;
    // Everyone gets a turn on the road: the drivers of a level shift along with its number.
    const cars = shuffle(Array.from({ length: size }, (_, i) => (n * 2 + i) % 6), rng), up = Math.min(n, 60) / 60, per = size === 4 ? 1.35 : size === 6 ? .72 : 1;
    const k = (x) => Math.max(5, Math.round((x + 8 * up) * per));
    const goal = kind === 0 ? [[cars[0], k(12)], [cars[1], k(12)]] : kind === 1 ? [["snow", Math.round(9 + 13 * up)]] : kind === 2 ? [[cars[0], k(9)], [cars[1], k(9)], [cars[2], k(9)]] : [[cars[0], k(11)], ["snow", Math.round(5 + 8 * up)]];
    return { cars, goal, moves: n < 4 ? 18 : kind % 2 ? 24 : MOVES };
  }
  function reset(g) {
    const l = g.count ? level(g.count) : { cars: [0, 1, 2, 3, 4, 5], goal: null, moves: MOVES };
    g.cars = l.cars; g.left = l.moves; g.goal = l.goal; g.turn = 0; g.points = 0; g.drawn = Array(W).fill(0);
    fill(g, chance(g, 0));
    const snow = l.goal?.find((x) => x[0] === "snow")?.[1] ?? 0;
    g.snow = Array(N).fill(0); shuffle(Array.from({ length: N }, (_, i) => i), chance(g, 1)).slice(0, snow).forEach((i) => { g.snow[i] = 1; });
  }
  const start = (g) => { g.totals = []; reset(g); };
  const won = (g) => !!g.goal && g.goal.every((x) => x[1] <= 0);

  // Plays one move and tells the screen what happened, step by step. a alone: tap a bonus. a and b: swap them.
  function move(g, a, b) {
    const t = g.board, steps = [], rng = chance(g, 100000 + g.turn), swap = b != null;
    if (swap) { if (!near(a, b)) return null; [t[a], t[b]] = [t[b], t[a]]; }
    const fires = swap ? [a, b].filter((i) => bonus(t[i])) : bonus(t[a]) ? [a] : [];
    if (!fires.length && !(swap && groups(t).length)) { if (swap) [t[a], t[b]] = [t[b], t[a]]; return null; }
    if (swap) steps.push({ do: "swap", a, b });
    g.left--; g.turn++;
    let wave = 0;
    const goal = (k, n) => { const x = g.goal?.find((x) => x[0] === k); if (x) x[1] = Math.max(0, x[1] - n); };
    const clear = (cells, each, born = [], extra = {}) => {
      wave++;
      const gone = cells.filter((i) => t[i] != null), melted = gone.filter((i) => g.snow[i]), gain = gone.length * each * Math.min(wave, 5);
      for (const i of gone) { if (!bonus(t[i])) goal(t[i], 1); t[i] = null; }
      for (const i of melted) g.snow[i] = 0;
      goal("snow", melted.length); g.points += gain;
      for (const [i, v] of born) t[i] = v;
      steps.push({ do: "clear", gone, born, melted, gain, wave, ...extra });
    };
    const mix = (cells, extra) => {
      const from = cells.filter((i) => t[i] != null && !bonus(t[i])), to = shuffle([...from], rng), was = [...t];
      from.forEach((i, k) => { t[to[k]] = was[i]; });
      steps.push({ do: "mix", moves: from.map((i, k) => [i, to[k]]), ...extra });
    };
    const fall = () => {
      const down = [], fresh = [];
      for (let c = 0; c < W; c++) {
        let to = (H - 1) * W + c;
        for (let i = to; i >= 0; i -= W) if (t[i] != null) { if (i !== to) { t[to] = t[i]; t[i] = null; down.push([i, to]); } to -= W; }
        const rows = row(to) + 1;
        for (; to >= 0; to -= W) { t[to] = arriving(g, c); fresh.push([to, t[to], rows]); }
      }
      steps.push({ do: "fall", down, fresh });
    };
    const everywhere = Array.from({ length: N }, (_, i) => i);
    const fire = (list, partner) => {
      const queue = [...list], done = new Set(queue);
      while (queue.length) {
        const i = queue.shift(), v = t[i]; if (!bonus(v)) continue;
        let cells = [];
        if (v === 10) { // the crown: every car of one driver bows out
          const n = [0, 1, 2, 3, 4, 5].map((k) => t.filter((x) => x === k).length), who = partner != null && partner < 10 ? partner : n.indexOf(Math.max(...n));
          cells = everywhere.filter((k) => t[k] === who);
        } else if (v === 11) { // mischief: the nearest corner is stirred, and most of it goes
          const r0 = row(i) < H / 2 ? 0 : H - 4, c0 = col(i) < W / 2 ? 0 : W - 4, corner = everywhere.filter((k) => row(k) >= r0 && row(k) < r0 + 4 && col(k) >= c0 && col(k) < c0 + 4 && k !== i);
          mix(corner, { fired: v, at: i }); cells = shuffle([...corner], rng).slice(0, 11);
        } else if (v === 12) cells = everywhere.filter((k) => row(k) === row(i) || col(k) === col(i)); // dinner: a whole row and column
        else if (v === 14) cells = everywhere.filter((k) => row(k) === row(i)); // the race: a whole row
        else if (v === 15) cells = everywhere.filter((k) => Math.abs(row(k) - row(i)) + Math.abs(col(k) - col(i)) < 3); // balloons: everything close by
        for (const k of cells) if (k !== i && bonus(t[k]) && !done.has(k)) { done.add(k); queue.push(k); }
        clear([i, ...cells.filter((k) => k !== i && !bonus(t[k]))], 15, [], { fired: v, at: i });
        if (v === 13) mix(everywhere, { chaos: true }); // chaos: everything somewhere else
        partner = null;
      }
      fall();
    };
    if (fires.length) fire(fires, swap ? t[fires[0] === a ? b : a] : null);
    let found, first = true;
    while ((found = groups(t)).length) {
      const born = [];
      for (const f of found) if (f.cells.length > 3) born.push([(first && swap && [b, a].find((i) => f.cells.includes(i) && !born.some((x) => x[0] === i))) || f.cells[f.cells.length >> 1], 10 + f.v]);
      first = false;
      clear(found.flatMap((f) => f.cells), 10, born, { best: Math.max(...found.map((f) => f.cells.length)) });
      fall();
    }
    // Nobody can move any more: the joker helps, for free.
    if (!moves(t).length) {
      const pool = [...t]; let k = 0;
      do shuffle(pool, rng); while ((groups(pool).length || !moves(pool).length) && ++k < 300);
      if (k < 300) g.board.splice(0, N, ...pool); else fill(g, rng);
      steps.push({ do: "deal", rescue: true });
    }
    return steps;
  }
  return { W, H, N, MOVES, row, col, bonus, near, groups, moves, level, reset, start, move, won };
})();

/* ---------- who drives what ---------- */
const ROLES = [
  { id: "crown", ask: "The princess", icon: "👑", paint: "#d9468a", tint: "#ffd9ea", bonus: "Crown", does: "Every car of one driver leaves", say: (n) => `${n}'s crown!`, look: `<path d="M12 22Q12 2 30 2T48 22L50 40H10Z" fill="#e9c35a"/><path d="M19 9l3-8 8 6 8-6 3 8z" fill="#f5b82e" stroke="#a87400"/>` },
  { id: "mischief", ask: "The naughty one", icon: "😈", paint: "#7a4fc0", tint: "#e6dafa", bonus: "Mischief", does: "Turns a corner upside down and clears most of it", say: (n) => `${n} is up to mischief!`, look: `<path d="M13 20L10 3l12 7zM47 20L50 3l-12 7z" fill="#c2352b"/>`, hair: `<path d="M12 20q18-12 36 0q-1-14-18-14T12 20z" fill="#9b9b9b"/>` },
  { id: "dinner", ask: "Cooks the best Christmas dinner", icon: "🍗", paint: "#2e8b57", tint: "#d3f0df", bonus: "Christmas dinner", does: "Eats up a whole row and column", say: (n) => `${n}'s Christmas dinner!`, look: `<path d="M11 26Q8 8 30 7t19 19l1 10H10Z" fill="#b5713c"/><path d="M19 12v-5q-6-6 2-7q9-4 18 0q8 1 2 7v5z" fill="#fff" stroke="#b9b9b9"/>` },
  { id: "chaos", ask: "The joker", icon: "🌀", paint: "#e07b1a", tint: "#ffe6c9", bonus: "Chaos", does: "Muddles up the whole car park, and tells a joke", say: (n) => `${n} stirs things up!`, look: `<path d="M30 14Q14 0 8 14q8-3 12 6zM30 14Q46 0 52 14q-8-3-12 6z" fill="#2f6fd0"/><circle cx="8" cy="15" r="3" fill="#ffd34d"/><circle cx="52" cy="15" r="3" fill="#ffd34d"/>` },
  { id: "race", ask: "A grandchild", icon: "🏁", paint: "#1f7fc4", tint: "#d3eafb", bonus: "Race", does: "Races off with a whole row", say: (n) => `${n} races past!`, look: `<circle cx="9" cy="20" r="7" fill="#7a4a24"/><circle cx="51" cy="20" r="7" fill="#7a4a24"/>`, hair: `<path d="M11 21Q14 5 30 5t19 16Q38 11 30 13T11 21z" fill="#7a4a24"/>` },
  { id: "balloons", ask: "Another grandchild", icon: "🎈", paint: "#c9372c", tint: "#ffdcd8", bonus: "Balloons", does: "Pop! Everything close by is gone", say: (n) => `${n}'s balloons!`, look: `<path d="M12 40Q4 6 30 5t18 35z" fill="#d9792b"/>`, hair: `<path d="M22 4l8 4 8-4v9l-8-4-8 4z" fill="#3aa0a0"/>` },
];
const PRAISE = ["How very polite!", "Beautiful!", "Smart move!", "So caring!", "Blond and brilliant!"];
const JOKES = ["When is a car not a car? When it turns into a car park.", "What has four wheels and flies? A bin lorry.", "What do you call a frog with a broken-down car? Toad away.", "What does a sheep drive? A Lamborghini.", "My car is very tired. It's exhausted.", "I know a good joke about brakes, but I can't stop.", "All parked so neatly? We can't have that.", "Without me this would be a very boring family.", "I'm not lost. I'm giving us a tour.", "I'd tell you the one about the roundabout, but it goes on and on.", "I parked it perfectly. Somebody moved the car park."];
let lastJoke = -1;
const joke = () => { let i; do i = Math.floor(Math.random() * JOKES.length); while (i === lastJoke); return JOKES[lastJoke = i]; };

// { family: {name}, crown: {name, face, v}, ... }. `v` is the server's mark of the face this phone last saw.
// `todo` says which of the two still has to be sent to the family server: {name, face}.
let cast = {};
const driver = (i) => cast[ROLES[i]?.id]?.name || ROLES[i].ask.replace("Cooks the best Christmas dinner", "The cook");
const isFace = (f) => typeof f === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f);
const faceArt = (r, cx = 30, cy = 23) => isFace(cast[r.id]?.face)
  ? `<clipPath id="clip-${r.id}"><circle cx="${cx}" cy="${cy}" r="21"/></clipPath><image href="${cast[r.id].face}" x="${cx - 21}" y="${cy - 21}" width="42" height="42" clip-path="url(#clip-${r.id})" preserveAspectRatio="xMidYMid slice"/><circle cx="${cx}" cy="${cy}" r="21" fill="none" stroke="${r.paint}" stroke-width="2.500"/>`
  : `${r.look}<circle cx="30" cy="26" r="16" fill="#f3cda9"/>${r.hair ?? ""}<circle cx="24" cy="26" r="2" fill="#1f2430"/><circle cx="36" cy="26" r="2" fill="#1f2430"/><path d="M24 32q6 6 12 0" fill="none" stroke="#1f2430" stroke-width="2" stroke-linecap="round"/>`;
function paintCast() {
  cast = store.get("cast", {}) ?? {};
  NAMES.park = cast.family?.name ? `${cast.family.name} Park` : PARK.title;
  let el = document.getElementById("cars");
  if (!el) { el = document.createElement("div"); el.id = "cars"; el.setAttribute("aria-hidden", "true"); document.body.append(el); }
  el.innerHTML = `<svg width="0" height="0">${ROLES.map((r, i) => `<symbol id="car-${i}" viewBox="0 0 60 60"><rect x="2" y="2" width="56" height="56" rx="13" fill="${r.tint}"/>${faceArt(r)}<rect x="8" y="50" width="10" height="8" rx="3" fill="#1f2430"/><rect x="42" y="50" width="10" height="8" rx="3" fill="#1f2430"/><path d="M5 46q0-5 6-5h38q6 0 6 5v8H5z" fill="${r.paint}"/><path d="M11 41h38q6 0 6 5H5q0-5 6-5z" fill="#fff3"/><circle cx="12" cy="48.500" r="3.400" fill="#fff3b0"/><circle cx="48" cy="48.500" r="3.400" fill="#fff3b0"/><rect x="21" y="46.500" width="18" height="5" rx="2" fill="#0004"/></symbol>`).join("")}</svg>`;
  const t = $('[data-kind="park"] .big'); if (t) t.textContent = NAMES.park;
}
const car = (i) => `<svg viewBox="0 0 60 60" aria-hidden="true"><use href="#car-${i}"/></svg>`;
const pending = (x) => typeof x?.todo === "number" ? { name: x.todo, ...(x.face ? { face: x.todo } : {}) } : x?.todo ?? {};
function setCast(id, change) {
  const all = store.get("cast", {}) ?? {}, todo = { ...pending(all[id]) };
  for (const k in change) todo[k] = Math.random();
  all[id] = { ...all[id], ...change, todo }; const ok = store.set("cast", all); paintCast(); return ok;
}
// Who holds this phone: chosen once, or known because the name is the same.
const myRole = () => { const i = ROLES.findIndex((r) => r.id === store.get("iam", "")); return i >= 0 ? i : ROLES.findIndex((r) => me && cast[r.id]?.name?.toLowerCase() === me.toLowerCase()); };
// The small face next to a player's name, in every game.
function avatar(name) {
  const mine = name === me ? myRole() : -1, r = ROLES[mine >= 0 ? mine : ROLES.findIndex((r) => name && cast[r.id]?.name?.toLowerCase() === String(name).toLowerCase())];
  return r && isFace(cast[r.id]?.face) ? `<img class="ava" alt="" src="${cast[r.id].face}">` : "";
}

let casting = null, recast = false;
function syncCast() {
  if (casting) { recast = true; return casting; } // something changed meanwhile: once more when this round is done
  return casting = (async () => { do { recast = false; await syncCastOnce(); } while (recast); })().finally(() => { casting = null; });
}
async function syncCastOnce() {
  if (!inAlbum()) return;
  let one; const clashes = []; // one at a time, so a change made meanwhile goes along too
  while (one = Object.entries(store.get("cast", {}) ?? {}).find(([, x]) => Object.keys(pending(x)).length)) {
    const [id, x] = one, sent = pending(x), body = { role: id };
    if ("name" in sent) body.name = x.name ?? "";
    // The server only takes a face if this phone knew the one that is there now, so nobody wipes out a new photo by accident.
    if ("face" in sent) { body.face = x.face ? x.face.split(",")[1] : null; body.was = x.v ?? null; }
    let v, lost = false;
    try { ({ v } = await album("cast-save", body)); } catch (e) { if (!e.taken) throw e; lost = true; clashes.push({ id, face: x.face }); }
    const all = store.get("cast", {}), y = all[id], left = { ...pending(y) };
    if (lost) { if (left.face === sent.face) { delete left.face; y.face = null; } } // the name goes again on its own
    else for (const k in sent) if (left[k] === sent[k]) delete left[k];
    if (!lost && "face" in sent) y.v = v ?? null;
    if (Object.keys(left).length) y.todo = left; else delete y.todo;
    store.set("cast", all);
  }
  const got = (await album("cast")).cast; if (!Array.isArray(got)) return;
  const now = store.get("cast", {}) ?? {}, next = Object.fromEntries(Object.entries(now).filter(([, x]) => x.todo));
  for (const x of got) if (x.role === "family" || ROLES.some((r) => r.id === x.role)) {
    const own = now[x.role], todo = pending(own), y = { name: tidy(x.name), face: x.face ? "data:image/jpeg;base64," + x.face : null, v: x.v ?? null };
    if ("name" in todo) y.name = own.name;
    if ("face" in todo) { y.face = own.face; y.v = own.v ?? null; }
    if (own?.todo) y.todo = own.todo;
    next[x.role] = y;
  }
  const flat = (c) => JSON.stringify(["family", ...ROLES.map((r) => r.id)].map((k) => [c[k]?.name || "", c[k]?.face || ""])), before = flat(cast);
  store.set("cast", cast = next); if (flat(next) !== before) { paintCast(); dispatchEvent(new Event("cast")); }
  if (clashes.length) askClash(clashes[0]);
}
// Someone else was just a little earlier with a photo of the same person.
function askClash({ id, face }) {
  const i = ROLES.findIndex((r) => r.id === id); if (i < 0 || !isFace(face) || $("#dialog").open) return;
  ask(`<h2>${esc(driver(i))} already has a photo</h2><div class="both"><span><img alt="" src="${esc(cast[id]?.face ?? "")}">The one in the game</span><span><img alt="" src="${face}">Your new one</span></div><button class="btn" value="no">Keep the one in the game</button><button class="btn light" value="yes">Use the new one</button>`, () => { setCast(id, { face }); dispatchEvent(new Event("cast")); syncCast().catch(() => {}); });
}
// Puts a face in the car, after asking if that would replace a photo that is not known to be your own.
function giveFace(i, face, done) {
  const { id } = ROLES[i], own = store.get("iam", "") === id && store.get("selfie", false);
  const save = () => { if (!setCast(id, { face })) toast("This phone has no room for that photo."); done(); syncCast().catch(() => {}); };
  if (cast[id]?.face && !own) sure(face ? `Replace the photo of ${driver(i)} for everyone?` : `Remove the photo of ${driver(i)} for everyone?`, face ? "Replace it" : "Remove it", save); else save();
}

function parkScreen() {
  const draw = () => {
    const p = store.get("park", { level: 1, stars: {} }), stars = Object.values(p.stars).reduce((a, b) => a + b, 0), faces = ROLES.filter((r) => cast[r.id]?.face).length, m = myRole(), mine = m >= 0 && !!cast[ROLES[m].id]?.face;
    app.innerHTML = `${bar(NAMES.park, stars ? `★ ${stars}` : "")}<div class="pad"><div class="lot">${ROLES.map((_, i) => car(i)).join("")}</div>
      ${mine ? `<div class="me">${car(m)}<div><b>That's you, ${esc(me)}!</b><button id="selfie">Change my photo</button></div></div>`
        : store.get("later", false) ? `<button class="btn light" id="selfie">Add my photo</button>`
        : `<div class="invite"><h2>${esc(me)}, take the wheel!</h2><p>Take a photo of yourself and drive along in the game.</p><button class="btn gold" id="selfie">Add my photo</button><button class="btn light" id="later">Not now</button></div>`}
      <button class="btn" id="level">Play level ${p.level}</button><button class="btn light" id="duel">Play against each other</button>
      <h2>How it works</h2><p>Slide a car to the one next to it. Three or more of the same driver in a row drive away. Get four or more and that driver leaves a bonus. Tap it to use it.</p>
      <div class="bonuses">${ROLES.map((r, i) => `<div><i>${r.icon}</i><span><b>${esc(cast[r.id]?.name ? `${cast[r.id].name}: ${r.bonus.toLowerCase().replace("christmas", "Christmas")}` : r.bonus)}</b><small>${r.does}</small></span></div>`).join("")}</div>
      <button class="btn light" id="whois">${faces < ROLES.length ? "Add names and faces for others" : "Change names and faces"}</button></div>`;
    $("#selfie").onclick = () => go("parkme");
    if ($("#later")) $("#later").onclick = () => { store.set("later", true); draw(); };
    $("#whois").onclick = () => go("parkcast");
    $("#level").onclick = () => begin({ kind: "park", count: p.level, seed: newSeed(), players: [me] }, false);
    $("#duel").onclick = () => go("setup", { kind: "park" });
  };
  draw(); addEventListener("cast", draw); leave = () => removeEventListener("cast", draw);
  syncCast().catch(() => {});
}

function castScreen() {
  const draw = () => {
    app.innerHTML = `${bar("Who is who?")}<div class="pad"><p>Pick a face and a name for every driver. ${inAlbum() ? "Handy for anyone without a phone. Only people with the invitation can see it." : "Names and faces stay on this phone."}</p>
      <label class="tag">Your family name<input type="text" id="famname" maxlength="16" autocomplete="off" value="${esc(cast.family?.name ?? "")}"></label>
      ${ROLES.map((r, i) => `<div class="cast"><button data-face="${i}" aria-label="Choose a face for: ${r.ask}">${car(i)}<span>${cast[r.id]?.face ? "Change" : "Photo"}</span></button><label class="tag"><span>${r.icon} ${r.ask}</span><input type="text" data-name="${i}" maxlength="16" autocomplete="off" placeholder="Name" value="${esc(cast[r.id]?.name ?? "")}"></label></div>`).join("")}
      <button class="btn gold" id="ready">Done</button></div>`;
    $("#famname").onchange = (e) => { setCast("family", { name: tidy(e.target.value) }); send(); };
    $$("[data-name]").forEach((b) => b.onchange = () => { setCast(ROLES[b.dataset.name].id, { name: tidy(b.value) }); send(); });
    $$("[data-face]").forEach((b) => b.onclick = () => pickFace(+b.dataset.face, (face) => giveFace(+b.dataset.face, face, () => { const y = scrollY; draw(); scrollTo(0, y); })));
    $("#ready").onclick = async () => { const b = $("#ready"); b.disabled = true; b.textContent = "Saving"; try { await syncCast(); } catch (e) { toast("Saved on this phone. I'll share it with the family when there is a connection."); } go("park", {}, true); };
  };
  const send = () => syncCast().catch(() => {});
  // A change from elsewhere waits while someone is typing here.
  const fresh = () => { if ($(".crop")) return; if (!app.contains(document.activeElement) || document.activeElement.tagName !== "INPUT") draw(); };
  draw(); addEventListener("cast", fresh); leave = () => { removeEventListener("cast", fresh); $(".crop")?.remove(); };
  send();
}

// Everyone on their own phone: who am I, and a photo of myself.
function meScreen() {
  let asking = myRole() < 0;
  const shared = inAlbum() ? "Everyone with the invitation will see it in the game." : "It stays on this phone.";
  const draw = () => {
    const m = myRole();
    if (asking || m < 0) {
      app.innerHTML = `${bar("My photo")}<div class="pad"><h1>Which one is you?</h1><div class="drivers">${ROLES.map((r, i) => `<button data-me="${i}">${car(i)}<b>${esc(cast[r.id]?.name || r.ask)}</b></button>`).join("")}</div><button class="btn light" id="skip">Not now</button></div>`;
      $$("[data-me]").forEach((b) => b.onclick = () => { const { id } = ROLES[b.dataset.me]; if (store.get("iam", "") !== id) { store.set("iam", id); store.set("selfie", false); } if (!cast[id]?.name) { setCast(id, { name: me }); syncCast().catch(() => {}); } asking = false; draw(); scrollTo(0, 0); });
    } else {
      const has = !!cast[ROLES[m].id]?.face;
      app.innerHTML = `${bar("My photo")}<div class="pad mine"><h1>${has ? "This is you!" : `Hello, ${esc(cast[ROLES[m].id]?.name || me)}!`}</h1><div class="big-car">${car(m)}</div><p>${has ? "Happy with it? You can always take a new one." : `Take a photo of yourself, or choose one you already have. ${shared}`}</p>
        <button class="btn gold" id="snap">${has ? "Take a new photo" : "Take a photo"}</button><button class="btn light" id="choose">Choose a photo</button><input type="file" accept="image/*" capture="user" id="cam" hidden><input type="file" accept="image/*" id="lib" hidden>
        <button class="btn light" id="skip">${has ? "Done" : "Not now"}</button><button class="plain" id="notme">I'm someone else</button></div>`;
      $("#snap").onclick = () => $("#cam").click(); $("#choose").onclick = () => $("#lib").click();
      $("#cam").onchange = $("#lib").onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) pickFace(m, (face) => giveFace(m, face, () => { store.set("iam", ROLES[m].id); store.set("selfie", !!face); draw(); scrollTo(0, 0); if (face) toast("Looking good!"); }), f); };
      $("#notme").onclick = () => { asking = true; draw(); scrollTo(0, 0); };
    }
    $("#skip").onclick = () => { store.set("later", true); go("park", {}, true); };
  };
  const fresh = () => { if (!$(".crop")) draw(); };
  draw(); addEventListener("cast", fresh); leave = () => { removeEventListener("cast", fresh); $(".crop")?.remove(); };
  syncCast().catch(() => {});
}

// Choose a photo and move the face into the circle: drag with one finger, zoom with two or with the slider.
async function pickFace(i, done, file) {
  const r = ROLES[i], own = cast[r.id]?.face, d = document.createElement("div"), pics = (await allPhotos()).reverse();
  if (!$(".cast, .mine")) return;
  d.className = "crop"; d.innerHTML = `<h1>${esc(cast[r.id]?.name || r.ask)}</h1><div class="choose"><button class="btn gold" data-from="0">Take a photo</button><button class="btn light" data-from="1">Choose a photo</button><input type="file" accept="image/*" capture="${file ? "user" : "environment"}" hidden><input type="file" accept="image/*" hidden>${own ? `<button class="btn light" id="noface">Remove this face</button>` : ""}<button class="btn light" data-stop>Cancel</button>${pics.length ? `<h2>Or from the album</h2><div class="album">${pics.map((p, k) => `<div><button class="open-photo" data-pic="${k}" aria-label="Use this photo"><img alt="" src="${esc(p.data)}"></button></div>`).join("")}</div>` : ""}</div>
    <div class="frame" hidden><p>Drag the face into the circle.</p><canvas width="600" height="600"></canvas><label>Closer<input type="range" min="0" max="100" value="0" aria-label="Zoom"></label><button class="btn gold" id="use">Use this face</button><button class="btn light" id="other">Another photo</button></div>`;
  app.append(d); d.scrollTop = 0;
  const cv = $("canvas", d), x = cv.getContext("2d"), range = $("[type=range]", d), fingers = new Map(); let pic, s, least, px, py;
  const paint = () => {
    s = Math.min(Math.max(s, least), least * 8); const w = pic.width * s, h = pic.height * s;
    px = Math.min(0, Math.max(600 - w, px)); py = Math.min(0, Math.max(600 - h, py));
    range.value = Math.log(s / least) / Math.log(8) * 100;
    x.drawImage(pic, px, py, w, h);
    x.fillStyle = "#000a"; x.beginPath(); x.rect(0, 0, 600, 600); x.moveTo(580, 300); x.arc(300, 300, 280, 0, Math.PI * 2, true); x.fill("evenodd");
    x.strokeStyle = "#fff"; x.lineWidth = 6; x.beginPath(); x.arc(300, 300, 280, 0, 7); x.stroke();
  };
  const zoom = (to, cx = 300, cy = 300) => { to = Math.min(Math.max(to, least), least * 8); px = cx - (cx - px) * to / s; py = cy - (cy - py) * to / s; s = to; paint(); };
  const open = (src, tidyUp) => {
    const img = new Image();
    img.onerror = () => { tidyUp?.(); toast("I can't open that photo."); };
    img.onload = () => {
      const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight)); pic = document.createElement("canvas");
      pic.width = Math.max(1, Math.round(img.naturalWidth * k)); pic.height = Math.max(1, Math.round(img.naturalHeight * k)); pic.getContext("2d").drawImage(img, 0, 0, pic.width, pic.height); tidyUp?.();
      least = s = 600 / Math.min(pic.width, pic.height); px = (600 - pic.width * s) / 2; py = (600 - pic.height * s) / 3;
      $(".choose", d).hidden = true; $(".frame", d).hidden = false; d.scrollTop = 0; paint();
    };
    img.src = src;
  };
  const at = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * 600 / b.width, (e.clientY - b.top) * 600 / b.height]; };
  const mid = () => { const [a, b = a] = [...fingers.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
  cv.onpointerdown = (e) => { if (fingers.size > 1) return; try { cv.setPointerCapture(e.pointerId); } catch {} fingers.set(e.pointerId, at(e)); };
  cv.onpointermove = (e) => { if (!fingers.has(e.pointerId)) return; const a = mid(); fingers.set(e.pointerId, at(e)); const b = mid(); px += b[0] - a[0]; py += b[1] - a[1]; if (fingers.size > 1 && a[2] > 20) zoom(s * b[2] / a[2], b[0], b[1]); else paint(); };
  cv.onpointerup = cv.onpointercancel = (e) => fingers.delete(e.pointerId);
  range.oninput = () => zoom(least * 8 ** (range.value / 100));
  const inputs = $$("[type=file]", d), load = (f) => { const u = URL.createObjectURL(f); open(u, () => URL.revokeObjectURL(u)); };
  $$("[data-from]", d).forEach((b) => b.onclick = () => inputs[b.dataset.from].click());
  inputs.forEach((n) => n.onchange = () => { const f = n.files[0]; if (f) load(f); n.value = ""; });
  $(".choose", d).onclick = (e) => { const b = e.target.closest("[data-pic]"); if (b) open(pics[b.dataset.pic].data); if (e.target.closest("[data-stop]")) d.remove(); };
  if (own) $("#noface", d).onclick = () => { d.remove(); done(null); };
  $("#other", d).onclick = () => { $(".choose", d).hidden = false; $(".frame", d).hidden = true; };
  $("#use", d).onclick = () => {
    const c = document.createElement("canvas"), k = 200 / 560; c.width = c.height = 200;
    c.getContext("2d").drawImage(pic, (px - 20) * k, (py - 20) * k, pic.width * s * k, pic.height * s * k);
    d.remove(); done(c.toDataURL("image/jpeg", .85));
  };
  if (file) load(file);
}

/* ---------- playing ---------- */
function parkGame(g) {
  const { W, H, N, row, col, bonus } = PARKING, many = g.players.length > 1, calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const SNOW = { autumn: ["🍂", "leaves", "Leaves"], spring: ["💧", "puddle", "Puddles"], summer: ["💧", "puddle", "Puddles"] }[window.SEASON] ?? ["❄️", "snow", "Snow"];
  const title = g.count ? `Level ${g.count}` : NAMES.park;
  app.innerHTML = `${bar(title)}<div class="play park"><div class="goals" id="goals"></div><div class="grid" id="grid" role="application" aria-label="Car park"></div><p class="tip" id="tip"></p><div id="end"></div></div>`;
  const grid = $("#grid"), here = () => grid.isConnected; let els = [], chosen = null, busy = false, quiet = 0;
  const hold = (b) => { busy = b; grid.setAttribute("aria-busy", b); };
  const wait = (ms) => new Promise((ok) => setTimeout(ok, calm ? ms / 3 : ms));
  const put = (el, i, up = 0) => { el.style.transform = `translate(${col(i) * 100}%,${(row(i) - up) * 100}%)`; };
  const make = (i, v, up) => { const el = document.createElement("div"); el.className = bonus(v) ? "tile-car bonus" : "tile-car"; el.dataset.v = v; el.innerHTML = `<span>${bonus(v) ? `<i style="--p:${ROLES[v - 10].paint}">${ROLES[v - 10].icon}</i>` : car(v)}</span>`; put(el, i, up); grid.append(el); return els[i] = el; };
  const snow = () => grid.querySelectorAll(".bay").forEach((b, i) => { b.className = "bay" + (g.snow[i] ? " " + SNOW[1] : ""); });
  const deal = () => { grid.innerHTML = Array.from({ length: N }, () => `<b class="bay"></b>`).join(""); els = []; g.board.forEach((v, i) => make(i, v)); snow(); };
  const top = () => {
    $("#chip").textContent = many ? g.players[g.now] : g.chal ? `${g.chal.name}: ${g.chal.score}` : "";
    $("#goals").innerHTML = `<div><b>${g.left}</b><small>${g.left === 1 ? "move" : "moves"}</small></div>` + (g.goal ? g.goal.map(([k, n]) => `<div class="${n ? "" : "met"}">${k === "snow" ? `<i>${SNOW[0]}</i>` : car(k)}<b>${n || "✓"}</b></div>`).join("") : `<div><b>${g.points}</b><small>points</small></div>`);
  };
  const tip = (t) => { $("#tip").textContent = t; };
  const shout = (t, long) => { const el = document.createElement("div"); el.className = "shout" + (long ? " long" : ""); el.textContent = t; $$(".shout", grid).forEach((x) => x.remove()); grid.append(el); setTimeout(() => el.remove(), long ? 3000 : 1300); };
  const pick = (i) => { if (chosen != null) els[chosen]?.classList.remove("on"); chosen = i; if (i != null) els[i].classList.add("on"); };
  const start = () => tip(g.count === 1 && !g.turn ? "Slide a car to swap it with the one next to it." : g.goal ? g.goal.some((x) => x[0] === "snow") ? `${SNOW[2]} on a parking space? Make a match on it.` : "Pick up the drivers at the top." : g.turn ? "" : "The highest score wins. Good luck!");

  async function go2(a, b) {
    if (busy || g.done || !g.left || PARKING.won(g)) return;
    const steps = PARKING.move(g, a, b); pick(null); quiet = 0;
    if (!steps) { // no match: there and back again
      if (b == null || !PARKING.near(a, b)) return;
      hold(true); put(els[a], b); put(els[b], a); await wait(190); if (here()) { put(els[a], a); put(els[b], b); await wait(190); } hold(false); return;
    }
    hold(true); saveGames(); tip(""); top();
    for (const s of steps) {
      if (!here()) return;
      if (s.do === "swap") { [els[s.a], els[s.b]] = [els[s.b], els[s.a]]; put(els[s.a], s.a); put(els[s.b], s.b); await wait(200); }
      if (s.do === "clear") {
        if (s.fired) { shout(ROLES[s.fired - 10].say(driver(s.fired - 10))); await wait(350); if (!here()) return; }
        else if (s.best > 3 || s.wave > 2) shout(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
        const plus = document.createElement("div"), m = s.at ?? s.gone[s.gone.length >> 1]; plus.className = "plus"; plus.textContent = "+" + s.gain; plus.style.left = `${(col(m) + .5) / W * 100}%`; plus.style.top = `${row(m) / H * 100}%`; if (!g.goal) { grid.append(plus); setTimeout(() => plus.remove(), 900); }
        for (const i of s.gone) { const el = els[i]; els[i] = null; if (el) { el.classList.add("off"); setTimeout(() => el.remove(), 300); } }
        for (const i of s.melted) $$(".bay", grid)[i].className = "bay";
        await wait(260); if (!here()) return;
        for (const [i, v] of s.born) make(i, v).classList.add("new");
        if (s.born.length) await wait(200);
      }
      if (s.do === "mix") {
        if (s.chaos) { const t = joke(); shout(t, true); tip(t); await wait(500); if (!here()) return; }
        const was = [...els]; for (const [f, t] of s.moves) { els[t] = was[f]; put(els[t], t); }
        await wait(s.chaos ? 900 : 420);
      }
      if (s.do === "fall") {
        const was = [...els]; for (const [f, t] of s.down) els[f] = null; for (const [f, t] of s.down) { els[t] = was[f]; put(els[t], t); }
        const fresh = s.fresh.map(([i, v, up]) => [make(i, v, up), i]); grid.offsetWidth; for (const [el, i] of fresh) put(el, i);
        await wait(280);
      }
      if (s.do === "deal") { const t = `Stuck? ${driver(3)} stirs things up. ${joke()}`; shout(t, true); tip(t); await wait(900); if (!here()) return; deal(); }
    }
    if (!here()) return;
    // What is on the screen must be what is in the rules.
    if (g.board.some((v, i) => +els[i]?.dataset.v !== v)) deal();
    snow(); top(); hold(false); settle();
  }
  function panel(head, text, buttons) {
    const el = $("#end"); el.style.marginTop = "auto"; tip("");
    el.innerHTML = `<div class="end"><h1>${esc(head)}</h1>${text}${buttons}<button class="btn light" data-back>Home</button></div>`; el.scrollIntoView({ block: "end" });
  }
  function settle() {
    if (g.goal) {
      const again = (n) => begin({ kind: "park", count: n, seed: newSeed(), players: [me] });
      if (PARKING.won(g)) {
        const p = store.get("park", { level: 1, stars: {} }), stars = g.left > 7 ? 3 : g.left > 2 ? 2 : 1;
        p.stars[g.count] = Math.max(stars, p.stars[g.count] ?? 0); p.level = Math.max(p.level, g.count + 1); store.set("park", p);
        g.done = true; games = games.filter((x) => x.id !== g.id); saveGames();
        panel(["You did it!", "How very smart!", "Beautiful!"][stars - 1], `<p class="won" aria-label="${plural(stars, "star")}">${"★".repeat(stars)}<s>${"★".repeat(3 - stars)}</s></p>`, `<button class="btn gold" id="next">Level ${g.count + 1}</button>${stars < 3 ? `<button class="btn light" id="retry">Try for more stars</button>` : ""}`);
        $("#next").onclick = () => again(g.count + 1); if ($("#retry")) $("#retry").onclick = () => again(g.count);
      } else if (!g.left) {
        const to = list(g.goal.filter((x) => x[1]).map(([k, n]) => k === "snow" ? `${n} × ${SNOW[2].toLowerCase()}` : `${n} × ${driver(k)}`));
        panel("So close!", `<p>Still to go: ${esc(to)}.</p>`, `${g.extra ? "" : `<button class="btn gold" id="more5">Five more moves</button>`}<button class="btn ${g.extra ? "gold" : "light"}" id="retry">Start this level again</button>`);
        if (!g.extra) $("#more5").onclick = () => { g.extra = true; g.left = 5; saveGames(); $("#end").innerHTML = ""; $("#end").style.marginTop = ""; top(); start(); scrollTo(0, 0); };
        $("#retry").onclick = () => again(g.count);
      }
      return;
    }
    if (g.left) return;
    g.totals[g.now] = g.points;
    if (g.now + 1 < g.players.length) {
      const next = g.players[g.now + 1]; saveGames(); hold(true);
      return void setTimeout(() => { if (here()) passTo(next, `${g.players[g.now]} has ${g.points} points. Now the same car park for ${next}.`, () => { g.now++; PARKING.reset(g); saveGames(); hold(false); deal(); top(); start(); }); }, 900);
    }
    const best = Math.max(...g.totals);
    finish(g, g.players.map((name, i) => ({ name, won: many && g.totals[i] === best, detail: `${g.totals[i]} points` })), g.totals[0]);
    tip(""); ending(g, "All parked!");
  }

  let from = null;
  const cellAt = (e) => { const b = grid.getBoundingClientRect(), c = Math.floor((e.clientX - b.left) / b.width * W), r = Math.floor((e.clientY - b.top) / b.height * H); return c < 0 || r < 0 || c >= W || r >= H ? null : r * W + c; };
  grid.onpointerdown = (e) => { const i = cellAt(e); from = i == null || busy ? null : { i, x: e.clientX, y: e.clientY }; try { grid.setPointerCapture(e.pointerId); } catch {} };
  grid.onpointermove = (e) => {
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y, far = grid.clientWidth / W * .38; if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return;
    const { i } = from, side = Math.abs(dx) > Math.abs(dy); from = null;
    const j = side ? col(i) + Math.sign(dx) : row(i) + Math.sign(dy); if (j < 0 || j >= (side ? W : H)) return;
    go2(i, side ? i + Math.sign(dx) : i + W * Math.sign(dy));
  };
  grid.onpointercancel = () => { from = null; };
  grid.onpointerup = () => {
    if (!from) return; const { i } = from; from = null;
    if (busy || g.done || !g.left) return;
    if (bonus(g.board[i])) return go2(i);
    if (chosen != null && PARKING.near(chosen, i)) return go2(chosen, i);
    pick(chosen === i ? null : i); quiet = 0;
  };
  // Someone who looks for a while gets a little nudge.
  const nudge = setInterval(() => {
    if (!here()) return clearInterval(nudge);
    if (busy || g.done || !g.left || document.hidden || ++quiet % 12) return;
    const all = PARKING.moves(g.board), m = all[Math.floor(Math.random() * all.length)]; for (const i of m ?? []) { const c = els[i].classList; c.add("nudged"); setTimeout(() => c.remove("nudged"), 1500); }
  }, 1000);
  deal(); top(); start(); syncCast().catch(() => {});
  return { draw() { settle(); } };
}
