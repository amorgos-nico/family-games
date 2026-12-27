const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $("#app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NAMES = { crossword: "Crossword", sudoku: "Sudoku", wordle: "Wordle", memory: "Memory", ...Object.fromEntries(Object.entries(FAMILY).map(([k, f]) => [k, f.title])) };
const PUZZLES = ["crossword", "sudoku", "wordle", "memory"];
const ART = ["🎄", "⛄", "🎁", "🦌", "🔔", "⭐", "🧦", "🍪", "🌻", "🐝", "🦊", "🐧", "🍓", "🎈", "⛵", "🫖", "🚲", "🌈"];
const tidy = (n) => String(n ?? "").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, "").trim().slice(0, 16);

/* ---------- what this phone remembers (only shared photos leave it, see album.js) ---------- */
const store = {
  get(k, or) { try { return JSON.parse(localStorage.getItem("fg." + k)) ?? or; } catch { return or; } },
  set(k, v) { try { localStorage.setItem("fg." + k, JSON.stringify(v)); return true; } catch { return false; } },
};
let me = store.get("me", ""), people = store.get("people", []);
let games = store.get("games", []), scores = store.get("scores", []);
// The games can be open twice on one phone: in two tabs, or in the browser and on the home screen. So saving never writes
// a whole list over the other one. The other window's games stay, except those that were finished or removed ("gone").
// `rev` counts the saves of a game: whoever has the lower number is behind, and takes over the newer version.
let playing = null, known = games.map((g) => g.id), warned = false;
function meet() {
  const theirs = store.get("games", []), mine = new Map(games.map((g) => [g.id, g]));
  const gone = [...new Set([...store.get("gone", []), ...known.filter((id) => !mine.has(id))])].slice(-80);
  let behind = false;
  games = [...games.filter((g) => !theirs.some((t) => t.id === g.id)), ...theirs.map((t) => {
    const m = mine.get(t.id); if (m && (t.rev ?? 0) <= (m.rev ?? 0)) return m;
    if (m && m === playing) behind = true;
    return t;
  })].filter((g) => !gone.includes(g.id)).slice(0, 30);
  known = games.map((g) => g.id);
  if (playing && mine.has(playing.id) && !known.includes(playing.id)) behind = true;
  return { gone, behind };
}
function saveGames(moved = true) {
  const { gone, behind } = meet();
  if (behind) return catchUp();
  if (moved && playing && !playing.done) playing.rev = (playing.rev ?? 0) + 1;
  store.set("gone", gone);
  if (!store.set("games", games) && !warned) { warned = true; toast("This phone is full, so I can't save your game. Please keep it open."); }
}
function catchUp() { const { id } = playing; playing = null; setTimeout(() => games.some((g) => g.id === id) ? show("game", { id }) : home()); }
function lookAround() {
  const before = known.join(), { behind } = meet();
  if (behind) catchUp(); else if ($(".tiles") && !$("#dialog").open && known.join() !== before) show("home");
}
addEventListener("storage", (e) => { if (e.key === "fg.games") lookAround(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) lookAround(); else if (playing && !playing.done) saveGames(); });
addEventListener("pagehide", () => { if (playing && !playing.done) saveGames(); });
function addPerson(n) { people = store.get("people", people); if (n && !people.includes(n)) { people = [...people, n].slice(-12); store.set("people", people); } }
function addScore(x) { scores = [{ at: Date.now(), ...x }, ...store.get("scores", scores)].slice(0, 400); store.set("scores", scores); }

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
  const code = store.get("code", "");
  let res;
  try { res = await fetch(AI, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, code, ...body }) }); }
  catch { throw new Error("I can't reach the puzzle writer. Try a ready-made theme."); }
  const d = await res.json().catch(() => ({}));
  if (d.code === true && store.get("code", "") === code) store.set("code", "");
  if (!res.ok) throw new Error(d.error || "The puzzle writer isn't answering. Try a ready-made theme.");
  return d;
}
// The family code is asked once per phone; it keeps strangers from using the AI.
function withCode(work) {
  if (store.get("code", "")) return work();
  ask(`<h2>Family code</h2><p>Type it once, so only the family can ask Claude.</p><input type="text" id="famcode" aria-label="Family code" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false"><button class="btn" value="yes">OK</button><button class="btn light" value="no">Cancel</button>`, async (d) => {
    const c = $("#famcode", d).value.trim(); if (!c) return;
    store.set("code", readFamily(c) || c);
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
function ask(html, done, other) {
  const d = $("#dialog");
  d.innerHTML = `<form method="dialog">${html}</form>`;
  d.onclose = () => { const v = d.returnValue; d.returnValue = ""; if (v === "yes") done?.(d); else if (v === "new") other?.(d); };
  d.showModal();
}
const sure = (title, yes, done) => ask(`<h2>${esc(title)}</h2><button class="btn" value="yes">${esc(yes)}</button><button class="btn light" value="no">Cancel</button>`, done);
const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const clock = (s) => s < 60 ? plural(s, "second") : plural(Math.round(s / 60), "minute");

/* ---------- screens ---------- */
const screens = {};
let leave = () => {};
// The invitation stays in the address, so that "Add to Home Screen" takes it along.
const address = () => location.pathname + location.search + (window.INVITE ? "#family=" + window.INVITE : location.hash.startsWith("#family=") ? location.hash : "");
function go(to, arg = {}, replace = false) {
  history[replace ? "replaceState" : "pushState"]({ to, arg }, "", address());
  show(to, arg);
}
let left = false; // someone just walked out of a game that isn't finished
function show(to, arg = {}) {
  left = false; leave(); leave = () => {};
  $("#toast").className = "";
  if ($("#dialog").open) { $("#dialog").onclose = null; $("#dialog").close(); }
  if (!me && to !== "hello") { arg = { to, arg }; to = "hello"; }
  document.body.className = ["hello", "home", "challenge", "pass"].includes(to) ? "home" : "";
  scrollTo(0, 0);
  screens[to](arg);
  if (left && to === "home" && games.length) toast("Your game is saved. Tap Carry on to go back to it.");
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
  mystery: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#2a2140"/><circle cx="60" cy="22" r="11" fill="#fdf3cf"/><path d="M10 74V44l10-9 10 9v-14l12-11 12 11v14l10-9 10 9v30z" fill="#0f0b1c"/><path d="M38 34h8v10h-8zM16 50h7v9h-7zM61 50h7v9h-7z" fill="#ffd34d"/><path d="M36 74V60a6 6 0 0 1 12 0v14z" fill="#7c2a20"/></svg>`,
  baby: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#cfe3ee"/><rect x="14" y="10" width="56" height="64" rx="5" fill="#fff"/><rect x="19" y="15" width="46" height="44" fill="#ffd98a"/><circle cx="42" cy="39" r="15" fill="#f1c7a3"/><path d="M42 24q8 0 5 6" fill="none" stroke="#8a5a34" stroke-width="3" stroke-linecap="round"/><circle cx="36" cy="39" r="2"/><circle cx="48" cy="39" r="2"/><circle cx="42" cy="47" r="4" fill="#d0433c"/></svg>`,
  where: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#d5e8c8"/><path d="M10 60l20-22 14 14 12-10 18 18v14H10z" fill="#4d9a43"/><path d="M42 10a19 19 0 0 1 19 19q0 13-19 31Q23 42 23 29a19 19 0 0 1 19-19z" fill="#c2452d"/><circle cx="42" cy="29" r="8" fill="#fff"/></svg>`,
  timeline: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#efe6d0"/><path d="M24 12v60" stroke="#1f2430" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="22" r="7" fill="#d99a1b"/><circle cx="24" cy="42" r="7" fill="#2e7d4f"/><circle cx="24" cy="62" r="7" fill="#c2452d"/><rect x="38" y="15" width="34" height="14" rx="4" fill="#fff"/><rect x="38" y="35" width="26" height="14" rx="4" fill="#fff"/><rect x="38" y="55" width="32" height="14" rx="4" fill="#fff"/></svg>`,
  own: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#1c5b3f"/>${[["U", 0], ["S", 1]].map(([l, i]) => `<rect x="${16 + i * 27}" y="12" width="25" height="25" rx="4" fill="#fff"/><text x="${28.500 + i * 27}" y="32" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="20" fill="#1f2430">${l}</text>`).join("")}<path d="M22 70l3-11 27-17 7 10-27 17z" fill="#f5b82e"/><path d="M22 70l3-11 7 10z" fill="#f1c7a3"/></svg>`,
  bingo: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#cfe0f5"/>${[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `<rect x="${11 + c * 21.500}" y="${11 + r * 21.500}" width="19" height="19" rx="4" fill="${r === c ? "#c2452d" : "#fff"}"/>${r === c ? `<path d="M${15.500 + c * 21.500} ${21 + r * 21.500}l3.500 3.500 6.500-7.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ""}`)).join("")}</svg>`,
  quiz: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#f7d9c4"/><path d="M14 18h42a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H34L22 66V54h-8a8 8 0 0 1-8-8V26a8 8 0 0 1 8-8z" transform="translate(4 -4)" fill="#c2452d"/><path d="M50 40h20a7 7 0 0 1 7 7v14a7 7 0 0 1-7 7h-2v9l-9-9h-9a7 7 0 0 1-7-7V47a7 7 0 0 1 7-7z" fill="#1f2430"/><text x="35" y="44" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="30" fill="#fff">?</text><path d="M52 54l6 6 10-11" fill="none" stroke="#ffd34d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  know: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#e3dcf0"/><path d="M8 76q0-24 19-24t19 24z" fill="#2f6d8f"/><circle cx="27" cy="40" r="12" fill="#e2a57c"/><path d="M38 76q0-24 19-24t19 24z" fill="#1c5b3f"/><circle cx="57" cy="40" r="12" fill="#f1c7a3"/><path d="M42 25l-9-8.500a5.500 5.500 0 0 1 9-6.500 5.500 5.500 0 0 1 9 6.500z" fill="#d0433c"/></svg>`,
  sudoku: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#dcebdf"/><rect x="9" y="9" width="66" height="66" rx="6" fill="#1f2430"/>${["5 9", " 2 ", "7 4"].flatMap((r, i) => [...r].map((n, j) => `<rect x="${11.500 + j * 21}" y="${11.500 + i * 21}" width="19" height="19" rx="3" fill="${i === 1 && j === 1 ? "#f5b82e" : "#fff"}"/><text x="${21 + j * 21}" y="${26.500 + i * 21}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="16" fill="#1f2430">${n}</text>`)).join("")}</svg>`,
  crossword: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#1f2430"/>${[[0, 1, "F"], [1, 0, "J"], [1, 1, "O"], [1, 2, "Y"], [2, 1, "X"]].map(([r, c, l]) => `<rect x="${9 + c * 23}" y="${9 + r * 23}" width="21" height="21" rx="4" fill="#fff"/><text x="${19.5 + c * 23}" y="${25 + r * 23}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="16" fill="#1f2430">${l}</text>`).join("")}</svg>`,
  wordle: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#efe6d0"/>${["xygxx", "gxyxg", "ggggg"].map((r, i) => [...r].map((m, j) => `<rect x="${7 + j * 14.4}" y="${20 + i * 15}" width="12.500" height="12.500" rx="3" fill="${{ x: "#a9a596", y: "#d99a1b", g: "#2e7d4f" }[m]}"/>`).join("")).join("")}</svg>`,
  park: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#4b5262"/><path d="M28 6v72M56 6v72" stroke="#fff" stroke-width="3" stroke-dasharray="9 6"/>${[["#d9468a", 14], ["#2e8b57", 42], ["#e07b1a", 70]].map(([k, x], i) => `<g transform="translate(${x} ${[50, 34, 56][i]})"><circle cy="-10" r="9" fill="#f3cda9"/><circle cx="-3" cy="-11" r="1.300"/><circle cx="3" cy="-11" r="1.300"/><path d="M-3-7q3 3 6 0" fill="none" stroke="#1f2430" stroke-width="1.300"/><rect x="-11" y="-3" width="22" height="14" rx="4" fill="${k}"/><circle cx="-7" cy="3" r="2" fill="#fff3b0"/><circle cx="7" cy="3" r="2" fill="#fff3b0"/></g>`).join("")}</svg>`,
  memory: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#cfe3ee"/><g transform="rotate(-9 30 42)"><rect x="11" y="18" width="36" height="48" rx="7" fill="#d0433c"/><path d="M29 32l3 7 7 .6-5.400 4.800 1.700 7-6.300-3.800-6.300 3.800 1.700-7-5.400-4.800 7-.6z" fill="#ffd34d"/></g><g transform="rotate(8 56 44)"><rect x="38" y="20" width="36" height="48" rx="7" fill="#fff"/><circle cx="56" cy="38" r="7" fill="#e2a57c"/><path d="M43 61q0-14 13-14t13 14z" fill="#2f6d8f"/></g></svg>`,
};

screens.home = () => {
  let all = false;
  const draw = () => {
    app.innerHTML = `${scene()}<div class="pad on-field"><h1>${avatar(me)}${window.HELLO}, ${esc(me)}!</h1>
      ${games.length ? `<div class="games">${games.slice(0, all ? 99 : 4).map((g) => `<div class="open"><div><b>${esc(titleOf(g))}</b><small>${esc(g.players.length > 1 ? list(g.players) : g.chal ? `Challenge from ${g.chal.name}` : "On your own")}</small></div><button class="btn gold" data-game="${g.id}">Carry on</button><button class="x" data-remove="${g.id}" aria-label="Remove this game">×</button></div>`).join("")}${!all && games.length > 4 ? `<button class="btn light" data-all>Show ${games.length - 4} more</button>` : ""}</div>` : ""}
      ${[["Puzzles", PUZZLES], ["Family games", Object.keys(FAMILY).filter((k) => !FAMILY[k].live)], ["Play with Claude", Object.keys(FAMILY).filter((k) => FAMILY[k].live)]].filter(([, ks]) => ks.length).map(([t, ks]) => `<h2>${t}</h2><div class="tiles">${ks.map((k) => `<button class="tile" data-kind="${k}">${icons[k] ?? FAMILY[k].icon}<span class="big">${NAMES[k]}</span></button>`).join("")}</div>`).join("")}
      <div class="foot"><button data-to="photos">${inAlbum() ? "Family photos" : "My photos"}</button><button data-to="scores">Scores</button><button data-more>More</button></div></div>`;
  };
  draw();
  $("#app").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (FAMILY[d.kind]?.link) location.href = FAMILY[d.kind].link;
    else if (d.kind) {
      // Someone who comes back for the quiz taps its picture first. Don't let them type everything again.
      const g = FAMILY[d.kind] && !FAMILY[d.kind].screen && games.find((x) => x.kind === d.kind), fresh = () => go(FAMILY[d.kind]?.screen ?? "setup", { kind: d.kind });
      if (!g) return fresh();
      ask(`<h2>You're still in the middle of one</h2><p>${esc(titleOf(g))}${g.players.length > 1 ? ` with ${esc(list(g.players))}` : ""}. Everything you filled in is saved.</p><button class="btn gold" value="yes">Carry on</button><button class="btn light" value="new">Start a new one</button>`, () => go("game", { id: g.id }), fresh);
    }
    else if ("all" in d) { all = true; draw(); }
    else if (d.to) go(d.to);
    else if (d.game) go("game", { id: d.game });
    else if (d.remove) sure("Remove this game and everything filled in?", "Remove it", () => { games = games.filter((g) => g.id !== d.remove); saveGames(); draw(); });
    else if ("more" in d) more();
  };
  leave = () => { $("#app").onclick = null; };
};
const packOf = (id) => id === "own" ? ownPack() : PACKS.find((p) => p.id === id) ?? mine.find((p) => p.id === id);
const titleOf = (g) => g.kind === "crossword" ? g.pack === "surprise" ? "Surprise mix" : packOf(g.pack)?.title ?? g.title ?? "Family puzzle" : g.kind === "sudoku" ? `${LEVELS[g.level][0]} sudoku` : g.kind === "park" && g.count ? `${NAMES.park}, level ${g.count}` : NAMES[g.kind];

function more() {
  ask(`<h2>More</h2>${window.INVITE ? `<button type="button" class="btn gold" id="invite-someone">Invite someone</button>` : ""}<label>Your name<input type="text" id="newname" maxlength="16" value="${esc(me)}"></label>
    <label>Got a challenge link? Paste it here<input type="text" id="pasted" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
    <button class="btn" value="yes">Done</button><p class="note">${inAlbum() ? "Family photos are shared with everyone who has the invitation. Names and faces in the car park too. Your own name and scores stay on this phone." : "Your name, photos and scores stay on this phone."} The puzzles were written by Claude, an AI.${AI ? " If you ask for a new puzzle, only your topic is sent." : ""}</p>`, (d) => {
    const n = tidy($("#newname", d).value), c = readLink($("#pasted", d).value);
    if (n && n !== me) { me = n; store.set("me", me); addPerson(me); }
    if (c) go("challenge", c); else { if ($("#pasted", d).value.trim()) toast("I can't read that link."); show("home"); }
  });
  const b = $("#invite-someone");
  if (b) b.onclick = () => { $("#dialog").close(); sendInvitation(); };
}

screens.own = ownScreen;
screens.park = parkScreen;
screens.parkcast = castScreen;
screens.parkme = meScreen;
screens.setup = ({ kind, pack: fixed }) => {
  const fam = FAMILY[kind]; let count = fam?.count, place = 0;
  let mode = fam ? "turns" : "solo", pairs = 8, level = store.get("level", 0), chosen = [me];
  const what = {
    crossword: ["Fill it in at your own pace, with hints", "Take turns, one word at a time. Each right word scores a point"],
    sudoku: ["Fill it in at your own pace, with hints", "Take turns, one number at a time. Each right number scores a point"],
    wordle: ["Six guesses to find the word", "Everyone gets the same word, one after the other"],
    memory: ["Find all the pairs in as few turns as you can", "Take turns. A pair means you go again"],
  }[kind] ?? [];
  const first = SEASONAL[window.SEASON], packs = [...PACKS].sort((a, b) => first.includes(b.id) - first.includes(a.id));
  const done = store.get("played", []);
  app.innerHTML = `${bar(NAMES[kind])}<div class="pad">${fam ? `<p>${fam.what}</p>` : ""}${fam?.need ? `<button class="btn light" id="add">${fam.need === "year" ? "Add photos and events" : "Add photos"}</button>` : ""}${fam?.max === 1 ? "" : "<h2>Who is playing?</h2>"}${fam ? "" : `<div class="pick" id="mode"><button data-v="solo"><span>Just me</span><small>${what[0]}</small></button><button data-v="turns"><span>Together on this phone</span><small>${what[1]}</small></button></div>`}
    <div id="who" hidden><div class="pick two" id="people"></div><div class="row" style="margin-top:10px"><input type="text" id="extra" placeholder="Add a name" aria-label="Add a name" maxlength="16"><button class="btn light" id="plus" style="flex:none;width:auto">Add</button></div></div>
    ${kind === "memory" ? `<h2>How many pairs?</h2><div class="pick four" id="pairs">${[6, 8, 10, 12].map((n) => `<button data-v="${n}">${n}</button>`).join("")}</div><button class="btn light" id="add">${inAlbum() ? "Add family photos" : "Use my own photos"}</button>` : ""}
    ${fam?.levels ? `<h2>${fam.ask}</h2><div class="pick" id="place">${fam.levels.map((n, i) => `<button data-v="${i}">${n}</button>`).join("")}</div>` : ""}
    ${fam?.counts ? `<h2>${fam.ask}</h2><div class="pick four" id="count">${fam.counts.map((n) => `<button data-v="${n}">${n}</button>`).join("")}</div>` : ""}
    ${kind === "sudoku" ? `<h2>How hard?</h2><div class="pick" id="level">${LEVELS.map(([n, t], i) => `<button data-v="${i}"><span>${n}</span><small>${t}</small></button>`).join("")}</div>` : ""}
    ${kind === "crossword" && !fixed ? `${AI ? `<h2>What should it be about?</h2><input type="text" id="topic" maxlength="80" placeholder="Any topic you like" aria-label="Topic" enterkeyhint="go"><button class="btn gold" id="write">Write my puzzle</button><p class="note">Claude, an AI, writes a brand new puzzle for you. That takes about half a minute.</p><h2>Or pick a theme</h2>` : `<h2>Pick a theme</h2>`}<button class="btn ${AI ? "light" : "gold"}" data-pack="surprise">Surprise me</button><div class="pick two" id="packs">${[...(AI ? mine.filter((m) => !m.own) : []), ...packs].map((p) => `<button data-pack="${p.id}">${esc(p.title)}${done.includes(p.id) ? "<small>Played</small>" : ""}</button>`).join("")}</div>` : `<button class="btn gold" id="start">Start</button>`}
    <p class="note">${fam?.note ? fam.note : fam ? fam.need ? inAlbum() ? "Photos you add are shared with the family. What you type with them stays on this phone." : "Your photos stay on this phone." : fam.levels ? "" : "What you answer stays on this phone and is gone when the game is finished." : "Is someone far away? Finish a game and send them the same one as a challenge."}</p></div>`;
  const press = (id, v) => $$(`#${id} button`).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(v)));
  const drawPeople = () => {
    $("#who").hidden = mode === "solo" || fam?.max === 1;
    $("#people").innerHTML = people.map((p) => `<button data-p="${esc(p)}" aria-pressed="${chosen.includes(p)}">${avatar(p)}${esc(p)}</button>`).join("");
  };
  press("mode", mode); press("pairs", pairs); press("level", level); press("count", count); press("place", place); drawPeople();
  if (fam?.counts) $("#count").onclick = (e) => { const b = e.target.closest("button"); if (b) press("count", count = +b.dataset.v); };
  if (fam?.levels) $("#place").onclick = (e) => { const b = e.target.closest("button"); if (b) press("place", place = +b.dataset.v); };
  if (fam?.need) $("#add").onclick = () => go("photos", { need: fam.need });
  if (!fam) $("#mode").onclick = (e) => { const b = e.target.closest("button"); if (b) { press("mode", mode = b.dataset.v); drawPeople(); } };
  $("#people").onclick = (e) => { const p = e.target.closest("button")?.dataset.p; if (!p) return; chosen = chosen.includes(p) ? chosen.filter((x) => x !== p) : [...chosen, p]; drawPeople(); };
  const plus = () => { const n = tidy($("#extra").value); if (!n) return; addPerson(n); if (!chosen.includes(n)) chosen.push(n); $("#extra").value = ""; drawPeople(); };
  $("#plus").onclick = plus;
  $("#extra").onkeydown = (e) => { if (e.key === "Enter") plus(); };
  const start = (pack) => {
    if (mode === "turns") plus();
    const most = fam?.max ?? 4, least = fam?.min ?? 2;
    if (most === 1) chosen = [me];
    if (mode === "turns" && (chosen.length < least || chosen.length > most)) return toast(chosen.length < least ? least === 1 ? "Pick who is playing." : "Pick at least two players." : most === 2 ? "Pick just two players." : `${{ 4: "Four", 6: "Six", 8: "Eight" }[most]} players at most, please.`);
    begin({ kind, pack, pairs, level: fam ? place : level, count, seed: newSeed(), players: mode === "solo" ? [me] : chosen });
  };
  if (kind === "memory") {
    $("#pairs").onclick = (e) => { const b = e.target.closest("button"); if (b) press("pairs", pairs = +b.dataset.v); };
    $("#add").onclick = () => go("photos");
  }
  if (kind === "sudoku") $("#level").onclick = (e) => { const b = e.target.closest("button"); if (b) { press("level", level = +b.dataset.v); store.set("level", level); } };
  if (kind === "crossword" && !fixed) $(".pad").addEventListener("click", (e) => { const p = e.target.closest("[data-pack]")?.dataset.pack; if (p) start(p); });
  if (AI && kind === "crossword" && !fixed) {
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
  if ($("#start")) $("#start").onclick = () => start(fixed);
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
  if (FAMILY[g.kind]) { photoMap = null; const no = await FAMILY[g.kind].start(g); if (no) return toast(no); }
  else if (g.kind === "wordle") {
    const used = store.get("words", []), word = () => ANSWERS[Math.floor(dice(g.seed)() * ANSWERS.length)];
    if (!g.chal) for (let i = 0; i < 300 && used.includes(word()); i++) g.seed = newSeed();
    g.answer = word().toUpperCase();
    store.set("words", [...used, word()].slice(-200));
    g.boards = g.players.map(() => []);
  } else if (g.kind === "crossword") {
    if (g.pack === "own") g.entries = packOf("own").entries;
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
  navigator.storage?.persist?.().catch(() => {});
  go("game", { id: g.id }, replace);
}

// score: lower is better, except points in the car park, so two phones can compare
const ahead = (kind, mine, theirs) => kind === "park" ? mine - theirs : theirs - mine;
function finish(g, results, score) {
  games = games.filter((x) => x.id !== g.id); saveGames();
  g.done = true; g.results = results; g.score = score;
  if (g.chal) {
    const r = results[0], c = g.chal, diff = ahead(g.kind, score, c.score);
    r.won = diff > 0; g.verdict = diff > 0 ? `You beat ${c.name}!` : diff < 0 ? `${c.name} wins this one` : `A draw with ${c.name}!`;
    addScore({ kind: g.kind, name: r.name, won: diff > 0, vs: true, detail: `${r.detail}, against ${c.name} (${detailOf(g, c.score)})` });
    addScore({ kind: g.kind, name: c.name, won: diff < 0, vs: true, detail: `${detailOf(g, c.score)}, against ${r.name}` });
  } else for (const r of results) addScore({ kind: g.kind, name: r.name, won: r.won, vs: g.players.length > 1, detail: r.detail });
}
const detailOf = (g, s) => g.kind === "park" ? plural(s, "point") : g.kind === "wordle" ? s > 6 ? "not solved" : `solved in ${s}` : g.kind === "memory" ? plural(s, "turn") : clock(s);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/* ---------- challenge links: the whole game fits in the link ---------- */
const K = { s: "sudoku", c: "crossword", w: "wordle", m: "memory", p: "park" };
function makeLink(g, reply) {
  const o = { k: g.kind[0], s: g.seed, n: g.players[0], r: g.score, i: g.chal?.id ?? g.id };
  if (g.kind === "crossword") o.p = g.pack;
  // Your own words travel inside the link, so the other phone can build the same puzzle.
  if (packOf(g.pack)?.own) { o.p = "own"; o.e = (g.entries ?? packOf(g.pack).entries).map((e) => [e.word, e.clue]); if (g.gift) o.g = 1; }
  if (g.kind === "memory") o.q = g.pairs;
  if (g.kind === "sudoku") o.l = g.level;
  if (reply) { o.to = g.chal.name; o.tr = g.chal.score; }
  const bytes = new TextEncoder().encode(JSON.stringify(o));
  return location.origin + location.pathname + "#play=" + btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function readLink(text) {
  try {
    const m = /#play=([\w-]{10,6000})/.exec(text); if (!m) return null;
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
    const int = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
    const kind = K[o.k], name = tidy(o.n);
    if (!kind || !name || !int(o.s, 2 ** 31) || !int(o.r, 1e6)) return null;
    let entries;
    if (kind === "crossword" && o.p === "own") { entries = cleanOwn(o.e); if (entries.length < 5) return null; }
    else if (kind === "crossword" && o.p !== "surprise" && !packOf(o.p) && !(AI && /^ai-[0-9a-f-]{36}$/.test(o.p))) return null;
    if (kind === "memory" && ![6, 8, 10, 12].includes(o.q)) return null;
    if (kind === "sudoku" && !int(o.l, 2)) return null;
    if (o.to != null && !int(o.tr, 1e6)) return null;
    return { kind, seed: o.s, pack: o.p, pairs: o.q, entries, gift: o.g === 1, level: o.l, name, score: o.r, id: String(o.i).slice(0, 20), to: o.to != null ? tidy(o.to) : null, toScore: o.tr };
  } catch { return null; }
}
async function sendLink(text, url) {
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast("Copied. Paste it in a message."); }
  catch { ask(`<h2>Copy this link</h2><input type="text" readonly value="${esc(url)}" onfocus="this.select()"><button class="btn" value="no">Done</button>`); }
}
const sendInvitation = () => sendLink("You're invited to our Family Games! Tap this link once and you're in. Please keep it within the family.", location.origin + location.pathname + "#family=" + window.INVITE);
screens.challenge = (c) => {
  if (c.entries) {
    // Keep the received puzzle next to the ones this phone already knows.
    const id = "own-" + c.id.replace(/\W/g, "") + c.seed;
    mine = [{ id, title: `${c.gift ? c.name + "'s" : "Our"} crossword`, own: true, entries: c.entries }, ...mine.filter((m) => m.id !== id)].slice(0, 30); store.set("mine", mine);
    c = { ...c, pack: id, entries: null };
  }
  const g = { kind: c.kind, pack: c.pack, level: c.level };
  let head, text, button = "";
  if (c.to) {
    const diff = ahead(c.kind, c.score, c.toScore), seen = store.get("replies", []), key = c.id + c.name;
    head = diff > 0 ? `${c.name} beat you!` : diff < 0 ? `You beat ${c.name}!` : `A draw with ${c.name}!`;
    if (c.to !== me) head = diff > 0 ? `${c.name} beat ${c.to}` : diff < 0 ? `${c.to} beat ${c.name}` : `${c.name} and ${c.to} drew`;
    text = `${titleOf(g)}. ${c.name}: ${detailOf(g, c.score)}. ${c.to}: ${detailOf(g, c.toScore)}.`;
    if (!seen.includes(key)) {
      store.set("replies", [...seen, key].slice(-200));
      addScore({ kind: c.kind, name: c.name, won: diff > 0, vs: true, detail: `${cap(detailOf(g, c.score))}, against ${c.to}` });
      addScore({ kind: c.kind, name: c.to, won: diff < 0, vs: true, detail: `${cap(detailOf(g, c.toScore))}, against ${c.name}` });
    }
  } else if (c.gift) {
    head = `${c.name} made a crossword for you!`;
    text = `The words and clues are all ${c.name}'s own.`;
    button = `<button class="btn gold" id="play">Play</button>`;
  } else {
    head = `${c.name} challenges you!`;
    text = `${c.kind === "crossword" ? `Crossword: ${titleOf(g)}` : titleOf(g)}. ${c.kind === "wordle" ? c.score > 6 ? `${c.name} could not find the word. Can you?` : `${c.name} found the word in ${plural(c.score, "guess").replace("guesss", "guesses")}.` : c.kind === "park" ? `${c.name} has ${plural(c.score, "point")}.` : c.kind === "memory" ? `${c.name} found all ${c.pairs} pairs in ${plural(c.score, "turn")}.` : `${c.name} finished it in ${clock(c.score)}.`} You get exactly the same one.`;
    button = `<button class="btn gold" id="play">Play</button>`;
  }
  app.innerHTML = `${scene()}<div class="pad on-field"><h1>${esc(head)}</h1><p>${esc(text)}</p>${button}<button class="btn light" data-back>${button ? "Not now" : "Home"}</button></div>`;
  if (button) $("#play").onclick = () => {
    const play = () => begin({ kind: c.kind, pack: c.pack, pairs: c.pairs, level: c.level, seed: c.seed, players: [me], chal: c.gift ? null : { name: c.name, score: c.score, id: c.id } });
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
  playing = g;
  const ui = ({ wordle, crossword, sudoku, memory, quiz, know, baby: quiz, where, timeline, bingo }[g.kind] ?? FAMILY[g.kind].play)(g);
  ui.draw();
  const onKey = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !ui.key || $("#dialog").open) return;
    if (e.target.closest?.("button") && e.key === "Enter" && e.target.dataset.key === undefined && !e.target.dataset.i) return;
    const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    if (/^([A-Z0-9]|Enter|Backspace|Arrow\w+)$/.test(k)) { e.preventDefault(); ui.key(k); }
  };
  const tick = setInterval(() => { if (!document.hidden && !g.done) { g.secs++; if (g.secs % 10 === 0) saveGames(false); } }, 1000);
  addEventListener("keydown", onKey);
  leave = () => { clearInterval(tick); removeEventListener("keydown", onKey); if (playing === g) { if (!g.done) { saveGames(); left = true; } playing = null; } };
};
function ending(g, title) {
  const many = g.players.length > 1, won = g.results.filter((r) => r.won).map((r) => r.name);
  const head = g.verdict ?? (many ? won.length ? won.length > 1 ? `${list(won)} share the win!` : `${won[0]} wins!` : "Nobody got it this time" : title);
  const lines = g.chal ? [`You: ${detailOf(g, g.score)}`, `${g.chal.name}: ${detailOf(g, g.chal.score)}`] : many ? g.results.map((r) => `${r.name}: ${r.detail}`) : [g.results[0].detail];
  const el = $("#end");
  el.style.marginTop = "auto";
  el.innerHTML = `<div class="end"><h1>${esc(head)}</h1><p>${(g.kind === "wordle" ? [`The word was ${g.answer}`, ...lines] : lines).map(esc).join("<br>")}</p>
    ${many || (FAMILY[g.kind] && !FAMILY[g.kind].duel) ? "" : `<button class="btn gold" id="send">${g.chal ? `Send ${esc(g.chal.name)} the result` : "Challenge someone"}</button>`}<div class="row"><button class="btn light" id="again">Play again</button><button class="btn light" data-back>Home</button></div></div>`;
  $("#again").onclick = () => go("setup", { kind: g.kind, pack: packOf(g.pack)?.own ? g.pack : undefined }, true);
  if ($("#send")) $("#send").onclick = () => sendLink(g.chal ? `I played your ${NAMES[g.kind]} challenge. See who won:` : `Can you beat me at ${NAMES[g.kind]}?`, makeLink(g, !!g.chal));
  el.scrollIntoView({ block: "end" });
}
// A full screen between two players, so nobody peeks.
function passTo(name, text, done) {
  const d = document.createElement("div");
  d.className = "pass"; d.innerHTML = `${avatar(name)}<h1>Pass the phone to ${esc(name)}</h1><p>${esc(text)}</p><button class="btn gold">I'm ${esc(name)}</button>`;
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
const ASKS = { baby: "Tap a childhood photo and type who it is. Then it can be used in Who's the baby?", place: "Tap a photo and type where it was. Then it can be used in Where was this?", year: "Tap a photo and type the year. You can also add family events without a photo." };
screens.photos = async ({ need } = {}) => {
  app.innerHTML = `${bar(inAlbum() ? "Family photos" : "My photos")}<div class="pad"><p>${need ? ASKS[need] : "These photos become the cards in Memory. Tap a photo to add who, where or when, for the family games."}</p><button class="btn gold" id="add">Add photos</button><input type="file" id="file" accept="image/*" multiple hidden><div id="family"></div><div class="album" id="album"></div>
    ${need === "year" ? `<h2>Family events</h2><div class="recent" id="events"></div><input type="text" id="what" maxlength="50" placeholder="What happened? Our wedding" aria-label="What happened"><input type="text" id="when" maxlength="4" inputmode="numeric" placeholder="Year" aria-label="Year"><button class="btn light" id="addevent">Add event</button>` : ""}<p class="note" id="stays"></p></div>`;
  const yearOf = (v) => { const y = +String(v).trim(); return Number.isInteger(y) && y >= 1800 && y <= new Date().getFullYear() ? y : null; };
  let photos = [];
  const drawFamily = () => {
    const own = photos.filter((p) => !p.share).length, sending = photos.filter((p) => p.share && p.todo).length;
    $("#family").innerHTML = !ALBUM ? "" : !inAlbum() ? `<button class="btn light" id="join">Join the family album</button>`
      : `<p class="note">Photos you add here are seen by everyone who has the invitation.${sending ? ` Still to send: ${sending}.` : ""}</p>${own ? `<button class="btn light" id="shareown">Share ${plural(own, "photo")} from this phone</button>` : ""}`;
    $("#stays").textContent = inAlbum() ? "Names, places, years and events stay on this phone." : "Photos and events stay on this phone and are not sent anywhere.";
  };
  const load = async () => {
    photos = (await allPhotos()).reverse(); photoMap = null;
    if (!$("#album")) return;
    drawFamily();
    $("#album").innerHTML = photos.map((p) => `<div><button class="open-photo" data-edit="${p.id}" aria-label="Say who, where or when"><img src="${esc(p.data)}" alt="${p.share ? "Family photo" : "Your photo"}"><span>${esc(need ? p[need] || { baby: "Who is it?", place: "Where?", year: "Which year?" }[need] : [p.baby, p.place, p.year].filter(Boolean).join(", "))}</span></button><button class="x" data-id="${p.id}" aria-label="Remove this photo">×</button></div>`).join("") || `<p class="note" style="grid-column:1/-1">No photos yet.${need ? "" : " Until you add some, Memory uses little pictures."}</p>`;
  };
  const edit = (p) => {
    const f = { baby: ["If it's a childhood photo: who is it?", "baby", 16], place: ["Where was it?", "place", 50], year: ["Which year?", "year", 4] }, order = need ? [need, ...Object.keys(f).filter((k) => k !== need)] : ["place", "year", "baby"];
    ask(`<img class="shot small" src="${esc(p.data)}" alt="">${order.map((k) => `<label>${f[k][0]}<input type="text" id="f-${k}" maxlength="${f[k][2]}" value="${esc(p[k] ?? "")}"${k === "year" ? ' inputmode="numeric"' : ""} autocomplete="off"></label>`).join("")}<button class="btn" value="yes">Save</button><button class="btn light" value="no">Cancel</button>`, (d) => {
      const y = $("#f-year", d).value.trim(), year = yearOf(y);
      if (y && !year) toast("That year doesn't look right, so I left it out.");
      photoDb("readwrite", (s) => s.put({ ...p, baby: tidy($("#f-baby", d).value), place: neat($("#f-place", d).value, 50), year })).then(load, (e) => toast(e.message));
    });
  };
  if (need === "year") {
    let events = store.get("events", []);
    const drawEvents = () => { $("#events").innerHTML = events.map((e, i) => `<div class="entry"><span><b>${e.y}</b> ${esc(e.t)}</span><button class="x" data-del="${i}" aria-label="Remove this event">×</button></div>`).join(""); };
    drawEvents();
    $("#addevent").onclick = () => {
      const t = neat($("#what").value, 50), y = yearOf($("#when").value);
      if (!t) return toast("Type what happened."); if (!y) return toast("Type the year, such as 1975.");
      events = [...events, { t, y }].sort((a, b) => a.y - b.y).slice(-60); store.set("events", events); $("#what").value = $("#when").value = ""; drawEvents();
    };
    $("#events").onclick = (e) => { const b = e.target.closest("[data-del]"); if (b) { events = events.filter((_, i) => i !== +b.dataset.del); store.set("events", events); drawEvents(); } };
  }
  $("#add").onclick = () => $("#file").click();
  $("#file").onchange = async (e) => {
    const files = [...e.target.files].slice(0, 40), b = $("#add");
    let n = 0, problem = "";
    b.disabled = true;
    for (const f of files) {
      b.textContent = `Adding ${n + 1} of ${files.length}`;
      try { const data = await shrink(f); await photoDb("readwrite", (s) => s.add(inAlbum() ? { data, share: crypto.randomUUID(), todo: true } : { data })); n++; } catch (err) { problem = err.message; }
    }
    b.disabled = false; b.textContent = "Add photos"; e.target.value = "";
    if (files.length) toast(problem || `${plural(n, "photo")} added.`);
    load(); sync();
  };
  const sync = () => syncAlbum().catch((e) => toast(e.message)).then(load);
  $("#family").onclick = (e) => {
    if (e.target.id === "join") askToJoin(() => { if ($("#album")) show("photos", { need }); });
    if (e.target.id === "shareown") sure("Share these photos with the whole family?", "Share them", async () => {
      for (const p of photos.filter((p) => !p.share)) await photoDb("readwrite", (s) => s.put({ ...p, share: crypto.randomUUID(), todo: true }));
      await load(); sync();
    });
  };
  $("#album").onclick = (e) => { const v = e.target.closest("[data-edit]"); if (v) return edit(photos.find((p) => p.id === +v.dataset.edit)); const b = e.target.closest("[data-id]"); if (!b) return;
    const p = photos.find((p) => p.id === +b.dataset.id), all = p.share && inAlbum();
    sure(all ? "Remove this photo for the whole family?" : "Remove this photo?", "Remove it", async () => {
      try { if (all) await unshare(p); await photoDb("readwrite", (s) => s.delete(p.id)); } catch (e) { toast(e.message); }
      load();
    });
  };
  addEventListener("album", load); leave = () => removeEventListener("album", load);
  await load(); sync();
};

screens.scores = () => {
  const names = [...new Set([...people, ...scores.map((s) => s.name)])];
  const wins = (n) => scores.filter((s) => s.name === n && s.vs && s.won).length;
  const cell = (n, k) => { const t = scores.filter((s) => s.name === n && s.kind === k); return t.length ? `${t.filter((s) => s.won).length} of ${t.length}` : "0"; };
  app.innerHTML = `${bar("Scores")}<div class="pad"><h2>Wins against each other</h2><table><tbody>${names.sort((a, b) => wins(b) - wins(a)).map((n) => `<tr><td>${avatar(n)}${esc(n)}</td><td class="big" style="font-size:26px;text-align:right">${wins(n)}</td></tr>`).join("")}</tbody></table>
    <h2>Puzzles won</h2><table><thead><tr><th></th><th>Cross&shy;word</th><th>Sudoku</th><th>Wordle</th><th>Memory</th></tr></thead><tbody>${names.map((n) => `<tr><td>${esc(n)}</td>${PUZZLES.map((k) => `<td>${cell(n, k)}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <h2>Latest games</h2><div class="recent">${scores.slice(0, 12).map((s) => `<p><b>${esc(s.name)}</b>, ${NAMES[s.kind]}: ${esc(s.detail)}${s.vs && s.won ? ". Won!" : ""}</p>`).join("") || `<p>No games finished yet.</p>`}</div><p class="note">These are the scores on this phone.</p></div>`;
};

/* ---------- start ---------- */
function arrive() {
  paintCast();
  const c = readLink(location.hash), bad = location.hash.startsWith("#play=") && !c;
  const family = ALBUM && location.hash.startsWith("#family=") ? window.INVITE || readFamily(location.hash) : "";
  // After a refresh you are back in the game you were in.
  const was = !c && history.state?.to === "game" && games.some((g) => g.id === history.state.arg.id) ? history.state : null;
  history.replaceState(was ?? { to: "home", arg: {} }, "", address());
  if (c) go("challenge", c); else if (was) show("game", was.arg); else show("home");
  if (bad) toast("That challenge link doesn't work. Ask for a new one.");
  Promise.resolve(joinByLink(family, () => { if ($(".tiles")) show("home"); })).then(syncCast).catch(() => {});
}
// See invite.js: nothing opens before this phone has its invitation.
(window.invited ?? Promise.resolve()).then(() => {
  addEventListener("popstate", (e) => { if (e.state) show(e.state.to, e.state.arg); });
  addEventListener("hashchange", () => { if (/^#(play|family)=/.test(location.hash)) arrive(); });
  arrive();
});
