// Three games with Claude, an AI, as a fellow player. They only appear when config.js has an address in LIVE_URL.
const LIVE = window.LIVE_URL || "";
async function live(action, body) {
  const code = store.get("code", "");
  let res;
  try { res = await fetch(LIVE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, code, ...body }) }); }
  catch { throw new Error("I can't reach Claude. Are you online?"); }
  const d = await res.json().catch(() => ({}));
  if (d.code === true && store.get("code", "") === code) store.set("code", "");
  if (!res.ok) throw new Error(d.error || "Claude isn't answering right now. Please try again.");
  return d;
}
const TASKS = `Something older than you
Three things of the same colour
Something that makes you laugh
A perfect circle
Something soft
The smallest thing you can find
Something with a face that isn't alive
Something that begins with the letter S
Something you could not live without
A shadow
Something green that isn't a plant
Two things that belong together
Something that smells nice
The oddest thing in the room
Something that comes from far away
Something with stripes
A reflection
Something you would take to a desert island
Something shiny
Something that is broken but still loved
Something that makes a noise
A good hiding place
Something round and something square together
Something handmade
A letter of the alphabet that isn't written
Something from before 1990
Something you can see through
The cosiest spot in the house
Something that needs a clean
A present for the queen of the ants
Something that looks like an animal but isn't
Something with a story behind it
The most colourful thing you can find
Something you never use
Something yellow
A hat, made from something that isn't a hat`.split("\n");
const DRAW = `teapot|kettle,umbrella|parasol,bicycle|bike,snowman,lighthouse,elephant,ice cream|ice cream cone,birthday cake|cake,spider,guitar,octopus,sandcastle|castle,rainbow,hedgehog,toothbrush,sailing boat|boat|sailboat|ship,candle,giraffe,scissors,windmill,snail,Christmas tree|fir tree,pineapple,helicopter,ladder,butterfly,glasses|spectacles,mermaid,wheelbarrow,penguin,trousers,volcano,mushroom|toadstool,camera,scarecrow,bathtub|bath,cactus,rocket|spaceship,sandwich,anchor,owl,trumpet,tent,crocodile|alligator,piano,strawberry,skeleton,kangaroo,lawnmower,pirate,swing,robot,bridge,television|tv,cheese,igloo,parachute,sock|stocking,crab,hot air balloon|balloon,jellyfish,suitcase|luggage,sunflower|flower,dragon,frying pan|pan,chimney,moustache,bow tie,rocking chair|chair,treasure chest|chest,banana,whale,washing line|clothes line,dentist,fishing rod|fishing`.split(",").map((x) => x.split("|"));
const sameThing = (guess, word) => { const f = (s) => ` ${s.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim().replace(/s$/, "")} `; return word.some((w) => f(guess).includes(f(w))); };
const smallJpeg = (src, w, h, most) => { const k = Math.min(1, most / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .8); };
const openPhoto = (file) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { ok(smallJpeg(i, i.naturalWidth, i.naturalHeight, 800)); URL.revokeObjectURL(u); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error("I can't open that photo.")); }; i.src = u; });
const thinking = (t) => `<div class="think"><i></i><i></i><i></i><span>${t}</span></div>`;
const tally = (g) => `<div class="who">${g.players.map((p, i) => `<span class="${g.now === i ? "turn" : ""}">${esc(p)} ${g.points[i]}</span>`).join("")}${g.claude != null ? `<span>Claude ${g.claude}</span>` : ""}</div>`;
const best = (g, word) => { const top = Math.max(...g.points); return g.players.map((name, i) => ({ name, won: top > 0 && g.points[i] === top, detail: plural(g.points[i], word) })); };

