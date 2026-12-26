const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $("#app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NAMES = { crossword: "Crossword", sudoku: "Sudoku", wordle: "Wordle", memory: "Memory", ...Object.fromEntries(Object.entries(FAMILY).map(([k, f]) => [k, f.title])) };
const PUZZLES = ["crossword", "sudoku", "wordle", "memory"];
const ART = ["🎄", "⛄", "🎁", "🦌", "🔔", "⭐", "🧦", "🍪", "🌻", "🐝", "🦊", "🐧", "🍓", "🎈", "⛵", "🫖", "🚲", "🌈"];
const tidy = (n) => String(n ?? "").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, "").trim().slice(0, 16);

/* ---------- what this phone remembers (nothing leaves the phone) ---------- */
const store = {
  get(k, or) { try { return JSON.parse(localStorage.getItem("fg." + k)) ?? or; } catch { return or; } },
  set(k, v) { try { localStorage.setItem("fg." + k, JSON.stringify(v)); return true; } catch { return false; } },
};
let me = store.get("me", ""), people = store.get("people", []);
let games = store.get("games", []), scores = store.get("scores", []);
const saveGames = () => store.set("games", games = games.slice(0, 12));
function addPerson(n) { if (n && !people.includes(n)) { people = [...people, n].slice(-12); store.set("people", people); } }
function addScore(x) { scores = [{ at: Date.now(), ...x }, ...scores].slice(0, 400); store.set("scores", scores); }

let dbOpen;
const db = () => dbOpen ??= new Promise((ok, no) => {
  const r = indexedDB.open("familygames", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("photos", { keyPath: "id", autoIncrement: true });
  r.onsuccess = () => ok(r.result); r.onerror = () => { dbOpen = null; no(r.error); };
});
async function photoDb(mode, fn) {
  const d = await db();
  return new Promise((ok, no) => { const t = d.transaction("photos", mode), r = fn(t.objectStore("photos")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(new Error("There is no room for more photos on this phone.")); });
}
const allPhotos = () => photoDb("readonly", (s) => s.getAll()).catch(() => []);

/* ---------- Claude, for new puzzles and a nudge (only if config.js has an address) ---------- */
const AI = window.AI_URL || "";
let mine = store.get("mine", []);
function keep(p) {
  if (!/^[0-9a-f-]{36}$/.test(p?.id) || !Array.isArray(p.entries)) throw new Error("That puzzle didn't work out. Please try again.");
  const x = { id: "ai-" + p.id, title: String(p.title).slice(0, 60), entries: p.entries.filter((e) => /^[A-Z]{3,11}$/.test(e?.word)).map((e) => ({ word: e.word, clue: String(e.clue), hint: String(e.hint) })) };
  mine = [x, ...mine.filter((m) => m.id !== x.id)].slice(0, 30); store.set("mine", mine);
  return x.id;
}
async function claude(action, body = {}) {
  let res;
  try { res = await fetch(AI, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, code: store.get("code", ""), ...body }) }); }
  catch { throw new Error("I can't reach the puzzle writer. Try a ready-made theme."); }
  const d = await res.json().catch(() => ({}));
  if (d.code === true) store.set("code", "");
  if (!res.ok) throw new Error(d.error || "The puzzle writer isn't answering. Try a ready-made theme.");
  return d;
}
// The family code is asked once per phone; it keeps strangers from using the AI.
function withCode(work) {
  if (store.get("code", "")) return work();
  ask(`<h2>Family code</h2><p>Type it once, so only the family can ask Claude.</p><input type="text" id="famcode" aria-label="Family code" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false"><button class="btn" value="yes">OK</button><button class="btn light" value="no">Cancel</button>`, async (d) => {
    const c = $("#famcode", d).value.trim(); if (!c) return;
    store.set("code", c);
    try { await claude("check"); } catch (e) { store.set("code", ""); return toast(e.message); }
    work();
  });
}

/* ---------- chance that can be repeated: the same number gives the same game ---------- */
function dice(a) {
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- small helpers ---------- */
let toastTimer;
function toast(t) { const el = $("#toast"); el.textContent = t; el.className = "on"; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.className = "", 3200); }
function ask(html, done) {
  const d = $("#dialog");
  d.innerHTML = `<form method="dialog">${html}</form>`;
  d.onclose = () => { const v = d.returnValue; d.returnValue = ""; if (v === "yes") done?.(d); };
  d.showModal();
}
const sure = (title, yes, done) => ask(`<h2>${esc(title)}</h2><button class="btn" value="yes">${esc(yes)}</button><button class="btn light" value="no">Cancel</button>`, done);
const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const clock = (s) => s < 60 ? plural(s, "second") : plural(Math.round(s / 60), "minute");

/* ---------- screens ---------- */
const screens = {};
let leave = () => {};
function go(to, arg = {}, replace = false) {
  history[replace ? "replaceState" : "pushState"]({ to, arg }, "", location.pathname + location.search);
  show(to, arg);
}
function show(to, arg = {}) {
  leave(); leave = () => {};
  $("#toast").className = "";
  if ($("#dialog").open) { $("#dialog").onclose = null; $("#dialog").close(); }
  if (!me && to !== "hello") { arg = { to, arg }; to = "hello"; }
  document.body.className = ["hello", "home", "challenge", "pass"].includes(to) ? "home" : "";
  scrollTo(0, 0);
  screens[to](arg);
}
const home = () => go("home", {}, true);
const bar = (title, chip = "") => `<header class="bar"><button class="back" aria-label="Back" data-back>‹</button><h2>${esc(title)}</h2><span class="chip" id="chip">${chip}</span></header>`;
const scene = () => `<div class="scene">${window.SCENE}</div>`;
app.addEventListener("click", (e) => { if (e.target.closest("[data-back]")) home(); });

screens.hello = (next) => {
  app.innerHTML = `${scene()}<form class="pad on-field"><h1>Family Games</h1><p>Puzzles and games for the whole family. What is your name?</p>
    <input type="text" id="name" aria-label="Your name" placeholder="Your name" maxlength="16" autocomplete="given-name"><button class="btn gold">Let's play</button></form>`;
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const n = tidy($("#name").value);
    if (!n) return toast("Type your name first.");
    me = n; store.set("me", me); addPerson(me);
    navigator.storage?.persist?.().catch(() => {});
    show(next.to ?? "home", next.arg);
  };
};

