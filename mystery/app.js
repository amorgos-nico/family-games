"use strict";
/* No server. The game lives on the phone, or behind the # of a link that the players share themselves. */
const KEY = "trifle1", app = document.getElementById("app");
let S = load();   // {g:{id,names,deal,culprit,ev,d}, mode:"one"|"own", me, host, step, votes}
let draft = { names: ["", "", "", ""], d: {} };

function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function save() { try { S ? localStorage.setItem(KEY, JSON.stringify(S)) : localStorage.removeItem(KEY); } catch {} }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clean = (s, n) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);

function newGame(names, d) {
  const culprit = rnd(4), inn = shuffle([0, 1, 2, 3].filter(r => r !== culprit));
  return { id: rnd(1e9).toString(36), names, d, deal: shuffle([0, 1, 2, 3]), culprit,
    ev: [inn[0], inn[1], ...shuffle([inn[2], culprit])] };
}
/* link */
function pack(g) {
  const b = new TextEncoder().encode(JSON.stringify([g.id, g.names, g.deal, g.culprit, g.ev, g.d]));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unpack(s) {
  try {
    const b = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    const [id, names, deal, culprit, ev, d] = JSON.parse(new TextDecoder().decode(b));
    const perm = a => Array.isArray(a) && [...a].sort().join() === "0,1,2,3";
    if (!perm(deal) || !perm(ev) || ![0, 1, 2, 3].includes(culprit) || ev.indexOf(culprit) < 2 || names.length !== 4) return null;
    const dd = {}; EXTRA.forEach(e => { const v = clean((d || {})[e.key], 40); if (v) dd[e.key] = v; });
    return { id: clean(id, 12), names: names.map(n => clean(n, 16)), deal, culprit, ev, d: dd };
  } catch { return null; }
}
const linkFor = g => location.href.split("#")[0] + "#g=" + pack(g);
const det = g => Object.fromEntries(EXTRA.map(e => [e.key, g.d[e.key] || e.def]));
const player = role => S.g.names[S.g.deal.indexOf(role)];
const who = role => `${ROLES[role].name} (${player(role)})`;

/* pictures */
const ICON = {
  captain: `<path d="M24 11v28M15 19h18M10 28c1 8 7 12 14 12s13-4 14-12" fill="none" stroke="#10231f" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="10" r="4" fill="none" stroke="#10231f" stroke-width="3"/>`,
  doctor: `<path d="M19 9h10M21 9v11L12 36c-1 3 0 4 3 4h18c3 0 4-1 3-4L27 20V9" fill="none" stroke="#10231f" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 31h14l3 6H14z" fill="#a8243f"/>`,
  chef: `<path d="M15 27c-8-2-7-13 2-13 2-7 13-7 15 0 9 0 9 11 1 13v11H15z" fill="#fff" stroke="#10231f" stroke-width="3" stroke-linejoin="round"/><path d="M16 33h16" stroke="#10231f" stroke-width="3"/>`,
  magician: `<path d="M15 34V12h18v22z" fill="#10231f"/><path d="M15 27h18v5H15z" fill="#a8243f"/><path d="M8 35h32" stroke="#10231f" stroke-width="5" stroke-linecap="round"/>`
};
const icon = (role, cls = "") => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#fbf1dc"/><circle cx="24" cy="24" r="22" fill="none" stroke="#edbd55" stroke-width="2"/>${ICON[ROLES[role].id]}</svg>`;
function scene(dark) {
  const lit = dark ? "#1c2b3a" : "#f7c65b", w = (x, y, h = 24) => `<rect x="${x}" y="${y}" width="15" height="${h}" rx="1" fill="${lit}"/><path d="M${x + 7.5} ${y}v${h}M${x} ${y + h / 2}h15" stroke="#0a1613" stroke-width="1.6"/>`;
  let flakes = ""; for (let i = 0; i < 34; i++) flakes += `<circle cx="${(i * 67) % 390}" cy="${(i * 41) % 220}" r="${1.2 + (i % 3) * .7}"/>`;
  return `<svg class="scene" viewBox="0 0 390 220" role="img" aria-label="A country house in the snow at night"><rect width="390" height="220" fill="${dark ? "#0b1a2a" : "#1f4a5c"}"/>
  <circle cx="318" cy="46" r="21" fill="#fbf1dc" opacity="${dark ? .35 : 1}"/><path d="M0 172q70-40 150-14t240-12v74H0z" fill="${dark ? "#16303a" : "#2f6472"}"/>
  <g fill="#0a1613"><path d="M78 186V108h70v-22h94v22h70v78z"/><path d="M70 110l43-30 43 30zM234 110l43-30 43 30zM140 88l55-40 55 40z"/><path d="M96 92V66h12v18zM282 92V66h12v18zM214 66V40h13v35z"/></g>
  <path d="M70 110l43-30 43 30-43-22zM234 110l43-30 43 30-43-22zM140 88l55-40 55 40-55-31z" fill="#fff"/>
  ${w(88, 122)}${w(121, 122)}${w(254, 122)}${w(287, 122)}${w(160, 98)}${w(187.500, 98)}${w(215, 98)}${w(160, 140, 30)}${w(215, 140, 30)}
  <path d="M184 186v-34q11-13 22 0v34z" fill="#a8243f"/><circle cx="195" cy="156" r="5" fill="none" stroke="#5fa35c" stroke-width="3"/>
  ${dark ? `<path d="M52 4l-13 34h12l-9 32 27-42H56l11-24z" fill="#edbd55"/>` : ""}
  <path d="M0 190q90-16 195-6t195-4v40H0z" fill="#f4f7f5"/><path d="M0 206q120-14 390 4v10H0z" fill="#10231f"/>
  <g class="snow" fill="#fff">${flakes}</g></svg>`;
}

/* reading aloud */
const canSpeak = "speechSynthesis" in window;
const hush = () => { if (canSpeak) speechSynthesis.cancel(); };
function speak(lines) {
  if (speechSynthesis.speaking) { hush(); return; }
  const v = speechSynthesis.getVoices(), en = v.find(x => x.lang === "en-GB" && /daniel|arthur|male/i.test(x.name)) || v.find(x => /^en[-_]GB/.test(x.lang));
  lines.forEach(l => { const u = new SpeechSynthesisUtterance(l); u.lang = "en-GB"; if (en) u.voice = en; u.rate = .95; speechSynthesis.speak(u); });
}
let tt; function toast(m) { const t = document.getElementById("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 3200); }

/* screens. html plus handlers by data-do */
let H = {};
function show(html, handlers) {
  hush(); H = handlers || {}; if (!H.pause) H.pause = home; app.innerHTML = html; scrollTo(0, 0);
  const h = app.querySelector("h1,h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
app.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b && H[b.dataset.do]) H[b.dataset.do](b.dataset.v, b); });
const btn = (a, t, c = "", v = "") => `<button type="button" class="${c}" data-do="${a}" data-v="${v}">${t}</button>`;
/* two taps for anything that ends or gives away the game */
function twice(b, label, fn) { if (b.dataset.sure) return fn(); b.dataset.sure = 1; b.textContent = label; }

function home() {
  show(`${scene(false)}<h1>Trouble with the Trifle</h1>
  <p>A murder mystery for four, at your own table. Lord Plumduff is found face down in his dessert, and one of you did it.</p>
  <p class="sub">Each of you gets a secret role. There are three rounds of clues, then you vote. It takes about an hour, or a whole evening if you play it between the courses.</p>
  <div class="stack push">${S ? btn("go", "Carry on with our game") : ""}${btn("new", "Start a new game", S ? "quiet" : "")}${btn("rules", "How does it work?", "quiet")}</div><p class="center"><a href="../">Back to Family Games</a></p>`,
  { go: render, new: names, rules: () => rules(home) });
}
function rules(back) {
  show(`<h2>How it works</h2><div class="paper"><ol class="rules">
  <li>Everybody gets a character and a secret card. One of you is the murderer, and only that person knows it.</li>
  <li>There are three rounds. In each round somebody reads the story aloud, everybody reads their own secret card, and then you talk.</li>
  <li>Never show your card to anybody. You may tell the others what is on it.</li>
  <li><b>Only the murderer may lie.</b> Everybody else may dodge a question once. If the same person asks again, you must tell the truth.</li>
  <li>After the third round you vote in secret. If the murderer gets the most votes, the others win. If not, the murderer wins.</li></ol></div>
  <p class="sub">No acting talent needed. Silly voices are welcome.</p><div class="push">${btn("ok", "Got it")}</div>`, { ok: back });
}
function names() {
  show(`<h2>Who is at the table?</h2><p class="sub">Four players. The characters and the murderer are dealt at random, so nobody knows who it is. Not even the person holding the phone.</p>
  <form class="stack" id="f">${[0, 1, 2, 3].map(i => `<label>Player ${i + 1}<input name="n${i}" maxlength="16" autocomplete="off" autocapitalize="words" value="${esc(draft.names[i])}"></label>`).join("")}
  <details><summary>Make it your own (you can skip this)</summary><div class="stack"><p class="sub">These end up in the story. They stay on your own phones.</p>
  ${EXTRA.map(e => `<label>${e.label}<input name="${e.key}" maxlength="40" autocomplete="off" placeholder="${e.ph}" value="${esc(draft.d[e.key] || "")}"></label>`).join("")}</div></details>
  <button type="submit">Next</button></form>${btn("back", "Back", "quiet")}`, { back: home });
  const f = document.getElementById("f");
  f.oninput = () => { draft.names = [0, 1, 2, 3].map(i => f["n" + i].value); EXTRA.forEach(e => draft.d[e.key] = f[e.key].value); };
  f.onsubmit = ev => {
    ev.preventDefault(); f.oninput();
    const n = draft.names.map(x => clean(x, 16));
    const empty = n.findIndex(x => !x);
    if (empty >= 0) { toast(`Please fill in player ${empty + 1}.`); return f["n" + empty].focus(); }
    if (new Set(n.map(x => x.toLowerCase())).size < 4) return toast("Two players have the same name. Please make them different.");
    const d = {}; EXTRA.forEach(e => { const v = clean(draft.d[e.key], 40); if (v) d[e.key] = v; });
    mode(n, d);
  };
}
function mode(n, d) {
  const start = m => { S = { g: newGame(n, d), mode: m, me: null, host: true, step: 0, votes: [] }; save(); m === "own" ? share() : render(); };
  show(`<h2>One phone or four?</h2>
  <div class="paper"><div><h3>One phone</h3><p>You pass it round. The phone tells you whose turn it is to look.</p></div>${btn("one", "Play with one phone")}</div>
  <div class="paper"><div><h3>Everybody their own phone</h3><p>You send the others a link. Your secret card stays in your own pocket.</p></div>${btn("own", "Play with four phones")}</div>
  <div class="push">${btn("back", "Back", "quiet")}</div>`, { one: () => start("one"), own: () => start("own"), back: names });
}
function share() {
  const url = linkFor(S.g);
  show(`<h2>Invite the others</h2><p>Send this link to the other three. They open it and tap their own name.</p>
  <div class="stack">${btn("send", "Send the link")}${btn("copy", "Copy the link", "quiet")}</div>
  <p class="sub">Has everybody opened it? Then carry on together.</p><div class="push">${btn("next", "Everybody is in")}</div>`, {
    send: async () => { if (!navigator.share) return copy(url); try { await navigator.share({ title: "Trouble with the Trifle", text: "You are invited to dinner at Plumduff Hall. Tap the link, then tap your name.", url }); } catch (e) { if (e.name !== "AbortError") copy(url); } },
    copy: () => copy(url), next: render
  });
}
async function copy(u) { try { await navigator.clipboard.writeText(u); toast("Link copied. Paste it in a message."); } catch { prompt("Copy this link:", u); } }

function pickMe() {
  show(`${scene(false)}<h2>Who are you?</h2><p>Tap your own name. Only your own, please: the cards are secret.</p>
  <div class="stack">${S.g.names.map((n, i) => btn("me", esc(n), "", i)).join("")}</div>${pause()}`, {
    me: (v, b) => twice(b, `Yes, I am ${S.g.names[v]}`, () => { S.me = +v; save(); render(); })
  });
}

/* Steps per act: story, then cards, then talk. After three acts: vote, reveal. */
function steps() {
  const out = [];
  for (let a = 0; a < 3; a++) {
    out.push(["story", a]);
    (S.mode === "one" ? [0, 1, 2, 3] : [S.me]).forEach(p => out.push(["card", a, p]));
    out.push(["talk", a]);
  }
  out.push(["voteintro"]); [0, 1, 2, 3].forEach(p => out.push(["vote", 0, p]));
  out.push(["count"], ["who"], ["why"], ["secrets"]);
  return out;
}
function go(d) { S.step = Math.max(0, Math.min(steps().length - 1, S.step + d)); save(); render(); }
function render() {
  if (!S) return home();
  if (S.mode === "own" && S.me === null) return pickMe();
  const [k, a, p] = steps()[S.step] || steps()[0];
  ({ story, card, talk, voteintro, vote, count, who: whodunit, why, secrets })[k](a, p);
}
const top_ = a => `<p class="badge">Round ${a + 1} of 3</p>`;
/* Two steps out: first to the opening screen, where the game waits, then back to Family Games. */
const pause = () => `<div class="center">${btn("pause", "Pause the game", "plain")}</div>`;
const nextBtn = t => btn("next", t);

function story(a) {
  const A = ACTS[a], lines = A.story(det(S.g));
  show(`${scene(a === 1)}${top_(a)}<h2>${A.title}</h2><p class="sub">${A.course}. One of you reads this aloud to the table.</p>
  <div class="paper">${lines.map(l => `<p>${esc(l)}</p>`).join("")}</div>${canSpeak ? btn("say", "Let the phone read it aloud", "quiet") : ""}
  <div class="stack push">${nextBtn(S.mode === "one" ? "Now the secret cards" : "Now my secret card")}${S.step ? btn("back", "Back", "quiet small") : S.mode === "own" && S.host ? btn("link", "Send the link again", "quiet small") : ""}</div>${pause()}`,
  { link: share, say: () => speak(lines), next: () => go(1), back: () => go(-1) });
}
const cardHtml = (p, a) => { const role = S.g.deal[p]; return `<div class="paper">${secretCard(S.g, role, a, who).map(c => `<div class="${c.mark ? "mark " + c.mark : ""}"><h3>${esc(c.h)}</h3><p>${esc(c.t)}</p></div>`).join("")}</div>`; };
function card(a, p) {
  const n = esc(S.g.names[p]), one = S.mode === "one";
  const front = () => show(`${top_(a)}<div class="center stack push"><h2>${one ? `Give the phone to ${n}` : `${n}, your secret card`}</h2><p>${one ? "Everybody else: look at the ceiling." : "Make sure nobody can see your screen."}</p></div>
  <div class="stack push">${btn("open", one ? `I am ${n}, show my card` : "Show my card")}${btn("back", "Back", "quiet small")}</div>`, { open, back: () => go(-1) });
  const open = () => show(`${icon(S.g.deal[p], "big")}<h2 class="center">${n}, for your eyes only</h2>${cardHtml(p, a)}
  <p class="sub">${a === 0 ? "Read it twice. You can look at it again later." : "You can look at it again later."}</p>
  <div class="push">${btn("next", "I have read it, hide it")}</div>`, { next: () => go(1) });
  front();
}
const exhibits = n => [...Array(n).keys()].map(i => { const x = exhibit(S.g, i); return `<section class="exhibit"><header><b>${x.letter}</b>${x.place}</header><div><p>${esc(x.text)}</p><p class="detail">${esc(x.detail)}</p></div></section>`; }).join("");
function talk(a) {
  const A = ACTS[a], n = [0, 2, 4][a];
  show(`${top_(a)}<h2>${["Time to mingle", "Where were you?", "Who did it?"][a]}</h2><p>${A.talk}</p>
  ${n ? exhibits(n) : ""}
  <details><summary>Who is who</summary><div class="stack">${ROLES.map((r, i) => `<div class="person" style="padding:0">${icon(i)}<div>${esc(player(i))}<span>${r.name}. ${r.tag}.</span></div></div>`).join("")}</div></details>
  ${a === 2 ? `<details><summary>We are stuck. Grimsby, a hint?</summary><div class="stack" id="hints"><p>${HINTS[0]}</p>${btn("hint", "Another hint", "small")}</div></details>` : ""}
  <div class="stack">${btn("peek", "Look at my card again", "quiet small")}${btn("rules", "The rules again", "quiet small")}</div>
  <p class="sub">Take about ${A.minutes} minutes, or as long as it is fun.${S.mode === "own" ? " Then carry on together." : ""}</p>
  <div class="push">${nextBtn(a < 2 ? `Everybody ready for round ${a + 2}` : "We are ready to vote")}</div>${pause()}`, {
    next: () => go(1), rules: () => rules(render), peek: () => peek(a),
    hint: (v, b) => { const h = document.getElementById("hints"), k = h.querySelectorAll("p").length; if (k < 3) b.insertAdjacentHTML("beforebegin", `<p>${HINTS[k]}</p>`); if (k >= 2) b.remove(); }
  });
}
function peek(a) {
  const see = p => {
    show(`<h2>${esc(S.g.names[p])}, your secret cards</h2>${[...Array(a + 1).keys()].reverse().map(i => `<p class="badge">Round ${i + 1}</p>${cardHtml(p, i)}`).join("")}<div class="push">${btn("ok", "Hide my cards")}</div>`, { ok: render });
  };
  if (S.mode === "own") return see(S.me);
  show(`<h2>Whose card?</h2><p>Take the phone and tap your own name twice. No cheating.</p><div class="stack">${S.g.names.map((n, i) => btn("p", esc(n), "", i)).join("")}</div><div class="push">${btn("back", "Back", "quiet")}</div>`,
    { p: (v, b) => twice(b, `Yes, I am ${S.g.names[v]}`, () => see(+v)), back: render });
}
function voteintro() {
  const other = S.mode === "own" && !S.host;
  show(`${scene(false)}<h2>The vote</h2>${other
    ? `<p>The vote is on one phone: the one that sent you the link. It goes round the table and shows the answer at the end.</p><p class="sub">Put your own phone away, and have your accusation ready.</p>`
    : `<p>This phone now goes round the table. Everybody votes in secret, the murderer too. You cannot vote for yourself.</p><p class="sub">Before you start, everybody may make one last accusation. Pointing is allowed.</p>`}
  <div class="stack push">${btn("next", other ? "Vote on this phone instead" : "Start the vote", other ? "quiet" : "")}${btn("back", "Back to the evidence", "quiet small")}</div>${pause()}`,
    { next: () => { S.votes = []; go(1); }, back: () => go(-1) });
}
function vote(_, p) {
  const n = esc(S.g.names[p]);
  const open = () => {
    let sel = null;
    show(`<h2>${n}, who did it?</h2><div class="stack">${S.g.deal.map((r, i) => i === p ? "" : `<button type="button" class="person" data-do="sel" data-v="${i}" aria-pressed="false">${icon(r)}<div>${esc(S.g.names[i])}<span>${ROLES[r].name}</span></div></button>`).join("")}</div>
    <div class="push"><button type="button" data-do="ok" disabled>That is my vote</button></div>`, {
      sel: (v, b) => { sel = +v; app.querySelectorAll(".person").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); app.querySelector("[data-do=ok]").disabled = false; },
      ok: () => { S.votes[p] = sel; go(1); }
    });
  };
  show(`<p class="badge">Vote ${p + 1} of 4</p><div class="center stack push"><h2>Give the phone to ${n}</h2><p>Everybody else: look at the ceiling.</p></div><div class="push">${btn("open", `I am ${n}, let me vote`)}</div>`, { open });
}
const tally = () => { const t = [0, 0, 0, 0]; S.votes.forEach(v => t[v]++); return t; };
function count() {
  const t = tally(), order = [0, 1, 2, 3].sort((x, y) => t[y] - t[x]);
  show(`<h2>The votes are in</h2><p>Read this aloud. Slowly.</p><div class="stack">${order.map(i => `<div class="person">${icon(S.g.deal[i])}<div>${esc(S.g.names[i])}<span>${["No votes", "1 vote", "2 votes", "3 votes"][t[i]]}</span></div></div>`).join("")}</div>
  <p>But were you right? Would the murderer please prepare to stand up.</p><div class="push">${btn("next", "Who did it?")}</div>`, { next: () => go(1) });
}
function whodunit() {
  const c = S.g.culprit, i = S.g.deal.indexOf(c), t = tally(), caught = t.every((v, j) => j === i || v < t[i]);
  show(`${icon(c, "big")}<h1 class="center">It was ${ROLES[c].name}!</h1><p class="center">Take a bow, ${esc(player(c))}.</p>
  <div class="paper"><p>${ROLES[c].confess}</p></div>
  <h2 class="center">${caught ? "The detectives win" : `${esc(player(c))} gets away with it`}</h2>
  <p class="center sub">${caught ? "The murderer got the most votes. Grimsby has locked the pantry, just in case." : "The murderer did not get the most votes. Grimsby is quietly counting the spoons."}</p>
  <div class="push">${btn("next", "How could we have known?")}</div>`, { next: () => go(1) });
}
function why() {
  const c = S.g.culprit, R = ROLES[c], i = S.g.ev.indexOf(c);
  show(`<h2>How it all fits</h2><div class="paper">
  <div><h3>The five dark minutes</h3><p>The sherry was fine just before the blackout and deadly just after it. So the murderer was in the library in the dark. Whoever was busy elsewhere in the dark is innocent.</p></div>
  ${S.g.ev.map((r, k) => k === i ? "" : `<div><h3>Exhibit ${"ABCD"[k]}: ${ROLES[r].name} is innocent</h3><p>${ROLES[r].why_during} And ${ROLES[r].link}.</p></div>`).join("")}
  <div class="mark guilty"><h3>Exhibit ${"ABCD"[i]}: ${R.name} has no alibi</h3><p>${R.why_before} And ${R.link}. So where was ${R.short} when it was dark? In the library, with the slug killer.</p></div></div>
  <div class="push">${btn("next", "And everybody’s secrets")}</div>`, { next: () => go(1) });
}
function secrets() {
  show(`<h2>What you were all hiding</h2><div class="paper">${ROLES.map((r, i) => `<div><h3>${esc(who(i))}</h3><p>${esc(r.boast.replace(/^At dinner you/, "At dinner they").replace("your word", "their word").replace("above your bed", "above their bed").replace("that you were", "that they were").replace("that you would", "that they would"))} ${i === S.g.culprit ? "Then, before the lights went out:" : "Then, in the dark:"} ${esc(r.deed.replace(/^You/, "they").replace("your portrait", "their portrait").replace("on your own", "on their own").replace("as your partner", "as their partner"))}.</p></div>`).join("")}</div>
  <p>Last question for the table: who was the best liar? That person does not have to do the washing-up.</p>
  <div class="stack push">${btn("new", "Finish the game")}${btn("back", "Back", "quiet small")}</div>`, { new: () => { S = null; save(); home(); }, back: () => go(-1) });
}

function start() {
  const m = location.hash.match(/^#g=([\w-]+)$/);
  if (m) {
    const g = unpack(m[1]);
    history.replaceState(null, "", location.pathname + location.search);
    if (!g) { home(); return toast("That link is not complete. Ask for it to be sent again."); }
    if (!S || S.g.id !== g.id) { S = { g, mode: "own", me: null, host: false, step: 0, votes: [] }; save(); }
    return render();
  }
  home();
}
// See ../invite.js: nothing opens before this phone has its invitation.
(window.invited ?? Promise.resolve()).then(() => { addEventListener("hashchange", start); start(); });