const LIVE_GAMES = {
  hunt: {
    title: "Photo hunt", live: true, min: 1, max: 6, counts: [2, 3, 5], count: 3, ask: "How many photos each?",
    what: "Get a task, find something that fits and take a photo. Claude looks at it and gives up to three stars.",
    note: "Each photo is sent to Claude, an AI made by Anthropic, to be judged. The game does not keep it.",
    icon: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#fbe3a6"/><path d="M14 28h13l5-8h20l5 8h13a5 5 0 0 1 5 5v30a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5V33a5 5 0 0 1 5-5z" fill="#1f2430"/><circle cx="42" cy="47" r="15" fill="#fff"/><path d="M42 36l3.400 7.200 7.600.8-5.700 5.200 1.700 7.600-7-4-7 4 1.700-7.600-5.700-5.200 7.600-.8z" fill="#d99a1b"/></svg>`,
    start(g) { g.tasks = freshFor("tasks", TASKS, g.count * g.players.length).map((i) => TASKS[i]); g.step = 0; g.tries = 0; g.points = g.players.map(() => 0); },
    play: huntGame,
  },
  draw: {
    title: "Draw and guess", live: true, min: 2, max: 8, counts: [1, 2, 3], count: 2, ask: "How many drawings each?",
    what: "One of you draws with a finger, the others call out what it is. But Claude is guessing too!",
    note: "The drawings are sent to Claude, an AI made by Anthropic, so it can guess. The game does not keep them.",
    icon: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#cfe8df"/><rect x="11" y="13" width="62" height="50" rx="6" fill="#fff"/><path d="M20 50q6-26 14-10t12-4 8 8" fill="none" stroke="#c2452d" stroke-width="5" stroke-linecap="round"/><path d="M44 74l4-13 22-22 9 9-22 22z" fill="#f5b82e"/><path d="M44 74l4-13 9 9z" fill="#f1c7a3"/></svg>`,
    start(g) { g.words = freshFor("draws", DRAW, g.count * g.players.length).map((i) => DRAW[i]); g.step = 0; g.phase = "word"; g.claude = 0; g.points = g.players.map(() => 0); },
    play: drawGame,
  },
  story: {
    title: "Story together", live: true, min: 1, max: 6, levels: ["A cosy mystery", "An adventure", "A fairy tale", "A holiday that goes wrong"], ask: "What kind of story?",
    what: "Claude begins a story. You each add a sentence, and Claude throws in a twist after every round.",
    note: "What you write is sent to Claude, an AI made by Anthropic, so it can carry on. The game does not keep it.",
    icon: `<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#e8d5e6"/><path d="M42 24q-12-9-30-6v44q18-3 30 6 12-9 30-6V18q-18-3-30 6z" fill="#fff"/><path d="M42 24v44" stroke="#8a4b83" stroke-width="3"/><path d="M19 29q8-1 16 3M19 39q8-1 16 3M19 49q8-1 16 3" stroke="#b9a9b7" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M57 27l2.700 6.300 6.300 2.700-6.300 2.700L57 45l-2.700-6.300L48 36l6.300-2.700z" fill="#d99a1b"/></svg>`,
    start(g) { g.lines = []; g.title = ""; g.turn = 0; g.points = g.players.map(() => 0); },
    play: storyGame,
  },
};
if (LIVE) Object.assign(FAMILY, LIVE_GAMES);