const LEVELS = [["Easy", "Plenty of numbers to start with"], ["Medium", "A bit more to work out"], ["Hard", "Needs patience, but never guessing"]];
const icons = {
  quiz: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#f7d9c4"/><path d="M14 18h42a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H34L22 66V54h-8a8 8 0 0 1-8-8V26a8 8 0 0 1 8-8z" transform="translate(4 -4)" fill="#c2452d"/><path d="M50 40h20a7 7 0 0 1 7 7v14a7 7 0 0 1-7 7h-2v9l-9-9h-9a7 7 0 0 1-7-7V47a7 7 0 0 1 7-7z" fill="#1f2430"/><text x="35" y="44" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="30" fill="#fff">?</text><path d="M52 54l6 6 10-11" fill="none" stroke="#ffd34d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  know: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#e3dcf0"/><path d="M8 76q0-24 19-24t19 24z" fill="#2f6d8f"/><circle cx="27" cy="40" r="12" fill="#e2a57c"/><path d="M38 76q0-24 19-24t19 24z" fill="#1c5b3f"/><circle cx="57" cy="40" r="12" fill="#f1c7a3"/><path d="M42 25l-9-8.500a5.500 5.500 0 0 1 9-6.500 5.500 5.500 0 0 1 9 6.500z" fill="#d0433c"/></svg>`,
  sudoku: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#dcebdf"/><rect x="9" y="9" width="66" height="66" rx="6" fill="#1f2430"/>${["5 9", " 2 ", "7 4"].flatMap((r, i) => [...r].map((n, j) => `<rect x="${11.500 + j * 21}" y="${11.500 + i * 21}" width="19" height="19" rx="3" fill="${i === 1 && j === 1 ? "#f5b82e" : "#fff"}"/><text x="${21 + j * 21}" y="${26.500 + i * 21}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="16" fill="#1f2430">${n}</text>`)).join("")}</svg>`,
  crossword: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#1f2430"/>${[[0, 1, "F"], [1, 0, "J"], [1, 1, "O"], [1, 2, "Y"], [2, 1, "X"]].map(([r, c, l]) => `<rect x="${9 + c * 23}" y="${9 + r * 23}" width="21" height="21" rx="4" fill="#fff"/><text x="${19.5 + c * 23}" y="${25 + r * 23}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="16" fill="#1f2430">${l}</text>`).join("")}</svg>`,
  wordle: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#efe6d0"/>${["xygxx", "gxyxg", "ggggg"].map((r, i) => [...r].map((m, j) => `<rect x="${7 + j * 14.4}" y="${20 + i * 15}" width="12.500" height="12.500" rx="3" fill="${{ x: "#a9a596", y: "#d99a1b", g: "#2e7d4f" }[m]}"/>`).join("")).join("")}</svg>`,
  memory: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#cfe3ee"/><g transform="rotate(-9 30 42)"><rect x="11" y="18" width="36" height="48" rx="7" fill="#d0433c"/><path d="M29 32l3 7 7 .6-5.400 4.800 1.700 7-6.300-3.800-6.300 3.800 1.700-7-5.400-4.800 7-.6z" fill="#ffd34d"/></g><g transform="rotate(8 56 44)"><rect x="38" y="20" width="36" height="48" rx="7" fill="#fff"/><circle cx="56" cy="38" r="7" fill="#e2a57c"/><path d="M43 61q0-14 13-14t13 14z" fill="#2f6d8f"/></g></svg>`,
};

screens.home = () => {
  const draw = () => {
    app.innerHTML = `${scene()}<div class="pad on-field"><h1>${window.HELLO}, ${esc(me)}!</h1>
      ${games.length ? `<div class="games">${games.slice(0, 4).map((g) => `<div class="open"><div><b>${esc(titleOf(g))}</b><small>${esc(g.players.length > 1 ? list(g.players) : g.chal ? `Challenge from ${g.chal.name}` : "On your own")}</small></div><button class="btn gold" data-game="${g.id}">Carry on</button><button class="x" data-remove="${g.id}" aria-label="Remove this game">×</button></div>`).join("")}</div>` : ""}
      ${[["Puzzles", PUZZLES], ["Family games", Object.keys(FAMILY)]].map(([t, ks]) => `<h2>${t}</h2><div class="tiles">${ks.map((k) => `<button class="tile" data-kind="${k}">${icons[k]}<span class="big">${NAMES[k]}</span></button>`).join("")}</div>`).join("")}
      <div class="foot"><button data-to="photos">My photos</button><button data-to="scores">Scores</button><button data-more>More</button></div></div>`;
  };
  draw();
  $("#app").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.kind) go("setup", { kind: d.kind });
    else if (d.to) go(d.to);
    else if (d.game) go("game", { id: d.game });
    else if (d.remove) sure("Stop this game?", "Remove it", () => { games = games.filter((g) => g.id !== d.remove); saveGames(); draw(); });
    else if ("more" in d) more();
  };
  leave = () => { $("#app").onclick = null; };
};
const packOf = (id) => PACKS.find((p) => p.id === id) ?? mine.find((p) => p.id === id);
const titleOf = (g) => g.kind === "crossword" ? g.pack === "surprise" ? "Surprise mix" : packOf(g.pack)?.title ?? g.title ?? "Family puzzle" : g.kind === "sudoku" ? `${LEVELS[g.level][0]} sudoku` : NAMES[g.kind];

function more() {
  ask(`<h2>More</h2><label>Your name<input type="text" id="newname" maxlength="16" value="${esc(me)}"></label>
    <label>Got a challenge link? Paste it here<input type="text" id="pasted" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
    <button class="btn" value="yes">Done</button><p class="note">Your name, photos and scores stay on this phone. The puzzles were written by Claude, an AI.${AI ? " If you ask for a new puzzle, only your topic is sent." : ""}</p>`, (d) => {
    const n = tidy($("#newname", d).value), c = readLink($("#pasted", d).value);
    if (n && n !== me) { me = n; store.set("me", me); addPerson(me); }
    if (c) go("challenge", c); else { if ($("#pasted", d).value.trim()) toast("I can't read that link."); show("home"); }
  });
}