const stars = (n) => `<span class="stars" role="img" aria-label="${plural(n, "star")}">${"★".repeat(n)}<s>${"★".repeat(3 - n)}</s></span>`;
function huntGame(g) {
  let busy = false, shot = null, verdict = null;
  app.innerHTML = `${bar("Photo hunt")}<div class="play"><div class="pad" id="q"></div><div id="end"></div></div>`;
  const draw = () => {
    if (g.done) { $("#q").innerHTML = ""; $("#chip").textContent = ""; return ending(g, "What a hunt!"); }
    g.now = g.step % g.players.length;
    const who = g.players[g.now], last = g.step + 1 === g.tasks.length;
    $("#chip").textContent = `${g.step + 1} of ${g.tasks.length}`;
    $("#q").innerHTML = `<p class="note">${esc(who)}, find:</p><h1 class="task">${esc(g.tasks[g.step])}</h1>${shot ? `<img class="shot whole" alt="Your photo" src="${shot}">` : ""}
      ${busy ? thinking("Claude is having a look") : verdict ? `<div class="bubble">${verdict.found ? stars(verdict.stars) : ""}<p>${esc(verdict.comment)}</p></div>${verdict.found || g.tries > 1 ? "" : `<button class="btn gold" data-do="snap">Try another photo</button>`}<button class="btn${verdict.found || g.tries > 1 ? "" : " light"}" data-do="on">${last ? "See the result" : "Next task"}</button>`
        : `<button class="btn gold" data-do="snap">Take a photo</button><button class="btn light" data-do="skip">Another task</button>`}
      <input type="file" id="cam" accept="image/*" capture="environment" hidden>${tally(g)}`;
    $("#cam").onchange = async (e) => {
      const f = e.target.files[0]; if (!f || busy) return;
      const step = g.step;
      try {
        shot = await openPhoto(f); busy = true; verdict = null; draw();
        const v = await live("hunt", { task: g.tasks[step], photo: shot.split(",")[1] });
        if (g.step !== step) return;
        g.tries++; verdict = v; if (v.found) g.points[g.now] += v.stars;
        // Points are kept straight away; if the phone is put down now, the next task is waiting.
        if (v.found) g.counted = step;
      } catch (err) { shot = null; toast(err.message); }
      busy = false; saveIfOpen(g); if ($("#cam")) draw();
    };
  };
  const on = () => { g.step++; g.tries = 0; g.counted = null; shot = verdict = null; if (g.step === g.tasks.length) finish(g, best(g, "star"), 0); };
  if (g.counted === g.step) { on(); saveIfOpen(g); }
  $("#q").onclick = (e) => {
    const d = e.target.closest("button")?.dataset; if (!d || g.done || busy) return;
    if (d.do === "snap") return withCode(() => $("#cam")?.click());
    if (d.do === "skip") { const left = TASKS.filter((t) => !g.tasks.includes(t)); g.tasks[g.step] = left[Math.floor(Math.random() * left.length)]; }
    if (d.do === "on") { on(); scrollTo(0, 0); }
    saveIfOpen(g); draw();
  };
  return { draw };
}

const SECONDS = 90, LOOKS = 6;
function drawGame(g) {
  let left = SECONDS, inks = "#1f2430", changed = false, looking = false, guesses = [], off = false, round = 0, said = "", picking = false;
  app.innerHTML = `${bar("Draw and guess")}<div class="play"><div class="pad" id="q"></div><div id="end"></div></div>`;
  if (g.phase === "draw") g.phase = "word"; // a drawing that was cut short starts again
  const word = () => g.words[g.step];
  const draw = () => {
    if (g.done) { $("#q").innerHTML = tally(g); $("#chip").textContent = ""; return ending(g, ""); }
    g.now = g.step % g.players.length;
    const who = g.players[g.now];
    $("#chip").textContent = `${g.step + 1} of ${g.words.length}`;
    if (g.phase === "word") {
      $("#q").innerHTML = "";
      return passTo(who, "You are drawing. Only you may see the word!", () => { $("#q").innerHTML = `<p class="note">${esc(who)}, your word is</p><h1 class="task">${esc(word()[0])}</h1><p>Put the phone where everyone can see it, and start. No letters or numbers!</p><button class="btn gold" data-do="go">Start drawing</button><button class="btn light" data-do="other">Another word</button>`; });
    }
    if (g.phase === "draw") return board();
    $("#q").innerHTML = `<p class="note">The word was</p><h1 class="task">${esc(word()[0])}</h1>${g.sketch ? `<img class="shot whole" alt="The drawing" src="${g.sketch}">` : ""}<p class="say">${g.by === "claude" ? "Claude got it first!" : g.by == null ? "Nobody got it in time." : `${esc(g.players[g.by])} got it! A point for ${esc(g.players[g.by])} and for ${esc(who)}.`}</p><button class="btn" data-do="on">${g.step + 1 < g.words.length ? "Next drawing" : "Who won?"}</button>${tally(g)}`;
  };
  const board = () => {
    $("#q").innerHTML = `<div class="sketch"><canvas id="cv" width="720" height="720" aria-label="Draw here"></canvas></div><div class="pens">${["#1f2430", "#c2452d", "#2f6d8f", "#2e7d4f", "#d99a1b"].map((c) => `<button data-ink="${c}" style="--i:${c}" aria-label="Colour" aria-pressed="${c === inks}"></button>`).join("")}<button data-do="clear">Clear</button></div>
      <div class="bubble" id="says" aria-live="polite"></div><div id="who2"></div>`;
    const cv = $("#cv"), x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 720, 720); x.lineCap = x.lineJoin = "round"; x.lineWidth = 12;
    let last = null;
    const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 720, (e.clientY - r.top) / r.height * 720]; };
    cv.onpointerdown = (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* fine without */ } last = at(e); x.strokeStyle = inks; x.beginPath(); x.moveTo(...last); x.lineTo(last[0] + .1, last[1]); x.stroke(); changed = true; };
    cv.onpointermove = (e) => { if (!last) return; const p = at(e); x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); last = p; changed = true; };
    cv.onpointerup = cv.onpointercancel = () => last = null;
    side();
  };
  const side = () => {
    const s = $("#says"); if (!s) return;
    $("#chip").textContent = `${left} s`;
    s.innerHTML = `<p><b>Claude:</b> ${esc(said || (off ? "I can't see it just now. Play on without me!" : "I'm watching!"))}</p>`;
    $("#who2").innerHTML = picking ? `<p class="say">Who got it?</p><div class="who">${g.players.map((p, i) => i === g.now ? "" : `<button class="btn light" data-p="${i}">${esc(p)}</button>`).join("")}</div>` : `<div class="row"><button class="btn gold" data-do="got">Someone got it!</button><button class="btn light" data-do="stop">Give up</button></div>`;
  };
  const over = (by) => {
    round++; g.by = by; g.phase = "shown"; g.sketch = $("#cv") ? smallJpeg($("#cv"), 720, 720, 300) : null;
    if (by === "claude") g.claude++; else if (by != null) { g.points[by]++; g.points[g.now]++; }
    saveIfOpen(g); draw(); scrollTo(0, 0);
  };
  const look = async () => {
    if (looking || off || !changed || guesses.length >= LOOKS || picking) return;
    looking = true; changed = false; const mine = round;
    try {
      const r = await live("guess", { photo: smallJpeg($("#cv"), 720, 720, 512).split(",")[1], before: guesses });
      if (mine !== round || !$("#cv")) return;
      guesses.push(r.guess); said = r.say;
      if (sameThing(r.guess, word()) && !picking) return over("claude");
      side();
    } catch (e) { if (mine === round && $("#cv") && e.message !== "No idea yet!") { off = true; side(); } }
    finally { looking = false; }
  };
  const timer = setInterval(() => {
    if (!$("#q")) return clearInterval(timer);
    if (g.phase !== "draw" || document.hidden || g.done || picking || $("#dialog").open) return;
    left--; $("#chip").textContent = `${left} s`;
    if (left <= 0) return over(null);
    if ((SECONDS - left) % 7 === 0) look();
  }, 1000);
  $("#q").onclick = (e) => {
    const d = e.target.closest("button")?.dataset; if (!d || g.done) return;
    if (d.ink) { inks = d.ink; $$("[data-ink]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.ink === inks)); return; }
    if (d.p) { picking = false; return over(+d.p); }
    if (d.do === "clear") { const x = $("#cv").getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 720, 720); changed = false; return; }
    if (d.do === "got") { picking = true; return side(); }
    if (d.do === "stop") return over(null);
    if (d.do === "other") { const free = DRAW.filter((w) => !g.words.some((o) => o[0] === w[0])); g.words[g.step] = free[Math.floor(Math.random() * free.length)]; $(".task").textContent = word()[0]; return saveIfOpen(g); }
    if (d.do === "go") return withCode(() => { left = SECONDS; guesses = []; said = ""; off = changed = picking = false; round++; g.phase = "draw"; saveIfOpen(g); draw(); scrollTo(0, 0); });
    if (d.do === "on") {
      g.sketch = null; g.phase = "word";
      if (++g.step === g.words.length) { const us = g.words.length - g.claude; if (g.claude > us) g.verdict = "Claude wins this one!"; finish(g, best(g, "point").map((r) => ({ ...r, won: r.won && !g.verdict })), 0); }
      saveIfOpen(g); draw();
    }
  };
  return { draw };
}