screens.setup = ({ kind }) => {
  const fam = FAMILY[kind]; let count = fam?.count;
  let mode = fam ? "turns" : "solo", pairs = 8, level = store.get("level", 0), chosen = [me];
  const what = {
    crossword: ["Fill it in at your own pace, with hints", "Take turns, one word at a time. Each right word scores a point"],
    sudoku: ["Fill it in at your own pace, with hints", "Take turns, one number at a time. Each right number scores a point"],
    wordle: ["Six guesses to find the word", "Everyone gets the same word, one after the other"],
    memory: ["Find all the pairs in as few turns as you can", "Take turns. A pair means you go again"],
  }[kind] ?? [];
  const first = SEASONAL[window.SEASON], packs = [...PACKS].sort((a, b) => first.includes(b.id) - first.includes(a.id));
  const done = store.get("played", []);
  app.innerHTML = `${bar(NAMES[kind])}<div class="pad">${fam ? `<p>${fam.what}</p>` : ""}<h2>Who is playing?</h2>${fam ? "" : `<div class="pick" id="mode"><button data-v="solo"><span>Just me</span><small>${what[0]}</small></button><button data-v="turns"><span>Together on this phone</span><small>${what[1]}</small></button></div>`}
    <div id="who" hidden><div class="pick two" id="people"></div><div class="row" style="margin-top:10px"><input type="text" id="extra" placeholder="Add a name" aria-label="Add a name" maxlength="16"><button class="btn light" id="plus" style="flex:none;width:auto">Add</button></div></div>
    ${kind === "memory" ? `<h2>How many pairs?</h2><div class="pick four" id="pairs">${[6, 8, 10, 12].map((n) => `<button data-v="${n}">${n}</button>`).join("")}</div><button class="btn light" id="add">Use my own photos</button>` : ""}
    ${fam ? `<h2>${fam.ask}</h2><div class="pick four" id="count">${fam.counts.map((n) => `<button data-v="${n}">${n}</button>`).join("")}</div>` : ""}
    ${kind === "sudoku" ? `<h2>How hard?</h2><div class="pick" id="level">${LEVELS.map(([n, t], i) => `<button data-v="${i}"><span>${n}</span><small>${t}</small></button>`).join("")}</div>` : ""}
    ${kind === "crossword" ? `${AI ? `<h2>What should it be about?</h2><input type="text" id="topic" maxlength="80" placeholder="Any topic you like" aria-label="Topic" enterkeyhint="go"><button class="btn gold" id="write">Write my puzzle</button><p class="note">Claude, an AI, writes a brand new puzzle for you. That takes about half a minute.</p><h2>Or pick a theme</h2>` : `<h2>Pick a theme</h2>`}<button class="btn ${AI ? "light" : "gold"}" data-pack="surprise">Surprise me</button><div class="pick two" id="packs">${[...(AI ? mine : []), ...packs].map((p) => `<button data-pack="${p.id}">${esc(p.title)}${done.includes(p.id) ? "<small>Played</small>" : ""}</button>`).join("")}</div>` : `<button class="btn gold" id="start">Start</button>`}
    <p class="note">${fam ? "What you answer stays on this phone and is gone when the game is finished." : "Is someone far away? Finish a game and send them the same one as a challenge."}</p></div>`;
  const press = (id, v) => $$(`#${id} button`).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(v)));
  const drawPeople = () => {
    $("#who").hidden = mode === "solo";
    $("#people").innerHTML = people.map((p) => `<button data-p="${esc(p)}" aria-pressed="${chosen.includes(p)}">${esc(p)}</button>`).join("");
  };
  press("mode", mode); press("pairs", pairs); press("level", level); press("count", count); drawPeople();
  if (fam) $("#count").onclick = (e) => { const b = e.target.closest("button"); if (b) press("count", count = +b.dataset.v); };
  else $("#mode").onclick = (e) => { const b = e.target.closest("button"); if (b) { press("mode", mode = b.dataset.v); drawPeople(); } };
  $("#people").onclick = (e) => { const p = e.target.closest("button")?.dataset.p; if (!p) return; chosen = chosen.includes(p) ? chosen.filter((x) => x !== p) : [...chosen, p]; drawPeople(); };
  const plus = () => { const n = tidy($("#extra").value); if (!n) return; addPerson(n); if (!chosen.includes(n)) chosen.push(n); $("#extra").value = ""; drawPeople(); };
  $("#plus").onclick = plus;
  $("#extra").onkeydown = (e) => { if (e.key === "Enter") plus(); };
  const start = (pack) => {
    if (mode === "turns") plus();
    const most = fam?.max ?? 4;
    if (mode === "turns" && (chosen.length < 2 || chosen.length > most)) return toast(chosen.length < 2 ? "Pick at least two players." : most === 2 ? "Pick just two players." : `${most === 4 ? "Four" : "Eight"} players at most, please.`);
    begin({ kind, pack, pairs, level, count, seed: newSeed(), players: mode === "solo" ? [me] : chosen });
  };
  if (kind === "memory") {
    $("#pairs").onclick = (e) => { const b = e.target.closest("button"); if (b) press("pairs", pairs = +b.dataset.v); };
    $("#add").onclick = () => go("photos");
  }
  if (kind === "sudoku") $("#level").onclick = (e) => { const b = e.target.closest("button"); if (b) { press("level", level = +b.dataset.v); store.set("level", level); } };
  if (kind === "crossword") $(".pad").addEventListener("click", (e) => { const p = e.target.closest("[data-pack]")?.dataset.pack; if (p) start(p); });
  if (AI && kind === "crossword") {
    const write = () => {
      const topic = $("#topic").value.trim(); if (!topic) return toast("Type a topic first.");
      if (mode === "turns" && chosen.length < 2) return toast("Pick at least two players.");
      $("#topic").blur();
      withCode(async () => {
        app.innerHTML = `${bar("Crossword")}<div class="busy"><i>${Array.from({ length: 9 }, (_, i) => `<b style="animation-delay:${i * .13}s"></b>`).join("")}</i><h2>Writing your puzzle</h2><p id="say">Thinking of words about ${esc(topic)}</p></div>`;
        const lines = ["Writing friendly clues", "Fitting the words together", "Nearly there"], t = setInterval(() => { if (lines.length) $("#say").textContent = lines.shift(); }, 8000);
        let gone = false; leave = () => { gone = true; clearInterval(t); };
        try {
          const id = keep(await claude("puzzle", { topic }));
          if (gone) return toast("Your new puzzle is ready, under Crossword.");
          begin({ kind, pack: id, seed: newSeed(), players: mode === "solo" ? [me] : chosen });
        } catch (e) { if (!gone) { show("setup", { kind }); $("#topic").value = topic; } toast(e.message); }
      });
    };
    $("#write").onclick = write;
    $("#topic").onkeydown = (e) => { if (e.key === "Enter") write(); };
  }
  if (kind !== "crossword") $("#start").onclick = () => start();
};

/* ---------- making and finishing a game ---------- */
function puzzleFor(g) {
  const rng = dice(g.seed);
  if (g.pack !== "surprise") return makePuzzle(packOf(g.pack).entries, rng);
  // A mix of every theme. Two clues for the same answer would be confusing, so each word is used once.
  const seen = new Set(), all = PACKS.flatMap((p) => p.entries).filter((e) => !seen.has(e.word) && seen.add(e.word));
  return makePuzzle(shuffle(all, rng).slice(0, 30), rng);
}
async function begin(o, replace = true) {
  const g = { id: Math.random().toString(36).slice(2), kind: o.kind, pack: o.pack, pairs: o.pairs, level: o.level, count: o.count, seed: o.seed, players: o.players, chal: o.chal ?? null, title: packOf(o.pack)?.title, now: 0, secs: 0 };
  if (FAMILY[g.kind]) FAMILY[g.kind].start(g);
  else if (g.kind === "wordle") {
    const used = store.get("words", []), word = () => ANSWERS[Math.floor(dice(g.seed)() * ANSWERS.length)];
    if (!g.chal) for (let i = 0; i < 300 && used.includes(word()); i++) g.seed = newSeed();
    g.answer = word().toUpperCase();
    store.set("words", [...used, word()].slice(-200));
    g.boards = g.players.map(() => []);
  } else if (g.kind === "crossword") {
    g.p = puzzleFor(g);
    g.fill = g.p.solution.replace(/[A-Z]/g, " "); g.shown = []; g.wrong = []; g.points = g.players.map(() => 0);
    store.set("played", [...new Set([...store.get("played", []), g.pack])]);
  } else if (g.kind === "sudoku") {
    g.p = SUDOKU.make(g.seed, g.level);
    g.fill = g.p.given; g.notes = {}; g.shown = []; g.wrong = []; g.points = g.players.map(() => 0);
  } else {
    const rng = dice(g.seed), idx = Array.from({ length: g.pairs }, (_, i) => i), layout = shuffle([...idx, ...idx], rng);
    // The positions are the same on every phone; the pictures are your own photos where there are enough.
    const photos = shuffle((await allPhotos()).map((p) => "p" + p.id), Math.random), art = shuffle(ART.map((_, i) => "a" + i), Math.random);
    const faces = [...photos, ...art].slice(0, g.pairs);
    g.cards = layout.map((i) => faces[i]); g.got = {}; g.up = []; g.turns = 0;
  }
  games = [g, ...games]; saveGames();
  go("game", { id: g.id }, replace);
}

// score: lower is better, so two phones can compare
function finish(g, results, score) {
  games = games.filter((x) => x.id !== g.id); saveGames();
  g.done = true; g.results = results; g.score = score;
  if (g.chal) {
    const r = results[0], c = g.chal, diff = c.score - score;
    r.won = diff > 0; g.verdict = diff > 0 ? `You beat ${c.name}!` : diff < 0 ? `${c.name} wins this one` : `A draw with ${c.name}!`;
    addScore({ kind: g.kind, name: r.name, won: diff > 0, vs: true, detail: `${r.detail}, against ${c.name} (${detailOf(g, c.score)})` });
    addScore({ kind: g.kind, name: c.name, won: diff < 0, vs: true, detail: `${detailOf(g, c.score)}, against ${r.name}` });
  } else for (const r of results) addScore({ kind: g.kind, name: r.name, won: r.won, vs: g.players.length > 1, detail: r.detail });
}
const detailOf = (g, s) => g.kind === "wordle" ? s > 6 ? "not solved" : `solved in ${s}` : g.kind === "memory" ? plural(s, "turn") : clock(s);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/* ---------- challenge links: the whole game fits in the link ---------- */
const K = { s: "sudoku", c: "crossword", w: "wordle", m: "memory" };
function makeLink(g, reply) {
  const o = { k: g.kind[0], s: g.seed, n: g.players[0], r: g.score, i: g.chal?.id ?? g.id };
  if (g.kind === "crossword") o.p = g.pack;
  if (g.kind === "memory") o.q = g.pairs;
  if (g.kind === "sudoku") o.l = g.level;
  if (reply) { o.to = g.chal.name; o.tr = g.chal.score; }
  const bytes = new TextEncoder().encode(JSON.stringify(o));
  return location.origin + location.pathname + "#play=" + btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function readLink(text) {
  try {
    const m = /#play=([\w-]{10,600})/.exec(text); if (!m) return null;
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
    const int = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
    const kind = K[o.k], name = tidy(o.n);
    if (!kind || !name || !int(o.s, 2 ** 31) || !int(o.r, 1e6)) return null;
    if (kind === "crossword" && o.p !== "surprise" && !packOf(o.p) && !(AI && /^ai-[0-9a-f-]{36}$/.test(o.p))) return null;
    if (kind === "memory" && ![6, 8, 10, 12].includes(o.q)) return null;
    if (kind === "sudoku" && !int(o.l, 2)) return null;
    if (o.to != null && !int(o.tr, 1e6)) return null;
    return { kind, seed: o.s, pack: o.p, pairs: o.q, level: o.l, name, score: o.r, id: String(o.i).slice(0, 20), to: o.to != null ? tidy(o.to) : null, toScore: o.tr };
  } catch { return null; }
}
async function sendLink(text, url) {
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast("Copied. Paste it in a message."); }
  catch { ask(`<h2>Copy this link</h2><input type="text" readonly value="${esc(url)}" onfocus="this.select()"><button class="btn" value="no">Done</button>`); }
}
screens.challenge = (c) => {
  const g = { kind: c.kind, pack: c.pack, level: c.level };
  let head, text, button = "";
  if (c.to) {
    const diff = c.toScore - c.score, seen = store.get("replies", []), key = c.id + c.name;
    head = diff > 0 ? `${c.name} beat you!` : diff < 0 ? `You beat ${c.name}!` : `A draw with ${c.name}!`;
    if (c.to !== me) head = diff > 0 ? `${c.name} beat ${c.to}` : diff < 0 ? `${c.to} beat ${c.name}` : `${c.name} and ${c.to} drew`;
    text = `${titleOf(g)}. ${c.name}: ${detailOf(g, c.score)}. ${c.to}: ${detailOf(g, c.toScore)}.`;
    if (!seen.includes(key)) {
      store.set("replies", [...seen, key].slice(-200));
      addScore({ kind: c.kind, name: c.name, won: diff > 0, vs: true, detail: `${cap(detailOf(g, c.score))}, against ${c.to}` });
      addScore({ kind: c.kind, name: c.to, won: diff < 0, vs: true, detail: `${cap(detailOf(g, c.toScore))}, against ${c.name}` });
    }
  } else {
    head = `${c.name} challenges you!`;
    text = `${c.kind === "crossword" ? `Crossword: ${titleOf(g)}` : titleOf(g)}. ${c.kind === "wordle" ? c.score > 6 ? `${c.name} could not find the word. Can you?` : `${c.name} found the word in ${plural(c.score, "guess").replace("guesss", "guesses")}.` : c.kind === "memory" ? `${c.name} found all ${c.pairs} pairs in ${plural(c.score, "turn")}.` : `${c.name} finished it in ${clock(c.score)}.`} You get exactly the same one.`;
    button = `<button class="btn gold" id="play">Play</button>`;
  }
  app.innerHTML = `${scene()}<div class="pad on-field"><h1>${esc(head)}</h1><p>${esc(text)}</p>${button}<button class="btn light" data-back>${button ? "Not now" : "Home"}</button></div>`;
  if (button) $("#play").onclick = () => {
    const play = () => begin({ kind: c.kind, pack: c.pack, pairs: c.pairs, level: c.level, seed: c.seed, players: [me], chal: { name: c.name, score: c.score, id: c.id } });
    if (c.kind !== "crossword" || c.pack === "surprise" || packOf(c.pack)) return play();
    withCode(async () => { try { keep(await claude("fetch", { id: c.pack.slice(3) })); play(); } catch (e) { toast(e.message); } });
  };
};

/* ---------- playing ---------- */
const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const keyboard = (enter) => `<div class="keys">${ROWS.map((r, i) => `<div>${i === 2 && enter ? `<button class="wide" data-key="Enter">Enter</button>` : ""}${[...r].map((k) => `<button data-key="${k}">${k}</button>`).join("")}${i === 2 ? `<button class="wide" data-key="Backspace" aria-label="Delete">⌫</button>` : ""}</div>`).join("")}</div>`;