const ROUNDS = 3;
function storyGame(g) {
  let busy = false, stuck = false;
  const n = g.players.length, rounds = n === 1 ? 5 : ROUNDS;
  app.innerHTML = `${bar("Story together")}<div class="play"><div class="pad" id="q"></div><div id="end"></div></div>`;
  const told = () => g.lines.map((l) => l.t).join(" ");
  const page = () => `<article class="tale"><h1>${esc(g.title || "Our story")}</h1>${g.lines.map((l) => `<p class="${l.who == null ? "ai" : ""}">${esc(l.t)} <small>${esc(l.who == null ? "Claude" : g.players[l.who])}</small></p>`).join("")}</article>`;
  // Whose go it is follows from the lines, so a game can be picked up at any point.
  const due = () => !g.lines.length ? "start" : g.lines.at(-1).who != null && g.turn % n === 0 ? g.turn >= n * rounds ? "end" : "twist" : null;
  const draw = () => {
    if (g.done) {
      $("#q").innerHTML = `${page()}<button class="btn gold" data-do="share">Send the story to someone</button>`; $("#chip").textContent = "";
      return ending(g, "The end");
    }
    g.now = g.turn % n; const part = due();
    $("#chip").textContent = `Round ${Math.min(rounds, Math.floor(g.turn / n) + 1)} of ${rounds}`;
    $("#q").innerHTML = (g.lines.length ? page() : "") + (part ? stuck ? `<button class="btn" data-do="again">Ask Claude again</button>` : thinking({ start: "Claude is thinking of a beginning", twist: "Claude is thinking of a twist", end: "Claude is writing the ending" }[part])
      : `<label class="say" for="mine">${esc(g.players[g.now])}, what happens next?</label><textarea id="mine" rows="3" maxlength="240" placeholder="One or two sentences"></textarea><button class="btn" data-do="add">Add to the story</button>`);
    if (part && !busy && !stuck) ask4(part);
    else if (!part && g.lines.length > 1) $("#mine").scrollIntoView({ block: "center" });
  };
  const ask4 = (part) => {
    busy = true;
    withCode(async () => {
      busy = true;
      const here = () => $(".tale") || $("#q .think") || $("#q .btn"), size = g.lines.length;
      try {
        const r = await live("story", { part, kind: g.level, title: g.title, text: told() });
        // Someone may have gone back to the home screen: keep a twist, but save the ending for when they return.
        if (g.done || g.lines.length !== size || (part === "end" && !here())) return;
        stuck = false; g.title = r.title; g.lines.push({ who: null, t: r.text });
        if (part === "end") g.verdict = "The end";
        if (part === "end") finish(g, g.players.map((name) => ({ name, won: false, detail: `Wrote "${g.title}"` })), 0);
      } catch (e) { stuck = true; toast(e.message); }
      busy = false; saveIfOpen(g); if ($("#q") && $(".bar h2")?.textContent === "Story together") draw();
    });
    // The question for the family code can be cancelled.
    if (!store.get("code", "")) { stuck = true; busy = false; if ($("#q")) $("#q .think")?.replaceWith(Object.assign(document.createElement("button"), { className: "btn", textContent: "Ask Claude" })), $("#q .btn")?.setAttribute("data-do", "again"); }
  };
  $("#q").onclick = (e) => {
    const d = e.target.closest("button")?.dataset; if (!d) return;
    if (d.do === "share") { const text = `${g.title}\n\n${g.lines.map((l) => l.t).join("\n\n")}`; return navigator.share ? navigator.share({ text }).catch(() => {}) : navigator.clipboard.writeText(text).then(() => toast("Copied. Paste it in a message."), () => toast("I can't copy it on this phone.")); }
    if (g.done || busy) return;
    if (d.do === "again") { stuck = false; return draw(); }
    if (d.do === "add") {
      let t = $("#mine").value.replace(/\s+/g, " ").trim(); if (!t) return toast("Write a sentence first.");
      if (!/[.!?…"”']$/.test(t)) t += "."; g.lines.push({ who: g.now, t: t[0].toUpperCase() + t.slice(1) }); g.turn++; saveIfOpen(g); draw();
    }
  };
  return { draw };
}