screens.game = ({ id }) => {
  const g = games.find((x) => x.id === id);
  if (!g) return home();
  const ui = { wordle, crossword, sudoku, memory, quiz, know }[g.kind](g);
  ui.draw();
  const onKey = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !ui.key || $("#dialog").open) return;
    if (e.target.closest?.("button") && e.key === "Enter" && e.target.dataset.key === undefined && !e.target.dataset.i) return;
    const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    if (/^([A-Z0-9]|Enter|Backspace|Arrow\w+)$/.test(k)) { e.preventDefault(); ui.key(k); }
  };
  const tick = setInterval(() => { if (!document.hidden && !g.done) { g.secs++; if (g.secs % 10 === 0) saveGames(); } }, 1000);
  addEventListener("keydown", onKey);
  leave = () => { clearInterval(tick); removeEventListener("keydown", onKey); if (!g.done) saveGames(); };
};
function ending(g, title) {
  const many = g.players.length > 1, won = g.results.filter((r) => r.won).map((r) => r.name);
  const head = g.verdict ?? (many ? won.length ? won.length > 1 ? `${list(won)} share the win!` : `${won[0]} wins!` : "Nobody got it this time" : title);
  const lines = g.chal ? [`You: ${detailOf(g, g.score)}`, `${g.chal.name}: ${detailOf(g, g.chal.score)}`] : many ? g.results.map((r) => `${r.name}: ${r.detail}`) : [g.results[0].detail];
  const el = $("#end");
  el.style.marginTop = "auto";
  el.innerHTML = `<div class="end"><h1>${esc(head)}</h1><p>${(g.kind === "wordle" ? [`The word was ${g.answer}`, ...lines] : lines).map(esc).join("<br>")}</p>
    ${many ? "" : `<button class="btn gold" id="send">${g.chal ? `Send ${esc(g.chal.name)} the result` : "Challenge someone"}</button>`}<div class="row"><button class="btn light" id="again">Play again</button><button class="btn light" data-back>Home</button></div></div>`;
  $("#again").onclick = () => go("setup", { kind: g.kind }, true);
  if (!many) $("#send").onclick = () => sendLink(g.chal ? `I played your ${NAMES[g.kind]} challenge. See who won:` : `Can you beat me at ${NAMES[g.kind]}?`, makeLink(g, !!g.chal));
  el.scrollIntoView({ block: "end" });
}
// A full screen between two players, so nobody peeks.
function passTo(name, text, done) {
  const d = document.createElement("div");
  d.className = "pass"; d.innerHTML = `<h1>Pass the phone to ${esc(name)}</h1><p>${esc(text)}</p><button class="btn gold">I'm ${esc(name)}</button>`;
  app.append(d);
  $("button", d).onclick = () => { d.remove(); done(); };
}

let words;
const wordList = () => words ??= fetch("words.json").then((r) => r.json()).then((s) => new Set(s.match(/.{5}/g))).catch(() => { words = null; return null; });
function mark(guess, answer) {
  const out = Array(5).fill("n"), left = [];
  for (let i = 0; i < 5; i++) if (guess[i] === answer[i]) out[i] = "g"; else left.push(answer[i]);
  for (let i = 0; i < 5; i++) if (out[i] === "n") { const j = left.indexOf(guess[i]); if (j >= 0) { out[i] = "y"; left.splice(j, 1); } }
  return out;
}
function wordle(g) {
  let typed = "", locked = false;
  wordList();
  const many = g.players.length > 1;
  app.innerHTML = `${bar("Wordle")}<div class="play"><p class="status" id="st"></p><div class="board" id="b"></div>${keyboard(true)}<div id="end"></div></div>`;
  const draw = () => {
    const gs = g.boards[g.now], best = {};
    $("#chip").textContent = many ? g.players[g.now] : "";
    $("#st").textContent = g.done ? "" : many ? `${g.players[g.now]}, it's your go` : g.chal ? `${g.chal.name}: ${detailOf(g, g.chal.score)}` : "";
    $("#b").innerHTML = Array.from({ length: 6 }, (_, r) => {
      const w = gs[r], m = w && mark(w, g.answer);
      if (w) [...w].forEach((l, i) => { best[l] = Math.max(best[l] ?? 0, { n: 1, y: 2, g: 3 }[m[i]]); });
      return `<div>${Array.from({ length: 5 }, (_, c) => { const l = w ? w[c] : r === gs.length ? typed[c] ?? "" : ""; return `<i class="${w ? m[c] : l ? "typed" : ""}">${l}</i>`; }).join("")}</div>`;
    }).join("");
    $$(".keys button").forEach((b) => { if (b.dataset.key.length === 1) b.className = ["", "n", "y", "g"][best[b.dataset.key] ?? 0]; });
    if (g.done) { $(".keys").style.display = "none"; ending(g, gs.at(-1) === g.answer ? "Well done!" : "Not this time"); }
  };
  const key = async (k) => {
    if (g.done || locked) return;
    if (k === "Backspace") typed = typed.slice(0, -1);
    else if (/^[A-Z]$/.test(k)) { if (typed.length < 5) typed += k; }
    else if (k === "Enter") {
      if (typed.length < 5) return toast("Five letters, please.");
      locked = true;
      const known = await wordList();
      locked = false;
      if (known && !known.has(typed.toLowerCase())) return toast("That word isn't in my dictionary.");
      const gs = g.boards[g.now], solved = typed === g.answer;
      gs.push(typed); typed = "";
      if (solved || gs.length === 6) {
        const score = (b) => b.at(-1) === g.answer ? b.length : 7;
        if (g.now + 1 < g.players.length) {
          draw(); locked = true;
          const next = g.players[g.now + 1];
          setTimeout(() => { if (!$("#b")) return; passTo(next, `${solved ? "Solved" : "Not solved"}! Now the same word for ${next}.`, () => { locked = false; g.now++; saveGames(); draw(); }); }, 1400);
          return;
        }
        const s = g.boards.map(score), top = Math.min(...s);
        finish(g, g.players.map((name, i) => ({ name, won: s[i] < 7 && s[i] === top, detail: cap(detailOf(g, s[i])) })), s[0]);
      } else saveGames();
    } else return;
    draw();
  };
  $(".keys").onclick = (e) => { const b = e.target.closest("button"); if (b) key(b.dataset.key); };
  // Someone may have stopped just before handing over the phone.
  const b = g.boards[g.now];
  if (b.length === 6 || b.at(-1) === g.answer) { g.now++; saveGames(); }
  return { draw, key };
}

function crossword(g) {
  const { w: W, h: H, solution: sol } = g.p, many = g.players.length > 1;
  let dir = "a", draft = {}, easier = new Set(), open = false, told = "", seenAt = null, nudges = {}, asking = false;
  const ws = g.p.words.map((w) => ({ ...w, cells: Array.from({ length: w.len }, (_, i) => (w.r + (w.dir === "d" ? i : 0)) * W + w.c + (w.dir === "a" ? i : 0)) }));
  const nums = {}; ws.forEach((w) => nums[w.cells[0]] = w.n);
  const letter = (i) => draft[i] ?? g.fill[i], empty = (i) => letter(i) === " ", isDone = (w) => w.cells.every((c) => !empty(c));
  let at = (ws.find((w) => !isDone(w)) ?? ws[0]).cells[0];
  const cur = () => ws.find((w) => w.dir === dir && w.cells.includes(at)) ?? ws.find((w) => w.cells.includes(at));
  const fixed = (i) => g.shown.includes(i) || (many && g.fill[i] !== " ");
  app.innerHTML = `${bar(titleOf(g))}<div class="play"><div class="cross" id="c" style="--w:${W};--h:${H}">${[...sol].map((x, i) => x === "." ? "<span></span>" : `<button data-i="${i}"></button>`).join("")}</div>
    <div id="desk"><div class="clue"><button data-step="-1" aria-label="Previous clue">‹</button><p id="clue"></p><button data-step="1" aria-label="Next clue">›</button></div>
    <p class="nudge" id="nudge" hidden></p><div class="tools"><button data-tool="hint">Easier clue</button>${AI ? `<button data-tool="ask">Ask Claude</button>` : ""}${many ? `<button data-tool="pass">Skip my turn</button><button data-tool="done" class="go">That's my word</button>` : `<button data-tool="letter">Show a letter</button><button data-tool="check">Check</button>`}<button data-tool="list">All clues</button></div>${keyboard(false)}</div><div class="clues" id="list" hidden></div><div id="end"></div></div>`;
  const draw = () => {
    const w = cur(); dir = w.dir;
    $$("#c button").forEach((b) => {
      const i = +b.dataset.i, l = letter(i).trim();
      b.className = (g.done ? "" : i === at ? "here " : w.cells.includes(i) ? "word " : "") + (g.wrong.includes(i) ? "wrong " : "") + (g.shown.includes(i) ? "shown " : "") + (draft[i] ? "draft" : "");
      b.innerHTML = (nums[i] ? `<sup>${nums[i]}</sup>` : "") + l;
      b.setAttribute("aria-label", `${nums[i] ? nums[i] + " " : ""}${l || "empty"}`);
    });
    $("#chip").textContent = many ? `${g.players[g.now]}'s turn` : "";
    $("#clue").textContent = `${w.n} ${w.dir === "a" ? "across" : "down"}: ${easier.has(w) ? w.hint : w.clue} (${w.len})`;
    $("#nudge").hidden = !nudges[ws.indexOf(w)]; $("#nudge").textContent = nudges[ws.indexOf(w)] ?? "";
    $("#list").hidden = !open || !!g.done;
    if (open) $("#list").innerHTML = ["a", "d"].map((d) => `<h2>${d === "a" ? "Across" : "Down"}</h2>` + ws.map((x, i) => x.dir === d ? `<button data-w="${i}" class="${isDone(x) ? "full" : ""}"><b>${x.n}</b> ${esc(x.clue)} (${x.len})</button>` : "").join("")).join("");
    if (g.done) { $("#desk").style.display = "none"; ending(g, "Well done!"); }
    else if (at !== seenAt) { seenAt = at; $("#c .here").scrollIntoView({ block: "nearest" }); }
  };
  const settle = () => {
    if (g.fill !== sol) {
      if (!many && !g.fill.includes(" ") && told !== g.fill) { told = g.fill; toast("Nearly! A few letters aren't right. Tap Check."); }
      return;
    }
    // Every revealed letter counts as an extra minute, so challenges stay fair.
    const n = g.shown.length, score = Math.max(1, g.secs) + n * 60, top = Math.max(...g.points);
    finish(g, g.players.map((name, i) => many ? { name, won: g.points[i] === top, detail: plural(g.points[i], "word") }
      : { name, won: true, detail: `Finished in ${clock(Math.max(1, g.secs))}${n ? `, plus ${plural(n, "minute")} for shown letters` : ", without extra letters"}` }), score);
  };
  const put = (l) => {
    if (fixed(at)) return;
    if (many) { if (l === " ") delete draft[at]; else draft[at] = l; return; }
    g.fill = g.fill.slice(0, at) + l + g.fill.slice(at + 1);
    g.wrong = g.wrong.filter((x) => x !== at);
  };
  const jump = (w) => { if (many && w !== cur()) draft = {}; dir = w.dir; at = w.cells.find(empty) ?? w.cells[0]; };
  const step = (n) => {
    const from = ws.indexOf(cur());
    for (let k = 1; k <= ws.length; k++) { const w = ws[(from + n * k + ws.length * k) % ws.length]; if (!isDone(w) || k === ws.length) return jump(w); }
  };
  const nextTurn = () => { draft = {}; easier.clear(); g.now = (g.now + 1) % g.players.length; if (isDone(cur())) step(1); };
  const claim = () => {
    const w = cur();
    if (w.cells.every((c) => g.fill[c] !== " ")) return toast("That word is already there. Pick another.");
    if (w.cells.some(empty)) return toast("Fill in the whole word first.");
    const right = w.cells.every((c) => letter(c) === sol[c]), who = g.players[g.now];
    if (right) { const f = [...g.fill]; w.cells.forEach((c) => f[c] = sol[c]); g.fill = f.join(""); g.points[g.now]++; }
    draft = {};
    settle();
    if (g.done) return;
    nextTurn();
    toast(`${right ? `Right! A point for ${who}.` : "Not that one."} Now ${g.players[g.now]}.`);
  };
  const key = (k) => {
    if (g.done) return;
    const w = cur(), p = w.cells.indexOf(at);
    if (k === "Backspace") { if (!empty(at) && !fixed(at)) put(" "); else if (p > 0) { at = w.cells[p - 1]; put(" "); } }
    else if (/^[A-Z]$/.test(k)) {
      put(k);
      const rest = w.cells.slice(p + 1), next = rest.find(empty) ?? rest[0];
      if (next != null) at = next; else if (!many && isDone(w)) step(1);
      settle();
    } else if (k === "Enter") many ? claim() : step(1);
    else if (k.startsWith("Arrow")) {
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -W, ArrowDown: W }[k], to = at + d;
      if (Math.abs(d) === 1 && Math.floor(to / W) !== Math.floor(at / W)) return;
      if (sol[to] && sol[to] !== ".") { if (many && !w.cells.includes(to)) draft = {}; at = to; dir = Math.abs(d) === 1 ? "a" : "d"; }
    }
    saveIfOpen(g); draw();
  };
  $(".play").onclick = (e) => {
    const b = e.target.closest("button"); if (!b || g.done) return;
    const d = b.dataset;
    if (d.key) return key(d.key);
    if (d.i) {
      const i = +d.i, before = cur();
      if (i === at) { const o = dir === "a" ? "d" : "a"; if (ws.some((w) => w.dir === o && w.cells.includes(i))) dir = o; }
      at = i; if (many && cur() !== before) draft = {};
    } else if (d.step) step(+d.step);
    else if (d.w) { jump(ws[d.w]); scrollTo({ top: 0, behavior: "smooth" }); }
    else if (d.tool === "hint") { const w = cur(); easier.has(w) ? easier.delete(w) : easier.add(w); }
    else if (d.tool === "ask") {
      const w = cur(), n = ws.indexOf(w);
      if (!asking && !nudges[n]) withCode(async () => {
        asking = true; nudges[n] = "Claude is thinking of a nudge"; draw();
        try { nudges[n] = (await claude("explain", { word: w.cells.map((c) => sol[c]).join(""), clue: w.clue, hint: w.hint })).text; } catch (e) { delete nudges[n]; toast(e.message); }
        asking = false; if ($("#nudge")) draw();
      });
    }
    else if (d.tool === "letter") { if (!g.shown.includes(at)) { put(sol[at]); g.shown.push(at); settle(); } }
    else if (d.tool === "check") { g.wrong = [...g.fill].map((c, i) => c !== "." && c !== " " && c !== sol[i] ? i : -1).filter((i) => i >= 0); if (!g.wrong.length) toast("All good so far!"); }
    else if (d.tool === "pass") { nextTurn(); toast(`Now ${g.players[g.now]}.`); }
    else if (d.tool === "done") claim();
    else if (d.tool === "list") { open = !open; draw(); if (open) $("#list").scrollIntoView({ behavior: "smooth" }); }
    saveIfOpen(g); draw();
  };
  return { draw, key };
}
function sudoku(g) {
  const { given, solution: sol } = g.p, many = g.players.length > 1, { units, peers } = SUDOKU;
  let at = given.indexOf(" "), draft = "", notes = false, tip = null, told = "";
  const num = (i) => i === at && draft ? draft : g.fill[i], fixed = (i) => given[i] !== " " || g.shown.includes(i) || (many && g.fill[i] !== " ");
  if (g.fill[at] !== " ") at = Math.max(0, g.fill.indexOf(" "));
  app.innerHTML = `${bar(titleOf(g))}<div class="play"><div class="sudoku" id="c">${[...sol].map((_, i) => `<button data-i="${i}"></button>`).join("")}</div>
    <div id="desk"><p class="tip" id="tip" aria-live="polite"></p><div class="tools"><button data-tool="hint">Hint</button>${many ? `<button data-tool="pass">Skip my turn</button><button data-tool="done" class="go">That's my number</button>` : `<button data-tool="notes">Notes</button><button data-tool="check">Check</button><button data-tool="show">Show this one</button>`}</div>
    <div class="numbers">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-key="${n}">${n}</button>`).join("")}<button data-key="Backspace" aria-label="Rub out">⌫</button></div></div><div id="end"></div></div>`;
  const draw = () => {
    const same = num(at).trim();
    $$("#c button").forEach((b, i) => {
      const n = num(i).trim(), marks = g.notes[i] ?? [], clash = n && !g.done && peers[i].some((p) => num(p) === n);
      b.className = (g.done ? "" : i === at ? "here " : tip ? tip.unit != null && units[tip.unit].includes(i) ? "word " : "" : n && n === same ? "same " : peers[at].includes(i) ? "near " : "") + (given[i] === " " ? "own " : "") + (g.wrong.includes(i) ? "wrong " : clash ? "clash " : "") + (g.shown.includes(i) ? "shown" : "");
      b.innerHTML = n || (marks.length ? `<span>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<i>${marks.includes(k) ? k : ""}</i>`).join("")}</span>` : "");
      b.setAttribute("aria-label", `Row ${Math.floor(i / 9) + 1}, column ${i % 9 + 1}, ${n || (marks.length ? "notes " + marks.join(" ") : "empty")}`);
    });
    $("#chip").textContent = many ? `${g.players[g.now]}'s turn` : "";
    $("#tip").textContent = tip ? tip.text : many ? g.players.map((p, i) => `${p} ${g.points[i]}`).join(", ") : notes ? "Notes are on: type the numbers that could go here" : "";
    $("[data-tool=notes]")?.setAttribute("aria-pressed", notes);
    $$(".numbers [data-key]").forEach((b) => { if (b.dataset.key.length === 1) b.classList.toggle("used", g.fill.split(b.dataset.key).length > 9); });
    if (g.done) { $("#desk").style.display = "none"; ending(g, "Well done!"); }
  };
  const set = (i, n) => {
    g.fill = g.fill.slice(0, i) + n + g.fill.slice(i + 1); g.wrong = g.wrong.filter((x) => x !== i);
    if (n === " ") return;
    delete g.notes[i];
    for (const p of peers[i]) if (g.notes[p]) g.notes[p] = g.notes[p].filter((x) => x !== +n);
  };
  const settle = () => {
    if (g.fill !== sol) {
      if (!many && !g.fill.includes(" ") && told !== g.fill) { told = g.fill; toast("Nearly! A few numbers aren't right. Tap Check."); }
      return;
    }
    // Every number that was shown counts as an extra minute, so challenges stay fair.
    const n = g.shown.length, secs = Math.max(1, g.secs), top = Math.max(...g.points);
    finish(g, g.players.map((name, i) => many ? { name, won: g.points[i] === top, detail: plural(g.points[i], "number") }
      : { name, won: true, detail: `${LEVELS[g.level][0]}, finished in ${clock(secs)}${n ? `, plus ${plural(n, "minute")} for shown numbers` : ""}` }), secs + n * 60);
  };
  const nextTurn = (text) => { draft = ""; tip = null; g.now = (g.now + 1) % g.players.length; toast(`${text} Now ${g.players[g.now]}.`.trim()); };
  const claim = () => {
    if (!draft) return toast("Pick an empty square and a number first.");
    const right = draft === sol[at], who = g.players[g.now];
    if (right) { set(at, draft); g.points[g.now]++; }
    draft = ""; settle();
    if (!g.done) nextTurn(right ? `Right! A point for ${who}.` : "Not that one.");
  };
  // First tap: which number, and where to look. Second tap (alone on this phone): the exact square.
  const hint = () => {
    if (tip?.i != null) { if (!many) { at = tip.i; tip = { text: `It goes here. ${tip.how === "spot" ? `Every other square in the ${tip.name} is taken or blocked by another ${tip.n}.` : "All the other numbers are ruled out for this square."}` }; } return; }
    if ([...g.fill].some((n, i) => n !== " " && n !== sol[i])) { tip = { text: "One of your numbers isn't right. Tap Check to see which." }; return; }
    const s = SUDOKU.next([...g.fill].map((n) => +n || 0), 2); if (!s) return;
    const name = s.unit < 9 ? "box" : s.unit < 18 ? "row" : "column";
    draft = "";
    tip = { ...s, name, text: s.how === "spot" ? `Look at the coloured ${name}. There is only one place left for the ${s.n}.` : s.how === "number" ? `One empty square in the coloured ${name} can only be one number.` : `This is a tricky one. Somewhere in the coloured ${name}, you can work out a ${s.n}.` };
    if (units[s.unit].includes(at) || many) at = units[s.unit].find((i) => i !== s.i && g.fill[i] !== " ") ?? at;
  };
  const key = (k) => {
    if (g.done) return;
    if (k.startsWith("Arrow")) {
      const r = Math.floor(at / 9), c = at % 9; draft = "";
      at = { ArrowLeft: r * 9 + Math.max(0, c - 1), ArrowRight: r * 9 + Math.min(8, c + 1), ArrowUp: Math.max(0, r - 1) * 9 + c, ArrowDown: Math.min(8, r + 1) * 9 + c }[k];
    } else if (k === "Enter") { if (many) claim(); }
    else if (fixed(at)) { if (/^[1-9]$/.test(k)) toast("Pick an empty square first."); }
    else if (k === "Backspace" || k === "0") { if (many) draft = ""; else if (g.fill[at] !== " ") set(at, " "); else delete g.notes[at]; }
    else if (/^[1-9]$/.test(k)) {
      if (many) draft = k;
      else if (notes && g.fill[at] === " ") { const m = g.notes[at] ?? []; g.notes[at] = m.includes(+k) ? m.filter((x) => x !== +k) : [...m, +k].sort(); }
      else { set(at, g.fill[at] === k ? " " : k); tip = null; settle(); }
    } else return;
    saveIfOpen(g); draw();
  };
  $(".play").onclick = (e) => {
    const b = e.target.closest("button"); if (!b || g.done) return;
    const d = b.dataset;
    if (d.key) return key(d.key);
    if (d.i) { if (+d.i !== at) draft = ""; at = +d.i; if (tip?.i == null) tip = null; }
    else if (d.tool === "hint") hint();
    else if (d.tool === "notes") { notes = !notes; tip = null; }
    else if (d.tool === "check") { tip = null; g.wrong = [...g.fill].map((n, i) => n !== " " && n !== sol[i] ? i : -1).filter((i) => i >= 0); toast(g.wrong.length ? `${plural(g.wrong.length, "number")} to look at again.` : "All good so far!"); }
    else if (d.tool === "show") { if (fixed(at)) toast("Pick an empty square first."); else { set(at, sol[at]); g.shown.push(at); tip = null; settle(); } }
    else if (d.tool === "pass") nextTurn("");
    else if (d.tool === "done") claim();
    saveIfOpen(g); draw();
  };
  return { draw, key };
}
const saveIfOpen = (g) => { if (!g.done) saveGames(); };

function memory(g) {
  const many = g.players.length > 1, urls = [];
  let wait = false, timer;
  if (g.up.length === 2) g.up = [];
  app.innerHTML = `${bar("Memory")}<div class="play"><div class="who" id="w"></div><p class="status" id="st"></p><div class="cards" id="c">${g.cards.map((_, i) => `<button class="card" data-i="${i}"></button>`).join("")}</div><div id="end"></div></div>`;
  const back = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.900 6.600 7.100.7-5.300 4.800 1.500 7L12 17.500 5.800 21.100l1.500-7L2 9.300l7.100-.7z"/></svg>`;
  const pics = allPhotos().then((a) => new Map(a.map((p) => ["p" + p.id, p.data])));
  const score = (i) => Object.values(g.got).filter((x) => x === i).length / 2;
  const draw = () => {
    $$(".card").forEach((b, i) => {
      const f = g.got[i] != null || g.up.includes(i) ? g.cards[i] : "", cls = "card" + (g.got[i] != null ? " got" : f ? " up" : "");
      if (b.className !== cls) b.className = cls;
      if (b.dataset.f === f) return;
      b.dataset.f = f;
      b.innerHTML = !f ? back : f[0] === "p" ? `<img alt="Photo">` : ART[+f.slice(1)];
      if (f[0] === "p") pics.then((m) => { const im = $("img", b); if (im) m.has(f) ? im.src = m.get(f) : b.textContent = "?"; });
      b.setAttribute("aria-label", `Card ${i + 1}${f ? ", open" : ""}`);
    });
    $("#w").innerHTML = many ? g.players.map((p, i) => `<span class="${g.now === i && !g.done ? "turn" : ""}">${esc(p)} ${score(i)}</span>`).join("") : "";
    $("#st").textContent = g.done ? "" : many ? `${g.players[g.now]}, pick two cards` : `Turns: ${g.turns}${g.chal ? `. ${g.chal.name} needed ${g.chal.score}` : ""}`;
    if (g.done) ending(g, "Well done!");
  };
  const close = () => { clearTimeout(timer); if (!wait) return; wait = false; g.up = []; if (many) g.now = (g.now + 1) % g.players.length; saveIfOpen(g); draw(); };
  $("#c").onclick = (e) => {
    const b = e.target.closest(".card"); if (!b || g.done) return;
    if (wait) return close();
    const i = +b.dataset.i;
    if (g.got[i] != null || g.up.includes(i)) return;
    g.up.push(i);
    if (g.up.length === 2) {
      g.turns++;
      const [x, y] = g.up;
      if (g.cards[x] === g.cards[y]) {
        g.got[x] = g.got[y] = g.now; g.up = [];
        if (Object.keys(g.got).length === g.cards.length) {
          const s = g.players.map((_, k) => score(k)), top = Math.max(...s);
          finish(g, g.players.map((name, k) => many ? { name, won: s[k] === top, detail: plural(s[k], "pair") } : { name, won: true, detail: `${g.pairs} pairs in ${plural(g.turns, "turn")}` }), g.turns);
        }
      } else { wait = true; timer = setTimeout(close, 2200); }
    }
    saveIfOpen(g); draw();
  };
  return { draw };
}

/* ---------- photos and scores ---------- */
function shrink(file) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("I can't open that photo.")); };
    img.onload = () => {
      const s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement("canvas");
      c.width = c.height = 480;
      c.getContext("2d").drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 480, 480);
      URL.revokeObjectURL(url);
      ok(c.toDataURL("image/jpeg", .82));
    };
    img.src = url;
  });
}
screens.photos = async () => {
  app.innerHTML = `${bar("My photos")}<div class="pad"><p>These photos become the cards in Memory. They stay on this phone and are not sent anywhere.</p><button class="btn gold" id="add">Add photos</button><input type="file" id="file" accept="image/*" multiple hidden><div class="album" id="album"></div></div>`;
  const load = async () => {
    const photos = (await allPhotos()).reverse();
    if (!$("#album")) return;
    $("#album").innerHTML = photos.map((p) => `<div><img src="${esc(p.data)}" alt="Your photo"><button class="x" data-id="${p.id}" aria-label="Remove this photo">×</button></div>`).join("") || `<p class="note" style="grid-column:1/-1">No photos yet. Until you add some, Memory uses little pictures.</p>`;
  };
  $("#add").onclick = () => $("#file").click();
  $("#file").onchange = async (e) => {
    const files = [...e.target.files].slice(0, 40), b = $("#add");
    let n = 0, problem = "";
    b.disabled = true;
    for (const f of files) {
      b.textContent = `Adding ${n + 1} of ${files.length}`;
      try { const data = await shrink(f); await photoDb("readwrite", (s) => s.add({ data })); n++; } catch (err) { problem = err.message; }
    }
    b.disabled = false; b.textContent = "Add photos"; e.target.value = "";
    if (files.length) toast(problem || `${plural(n, "photo")} added.`);
    load();
  };
  $("#album").onclick = (e) => { const b = e.target.closest("[data-id]"); if (b) sure("Remove this photo?", "Remove it", () => photoDb("readwrite", (s) => s.delete(+b.dataset.id)).then(load)); };
  load();
};

screens.scores = () => {
  const names = [...new Set([...people, ...scores.map((s) => s.name)])];
  const wins = (n) => scores.filter((s) => s.name === n && s.vs && s.won).length;
  const cell = (n, k) => { const t = scores.filter((s) => s.name === n && s.kind === k); return t.length ? `${t.filter((s) => s.won).length} of ${t.length}` : "0"; };
  app.innerHTML = `${bar("Scores")}<div class="pad"><h2>Wins against each other</h2><table><tbody>${names.sort((a, b) => wins(b) - wins(a)).map((n) => `<tr><td>${esc(n)}</td><td class="big" style="font-size:26px;text-align:right">${wins(n)}</td></tr>`).join("")}</tbody></table>
    <h2>Puzzles won</h2><table><thead><tr><th></th><th>Cross&shy;word</th><th>Sudoku</th><th>Wordle</th><th>Memory</th></tr></thead><tbody>${names.map((n) => `<tr><td>${esc(n)}</td>${PUZZLES.map((k) => `<td>${cell(n, k)}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <h2>Latest games</h2><div class="recent">${scores.slice(0, 12).map((s) => `<p><b>${esc(s.name)}</b>, ${NAMES[s.kind]}: ${esc(s.detail)}${s.vs && s.won ? ". Won!" : ""}</p>`).join("") || `<p>No games finished yet.</p>`}</div><p class="note">These are the scores on this phone.</p></div>`;
};

/* ---------- start ---------- */
addEventListener("popstate", (e) => { if (e.state) show(e.state.to, e.state.arg); });
function arrive() {
  const c = readLink(location.hash), bad = location.hash.startsWith("#play=") && !c;
  history.replaceState({ to: "home", arg: {} }, "", location.pathname + location.search);
  if (c) go("challenge", c); else show("home");
  if (bad) toast("That challenge link doesn't work. Ask for a new one.");
}
addEventListener("hashchange", () => { if (location.hash.startsWith("#play=")) arrive(); });
arrive();
