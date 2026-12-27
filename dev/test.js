// Plays every game in a browser: node dev/test.js [names of tests] (needs Playwright)
const { chromium, devices } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, ".."), shots = path.join(__dirname, "shots"); fs.mkdirSync(shots, { recursive: true });
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
const srv = http.createServer((q, s) => { const f = path.join(root, q.url.split(/[?#]/)[0].replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": type[path.extname(f)] || "text/plain" }); s.end(f.endsWith("config.js") ? "" : fs.readFileSync(f)); });
const PORT = +process.env.PORT || 8099, U = `http://localhost:${PORT}/`;
const games = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("fg.games") || "[]"));
(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const b = await chromium.launch(), errors = [];
  const phone = async (name, dev, q = "") => {
    const c = await b.newContext({ ...devices[dev], defaultBrowserType: undefined }), p = await c.newPage();
    await p.route(/fonts\.g/, (r) => r.abort());
    p.on("pageerror", (e) => errors.push(name + ": " + e.message));
    await p.addInitScript(() => { navigator.share = async (d) => { window.shared = d; }; });
    await p.goto(U + q);
    p.shot = (n) => p.screenshot({ path: `${shots}/${n}.png` });
    p.wide = async (n) => { const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert(w[0] <= w[1], n + " wider than screen " + w); };
    p.hello = async () => { await p.fill("#name", name); await p.click("form button"); };
    return p;
  };
  const type = async (p, w) => { for (const l of w) await p.tap(`.keys [data-key="${l}"]`); };
  const solveWord = async (p) => { const g = (await games(p))[0]; await type(p, g.answer); await p.tap('[data-key="Enter"]'); };
  // The car park: slide with a finger, tap a square, wait until everything stands still
  const spot = (p, i) => p.evaluate((i) => { const b = document.querySelector("#grid").getBoundingClientRect(); return [b.left + (i % 7 + .5) * b.width / 7, b.top + (Math.floor(i / 7) + .5) * b.height / 8]; }, i);
  const swipe = async (p, i, j) => { const [x, y] = await spot(p, i), [u, v] = await spot(p, j); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(u, v, { steps: 4 }); await p.mouse.up(); };
  const tapCell = async (p, i) => { const [x, y] = await spot(p, i); await p.touchscreen.tap(x, y); };
  const idle = (p) => p.waitForFunction(() => document.querySelector("#grid").getAttribute("aria-busy") !== "true" && !document.querySelector(".shout"), null, { timeout: 15000 });
  const slide = async (p) => { const m = await p.evaluate(() => PARKING.moves(games[0].board)[0]); await swipe(p, ...m); };
  const only = process.argv.slice(2);
  const jobs = {
    async wordleChallenge() {
      const a = await phone("Ada", "iPhone 13"); await a.shot("hello"); await a.hello(); await a.shot("home"); await a.wide("home");
      await a.tap('[data-kind="wordle"]'); await a.tap("#start");
      await type(a, "QQQQQ"); await a.tap('[data-key="Enter"]'); await a.waitForSelector("#toast.on"); assert.equal((await games(a))[0].boards[0].length, 0);
      for (let i = 0; i < 5; i++) await a.tap('[data-key="Backspace"]');
      const other = (await games(a))[0].answer === "CRANE" ? "SLATE" : "CRANE"; await type(a, other); await a.tap('[data-key="Enter"]'); await a.waitForTimeout(100); await a.shot("wordle"); await a.wide("wordle");
      await a.reload(); assert.equal(await a.locator(".board i.g,.board i.y,.board i.n").count(), 5);
      await solveWord(a); await a.waitForSelector("#send"); await a.shot("wordle-end"); await a.tap("#send"); const link = (await a.evaluate(() => shared)).url;
      const c = await phone("Ben", "Pixel 7", link.slice(U.length)); await c.hello(); assert.match(await c.innerText("h1"), /Ada challenges you/); await c.shot("challenge"); await c.tap("#play");
      await solveWord(c); await c.waitForSelector("#send"); assert.match(await c.innerText(".end h1"), /You beat Ada/); await c.tap("#send"); const back = (await c.evaluate(() => shared)).url;
      await a.goto("about:blank"); await a.goto(back); assert.match(await a.innerText("h1"), /Ben beat you/); await a.goto("about:blank"); await a.goto(back);
      assert.equal(await a.evaluate(() => JSON.parse(localStorage["fg.scores"]).length), 3);
      await a.tap("[data-back]"); await a.tap('[data-to="scores"]'); await a.shot("scores"); await a.wide("scores");
      await a.goto("about:blank"); await a.goto(U + "#play=abcdefghijklmnop"); await a.waitForSelector("#toast.on");
    },
    async wordlePass() {
      const p = await phone("Ada", "iPhone SE"); await p.hello(); await p.tap('[data-kind="wordle"]'); await p.tap('[data-v="turns"]'); await p.tap("#start"); await p.waitForSelector("#toast.on");
      await p.fill("#extra", "Ben"); await p.tap("#plus"); await p.shot("setup"); await p.wide("setup"); await p.tap("#start"); await p.shot("wordle-small"); await solveWord(p);
      await p.waitForSelector(".pass"); await p.shot("pass"); await p.tap(".pass button"); await solveWord(p); await p.waitForSelector(".end"); assert.match(await p.innerText(".end h1"), /Ada and Ben share the win/);
    },
    async crosswordSolo() {
      const p = await phone("Ada", "iPhone 13"); await p.hello(); await p.tap('[data-kind="crossword"]'); await p.shot("themes"); await p.wide("themes"); await p.tap('[data-pack="christmas-time"]');
      const g = (await games(p))[0], cells = [...g.p.solution].map((c, i) => [i, c]).filter((x) => x[1] !== ".");
      const w = g.p.words[0]; await type(p, "Q"); await p.tap('[data-tool="check"]'); assert.equal(await p.locator(".cross .wrong").count(), g.p.solution[w.r * g.p.w + w.c] === "Q" ? 0 : 1);
      await p.tap('[data-tool="hint"]'); assert((await p.innerText("#clue")).includes(w.hint)); await p.shot("crossword"); await p.wide("crossword");
      const fits = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight); console.log("crossword overflow iPhone 13:", fits);
      const [i0] = cells.at(-1); await p.locator(`[data-i="${i0}"]`).click(); await p.tap('[data-tool="letter"]');
      for (const [i, c] of cells) { if (i === i0) continue; await p.locator(`[data-i="${i}"]`).click(); await p.locator(`.keys [data-key="${c}"]`).click(); }
      await p.waitForSelector("#send"); await p.shot("crossword-end"); await p.tap("#send"); const link = (await p.evaluate(() => shared)).url;
      const c = await phone("Ben", "Pixel 7", link.slice(U.length)); await c.hello(); await c.tap("#play"); assert.equal((await games(c))[0].p.solution, g.p.solution); await c.shot("crossword-pixel");
    },
    async crosswordTurns() {
      const p = await phone("Ada", "iPhone SE"); await p.hello(); await p.tap('[data-kind="crossword"]'); await p.tap('[data-v="turns"]'); await p.fill("#extra", "Ben"); await p.tap("#plus"); await p.tap('[data-pack="surprise"]');
      const g = (await games(p))[0]; let n = 0;
      while (!(await p.locator(".end").count()) && n++ < 60) {
        const now = (await games(p))[0]; if (!now) break;
        const w = g.p.words.find((w) => Array.from({ length: w.len }, (_, i) => (w.r + (w.dir === "d" ? i : 0)) * g.p.w + w.c + (w.dir === "a" ? i : 0)).some((i) => now.fill[i] === " "));
        const cs = Array.from({ length: w.len }, (_, i) => (w.r + (w.dir === "d" ? i : 0)) * g.p.w + w.c + (w.dir === "a" ? i : 0)), todo = cs.filter((i) => now.fill[i] === " ");
        await p.locator(`[data-i="${todo[0]}"]`).click(); if (!(await p.innerText("#clue")).includes(`${w.n} ${w.dir === "a" ? "across" : "down"}`)) await p.locator(`[data-i="${todo[0]}"]`).click();
        const wrong = n === 1; for (const i of todo) await p.locator(`.keys [data-key="${wrong ? "X" : g.p.solution[i]}"]`).click();
        if (n === 2) await p.shot("crossword-turns"); await p.locator('[data-tool="done"]').click();
        if (wrong) assert.deepEqual((await games(p))[0].points, [0, 0]);
      }
      await p.waitForSelector(".end"); await p.shot("crossword-turns-end");
    },
    async sudokuSolo() {
      const p = await phone("Ada", "iPhone 13"); await p.hello(); await p.tap('[data-kind="sudoku"]'); await p.shot("sudoku-setup"); await p.tap('#level [data-v="2"]'); await p.tap("#start");
      const g = (await games(p))[0], sol = g.p.solution, open = [...g.p.given].map((c, i) => c === " " ? i : -1).filter((i) => i >= 0), cell = (i) => p.locator(`#c [data-i="${i}"]`), put = async (i, n) => { await cell(i).click(); await p.locator(`.numbers [data-key="${n}"]`).click(); };
      await p.wide("sudoku"); console.log("sudoku overflow iPhone 13:", await p.evaluate(() => document.documentElement.scrollHeight - innerHeight));
      await p.tap('[data-tool="notes"]'); await put(open[1], 3); await p.locator('.numbers [data-key="7"]').click(); await put(open[4], 1); assert.deepEqual((await games(p))[0].notes[open[1]], [3, 7]); await p.shot("sudoku-notes"); await p.tap('[data-tool="notes"]');
      const no = sol[open[0]] === "9" ? "1" : "9"; await put(open[0], no); await p.tap('[data-tool="hint"]'); assert.match(await p.innerText("#tip"), /isn't right/); await p.tap('[data-tool="check"]'); assert.equal(await p.locator("#c .wrong").count(), 1); await p.shot("sudoku-wrong");
      await p.locator('#c [data-i="' + open[0] + '"]').click(); await p.tap('[data-key="Backspace"]');
      await p.tap('[data-tool="hint"]'); await p.shot("sudoku-hint"); await p.tap('[data-tool="hint"]'); assert.match(await p.innerText("#tip"), /It goes here/); await p.shot("sudoku-hint2");
      await p.tap('[data-tool="show"]'); const shown = (await games(p))[0].shown; assert.equal(shown.length, 1);
      await p.reload();
      for (const i of open) if (!shown.includes(i)) await put(i, sol[i]);
      await p.waitForSelector("#send"); await p.shot("sudoku-end"); await p.tap("#send"); const link = (await p.evaluate(() => shared)).url;
      const c = await phone("Ben", "Pixel 7", link.slice(U.length)); await c.hello(); assert.match(await c.innerText(".pad p"), /Hard sudoku/); await c.tap("#play"); assert.equal((await games(c))[0].p.given, g.p.given); await c.shot("sudoku-pixel");
    },
    async sudokuTurns() {
      const p = await phone("Ada", "iPhone SE"); await p.hello(); await p.tap('[data-kind="sudoku"]'); await p.tap('[data-v="turns"]'); await p.fill("#extra", "Ben"); await p.tap("#plus"); await p.tap("#start");
      const g = (await games(p))[0], sol = g.p.solution, open = [...g.p.given].map((c, i) => c === " " ? i : -1).filter((i) => i >= 0); await p.wide("sudoku small");
      console.log("sudoku overflow iPhone SE:", await p.evaluate(() => document.documentElement.scrollHeight - innerHeight));
      const go = async (i, n) => { await p.locator(`#c [data-i="${i}"]`).click(); await p.locator(`.numbers [data-key="${n}"]`).click(); await p.locator('[data-tool="done"]').click(); };
      await go(open[0], sol[open[0]] === "9" ? 1 : 9); let s = (await games(p))[0]; assert.deepEqual([s.points, s.now, s.fill], [[0, 0], 1, g.p.given]); await p.tap('[data-tool="hint"]'); await p.shot("sudoku-turns");
      for (const i of open) await go(i, sol[i]);
      await p.waitForSelector(".end"); await p.shot("sudoku-turns-end"); await p.tap(".end [data-back]"); await p.tap('[data-to="scores"]'); await p.shot("scores-small"); await p.wide("scores small");
    },
    async familyQuiz() {
      const p = await phone("Ada", "iPhone SE"); await p.hello(); await p.tap('[data-kind="quiz"]'); await p.tap("#start"); await p.waitForSelector("#toast.on");
      for (const n of ["Ben", "Cas"]) { await p.fill("#extra", n); await p.tap("#plus"); } await p.shot("quiz-setup"); await p.wide("quiz setup"); await p.tap('#count [data-v="2"]'); await p.tap("#start");
      for (const n of ["Ada", "Ben", "Cas"]) {
        assert.match(await p.innerText(".pass h1"), new RegExp(n)); await p.tap(".pass button"); await p.tap('[data-do="swap"]');
        if (n === "Ada") { await p.shot("quiz-ask"); await p.tap('[data-do="save"]'); await p.waitForSelector("#toast.on"); await p.reload(); await p.tap(".pass button"); }
        await p.fill("#ans", "yellow <b>bananas</b>."); await p.tap('[data-do="save"]');
        if (n === "Ben") { await p.tap('[data-do="own"]'); await p.fill("#own", "Where did I lose my shoes"); await p.fill("#ans", "On the beach"); await p.fill("#w1", "On a train"); await p.fill("#w2", "At school"); await p.shot("quiz-own"); } else await p.fill("#ans", "Purple grapes");
        await p.tap('[data-do="save"]');
      }
      assert.match(await p.innerText(".pass h1"), /Now the quiz/); await p.tap(".pass button");
      let own = 0, points = [0, 0, 0];
      for (let r = 0; r < 6; r++) {
        const g = (await games(p))[0], t = g.rounds[r]; assert.equal(new Set(t.opts).size, t.opts.length); assert(t.opts.length >= 3); if (/shoes\?$/.test(t.q)) own++; assert(!/\{|\byour?\b/.test(t.q), t.q);
        const right = t.opts.indexOf(t.right); const first = await p.innerText(".say");
        for (let k = 0; k < 2; k++) await p.locator(`[data-o="${k ? (right + 1) % t.opts.length : right}"]`).tap();
        points[["Ada", "Ben", "Cas"].findIndex((n) => first.startsWith(n))]++;
        if (!r) { await p.shot("quiz-guess"); await p.reload(); } await p.tap('[data-do="open"]'); await p.wide("quiz"); if (!r) await p.shot("quiz-answer");
        assert.deepEqual((await games(p))[0].points, points); await p.tap('[data-do="on"]');
      }
      assert.equal(own, 1); await p.waitForSelector(".end"); await p.shot("quiz-end"); await p.tap(".end [data-back]"); await p.shot("home-small"); await p.tap('[data-to="scores"]'); await p.wide("scores");
    },
    // Nothing anyone typed may get lost: not by going back, a refresh, a second window or a phone that was closed.
    async keepsAnswers() {
      const p = await phone("Ada", "Pixel 7"); await p.hello(); const old = await p.context().newPage(); await old.goto(U); await old.waitForSelector(".tiles");
      const given = async () => (await games(p)).filter((g) => g.kind === "quiz").flatMap((g) => g.asks.flat()).filter((a) => a.a).length;
      const answer = async (x) => { if (await p.locator(".pass button").count()) await p.tap(".pass button"); await p.fill("#ans", x); await p.tap('[data-do="save"]'); };
      await p.tap('[data-kind="quiz"]'); for (const n of ["Ben", "Cas"]) { await p.fill("#extra", n); await p.tap("#plus"); } await p.tap("#start");
      for (let i = 0; i < 4; i++) await answer("Thing " + i);
      await p.fill("#ans", "Half a"); await p.goBack(); await p.waitForSelector("#toast.on"); assert.match(await p.innerText("#toast"), /saved/); await p.shot("saved");
      await p.tap('[data-kind="quiz"]'); await p.shot("still-open"); await p.wide("still open"); await p.tap('dialog [value="yes"]'); assert.match(await p.innerText(".pass h1"), /Ben/); await p.tap(".pass button"); assert.equal(await p.inputValue("#ans"), "Half a");
      await p.fill("#ans", "Half an ans"); await p.reload(); await p.tap(".pass button"); assert.equal(await p.inputValue("#ans"), "Half an ans"); assert.equal(await given(), 4);
      await old.tap('[data-kind="wordle"]'); await old.tap("#start"); assert.equal(await given(), 4); assert.equal((await games(p)).length, 2);
      await answer("Thing 4"); assert.equal((await games(p)).length, 2); await old.tap("[data-back]"); assert.equal(await old.locator("[data-game]").count(), 2);
      // The same quiz in both windows: the one that is behind takes over the answers of the other.
      const id = (await games(p)).find((g) => g.kind === "quiz").id; await old.tap(`[data-game="${id}"]`); await old.waitForSelector(".pass"); await answer("Thing 5"); await old.waitForFunction(() => /Cas/.test(document.querySelector(".pass h1")?.textContent)); assert.equal(await given(), 6);
      // A window that slept through it all and wakes up with old news
      await old.evaluate(() => { const g = games.find((x) => x.kind === "quiz"); g.rev = 0; g.now = 0; g.asks.flat().forEach((a) => delete a.a); playing = g; saveGames(); }); assert.equal(await given(), 6);
      await p.close(); await old.close(); const n = await old.context().newPage().catch(() => null) ?? await p.context().newPage(); await n.goto(U); assert.equal(await n.locator("[data-game]").count(), 2);
      // Removed in one window stays removed in the other, also when a phone has more games than fit on the screen
      const m = await n.context().newPage(); await m.goto(U); await n.tap(`[data-remove="${id}"]`); await n.tap('dialog [value="yes"]'); await m.waitForFunction(() => document.querySelectorAll("[data-game]").length === 1); await m.tap('[data-kind="sudoku"]'); await m.tap("#start"); assert(!(await games(m)).some((g) => g.id === id));
      await m.evaluate(() => { games.push(...Array.from({ length: 5 }, (_, i) => ({ ...games.at(-1), id: "x" + i }))); saveGames(); }); await m.tap("[data-back]"); assert.equal(await m.locator("[data-game]").count(), 4); await m.tap("[data-all]"); assert.equal(await m.locator("[data-game]").count(), 7);
    },
    async knowEachOther() {
      const p = await phone("Ada", "iPhone 13"); await p.hello(); await p.tap('[data-kind="know"]'); await p.fill("#extra", "Ben"); await p.tap("#plus"); await p.tap('#count [data-v="5"]'); await p.tap("#start");
      for (const who of [0, 1]) { await p.tap(".pass button"); for (let i = 0; i < 5; i++) { if (!i) { await p.tap('[data-do="next"]'); assert.equal((await games(p))[0].step, 0); } await p.tap(`[data-k="mine"][data-o="0"]`); await p.tap(`[data-k="guess"][data-o="${who && i < 2 ? 1 : 0}"]`); if (!i && !who) await p.shot("know"); await p.tap('[data-do="next"]'); } }
      await p.tap(".pass button"); await p.shot("know-reveal"); for (let i = 0; i < 5; i++) await p.tap('[data-do="on"]');
      await p.waitForSelector(".end"); assert.match(await p.innerText(".end h1"), /Ada wins/); assert.match(await p.innerText("#q h2"), /8 out of 10/); await p.shot("know-end"); await p.wide("know");
    },
    async familyPhotos() {
      const p = await phone("Ada", "iPhone 13"); await p.hello(); await p.evaluate(() => scrollTo(0, 9999)); await p.shot("home-below"); await p.wide("home");
      await p.tap('[data-kind="baby"]'); await p.fill("#extra", "Ben"); await p.tap("#plus"); await p.tap("#start"); await p.waitForSelector("#toast.on"); assert.equal((await games(p)).length, 0);
      await p.tap("#add"); const jpgs = await p.evaluate(() => ["teal", "tomato", "gold"].map((k) => { const c = document.createElement("canvas"); c.width = 600; c.height = 400; const x = c.getContext("2d"); x.fillStyle = k; x.fillRect(0, 0, 600, 400); x.fillStyle = "#fff"; x.fillRect(200, 100, 90, 200); return c.toDataURL("image/jpeg").split(",")[1]; }));
      await p.setInputFiles("#file", jpgs.map((j, n) => ({ name: n + ".jpg", mimeType: "image/jpeg", buffer: Buffer.from(j, "base64") }))); await p.waitForFunction(() => document.querySelectorAll(".album img").length === 3);
      for (const [i, who, place, year] of [[0, "Ben", "Lake <Garda>", "1975"], [1, "Cas", "Whitby", "1984"], [2, "", "Bath", "3000"]]) { await p.locator(".open-photo").nth(i).tap(); await p.fill("#f-baby", who); await p.fill("#f-place", place); await p.fill("#f-year", year); if (!i) await p.shot("photo-edit"); await p.tap('dialog [value="yes"]'); await p.waitForFunction(([i, w]) => document.querySelectorAll(".open-photo span")[i].textContent === (w || "Who is it?"), [i, who]); }
      await p.shot("photos-baby"); await p.tap("[data-back]"); await p.tap('[data-kind="baby"]'); await p.fill("#extra", "Dee"); await p.tap("#plus"); await p.tap('#people [data-p="Ben"]'); await p.tap("#start"); await p.waitForSelector(".shot");
      for (let r = 0; r < 2; r++) { const t = (await games(p))[0].rounds[r], right = t.opts.indexOf(t.right); await p.waitForFunction(() => document.querySelector(".shot").naturalWidth > 0); if (!r) await p.shot("baby"); for (let k = 0; !(await p.locator('[data-do="open"]').count()) && k < 5; k++) await p.locator(`[data-o="${(right + k) % t.opts.length}"]`).tap(); await p.tap('[data-do="open"]'); if (!r) await p.shot("baby-answer"); await p.tap('[data-do="on"]'); }
      await p.waitForSelector(".end"); await p.tap(".end [data-back]");
      await p.tap('[data-kind="where"]'); await p.shot("where-setup"); await p.fill("#extra", "Ben"); await p.tap("#plus"); await p.tap("#start");
      await p.waitForTimeout(5600); assert((await games(p)).length === 1); assert.equal(await p.locator(".puzzle .off").count(), 3); await p.shot("where");
      await p.tap('[data-p="1"]'); await p.shot("where-buzz"); await p.tap('[data-do="no"]'); assert(await p.locator('[data-p="1"]').isDisabled()); await p.tap('[data-p="0"]'); await p.tap('[data-do="yes"]'); assert.deepEqual((await games(p))[0].points, [3, 0]); await p.waitForTimeout(600); await p.shot("where-answer"); await p.tap('[data-do="on"]');
      for (let i = 0; i < 2; i++) { await p.tap('[data-do="open"]'); await p.tap('[data-do="on"]'); } await p.waitForSelector(".end"); assert.match(await p.innerText(".end h1"), /Ada wins/); await p.wide("where"); await p.tap(".end [data-back]");
      await p.tap('[data-kind="timeline"]'); await p.tap("#add"); await p.fill("#what", "Our wedding"); await p.fill("#when", "75"); await p.tap("#addevent"); await p.waitForSelector("#toast.on"); await p.fill("#when", "1975"); await p.tap("#addevent"); await p.shot("events"); await p.wide("events"); await p.tap("[data-back]");
      await p.tap('[data-kind="timeline"]'); await p.tap("#start"); await p.waitForSelector(".slot"); let g0 = (await games(p))[0]; const every = [...g0.deck, ...g0.line]; assert.equal(every.length, 8); assert.equal(every.filter((c) => c.photo != null).length, 2); assert(every.some((c) => c.t === "Our wedding"));
      for (let i = 0; i < 7; i++) { const g = (await games(p))[0], c = g.deck[0]; let s = g.line.filter((x) => x.y <= c.y).length; if (i === 1) s = s ? 0 : g.line.length; await p.locator(`[data-s="${s}"]`).tap(); if (i === 3) { await p.waitForTimeout(500); await p.shot("timeline"); } if (i < 6) { const y = (await games(p))[0].line.map((x) => x.y); assert.deepEqual(y, [...y].sort()); } }
      await p.waitForSelector(".end"); assert.equal(await p.locator("#send").count(), 0); assert.match(await p.innerText(".end p"), /[67] of 7 right/); await p.waitForTimeout(500); await p.shot("timeline-end"); await p.wide("timeline");
    },
    async ourCrossword() {
      const p = await phone("Ada", "iPhone SE"); await p.hello(); await p.tap('[data-kind="own"]'); assert(await p.locator("#sendown").isDisabled());
      for (const [w, c] of [["Biscuit", "The dog that ate the cake"], ["Cornwall", "Where we lost the tent"], ["Teapot", "Never without <b>it</b>"], ["Lasagne", "Every birthday, without fail"], ["Scooter", "Our first way to get around"], ["Été", "Summer, in French"], ["Allotment", "Where the marrows won"]]) { await p.fill("#word", w); await p.fill("#clue2", c); await p.tap("#addword"); }
      await p.tap('[data-edit="0"]'); await p.fill("#clue2", "The dog who ate the wedding cake"); await p.tap("#addword"); await p.locator("#fit").scrollIntoViewIfNeeded(); await p.shot("own"); await p.wide("own"); await p.tap("#sendown"); const link = (await p.evaluate(() => shared)).url; console.log("own link length", link.length);
      const c = await phone("Ben", "Pixel 7", link.slice(U.length)); await c.hello(); assert.match(await c.innerText("h1"), /Ada made a crossword for you/); await c.shot("own-gift"); await c.tap("#play"); await c.waitForSelector(".cross"); await c.shot("own-play");
      const g = (await games(c))[0]; assert(g.p.words.length >= 5); assert(g.p.words.some((w) => w.clue === "The dog who ate the wedding cake")); await c.reload();
      for (const [i, l] of [...g.p.solution].entries()) if (l !== ".") { await c.locator(`[data-i="${i}"]`).click(); await c.locator(`.keys [data-key="${l}"]`).click(); }
      await c.waitForSelector("#send"); await c.tap("#send"); const back = (await c.evaluate(() => shared)).url;
      await p.goto("about:blank"); await p.goto(back); assert.match(await p.innerText("h1"), /Ben challenges you/); await p.tap("#play"); await p.waitForSelector(".cross"); assert.equal((await games(p))[0].p.solution, g.p.solution);
      await p.tap("[data-back]"); await p.tap('[data-kind="own"]'); await p.tap("#playown"); await p.tap('[data-v="turns"]'); await p.fill("#extra", "Cas"); await p.tap("#plus"); await p.tap("#start"); await p.waitForSelector(".cross"); assert.equal((await games(p))[0].players.length, 2);
    },
    async mystery() {
      const p = await phone("Ada", "iPhone 13"); await p.hello(); await p.locator('[data-kind="mystery"]').scrollIntoViewIfNeeded(); await p.shot("home-family"); await p.tap('[data-kind="mystery"]'); await p.waitForURL(/\/mystery\/$/); await p.waitForLoadState(); assert((await p.innerText("body")).trim().length > 20);
      await p.goBack(); await p.waitForSelector(".tiles");
    },
    async walkingBingo() {
      const p = await phone("Ada", "iPhone SE", "?season=winter"); await p.hello(); await p.tap('[data-kind="bingo"]'); await p.shot("bingo-setup"); await p.tap('#place [data-v="2"]'); await p.tap("#start"); await p.waitForSelector(".bingo");
      assert.equal(new Set((await games(p))[0].cards.map((c) => c.t)).size, 9); for (const i of [0, 4, 8]) await p.locator(`.bingo [data-i="${i}"]`).tap(); assert.equal(await p.locator(".bingo .win").count(), 3); await p.shot("bingo"); await p.wide("bingo");
      await p.reload(); assert.equal(await p.locator(".bingo .win").count(), 3); await p.tap("#fin button"); await p.tap('dialog [value="yes"]'); await p.waitForSelector(".end"); assert.match(await p.innerText(".end h1"), /Bingo/); assert.equal(await p.locator("#send").count(), 0);
    },
    async parkLevel() {
      const p = await phone("Ada", "iPhone SE"); await p.hello(); await p.tap('[data-kind="park"]'); await p.shot("park-hub-small"); await p.wide("park"); await p.tap("#level"); await p.waitForSelector(".tile-car"); await p.shot("park-level"); await p.wide("park level");
      assert.equal(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight), true, "the car park fits the screen");
      await slide(p); assert.equal(await p.evaluate(() => games[0].turn), 1); await idle(p);
      // a slide without a match goes back and costs nothing
      const no = await p.evaluate(() => { const b = games[0].board, ok = new Set(PARKING.moves(b).map(String)); for (let i = 0; i < 56; i++) if (i % 7 < 6 && !ok.has(String([i, i + 1]))) return i; }); await swipe(p, no, no + 1); await p.waitForTimeout(600); assert.equal(await p.evaluate(() => games[0].turn), 1);
      // every bonus, one by one
      for (const v of [10, 11, 12, 13, 14, 15]) { await p.evaluate((v) => { const g = games[0]; g.board[24] = v; g.left = 9; g.goal.forEach((x) => { x[1] = 90; }); saveGames(); }, v); await p.reload(); await p.waitForSelector(".tile-car.bonus"); await tapCell(p, 24); await p.waitForSelector(".shout"); await p.waitForTimeout(150); await p.shot("park-bonus-" + v); await idle(p); assert.equal(await p.evaluate(() => [...document.querySelectorAll(".tile-car:not(.off)")].length), 56); assert(await p.evaluate(() => games[0].left) < 9); }
      // out of moves, five more, and won
      await p.evaluate(() => { games[0].left = 0; saveGames(); }); await p.reload(); await p.waitForSelector("#more5"); await p.shot("park-lost"); await p.tap("#more5"); assert.match(await p.innerText("#goals"), /5/);
      await p.evaluate(() => { games[0].goal.forEach((x) => { x[1] = 0; }); saveGames(); }); await p.reload(); await p.waitForSelector("#next"); await p.shot("park-won"); await p.wide("park won"); await p.tap("#next"); await p.waitForSelector(".tile-car"); assert.equal(await p.evaluate(() => store.get("park").level + games[0].count), 4);
      await p.evaluate(() => begin({ kind: "park", count: 6, seed: 5, players: [me] })); await p.waitForSelector(".bay.snow"); await p.waitForTimeout(200); await p.shot("park-snow"); assert.equal(await p.evaluate(() => games.filter((g) => g.kind === "park").length), 1);
      await p.tap("[data-back]"); assert.match(await p.innerText(".open"), /level 6/);
    },
    async parkDuel() {
      const a = await phone("Ada", "iPhone 13"); await a.hello(); await a.tap('[data-kind="park"]'); await a.tap("#duel"); await a.shot("park-setup"); await a.tap("#start"); await a.waitForSelector(".tile-car"); const seed = await a.evaluate(() => [games[0].seed, games[0].board.join()]);
      for (let i = 0; i < 20; i++) { if (i === 3) await a.shot("park-play"); await slide(a); await idle(a); } await a.waitForSelector("#send"); await a.shot("park-end"); const mine = await a.evaluate(() => scores[0].detail); await a.tap("#send"); const link = (await a.evaluate(() => shared)).url;
      const c = await phone("Ben", "Pixel 7", link.slice(U.length)); await c.hello(); assert((await c.innerText(".pad")).includes(mine)); await c.shot("park-challenge"); await c.tap("#play"); await c.waitForSelector(".tile-car"); assert.deepEqual(await c.evaluate(() => [games[0].seed, games[0].board.join()]), seed); assert.equal(await c.evaluate(() => games[0].goal), null);
      await c.evaluate(() => { games[0].points = 99999; games[0].left = 0; saveGames(); }); await c.reload(); await c.waitForSelector("#send"); assert.match(await c.innerText(".end h1"), /You beat Ada/); await c.tap("#send"); const back = (await c.evaluate(() => shared)).url;
      await a.goto("about:blank"); await a.goto(back); assert.match(await a.innerText("h1"), /Ben beat you/);
      await a.tap("[data-back]"); await a.tap('[data-kind="park"]'); await a.tap("#duel"); await a.fill("#extra", "Ben"); await a.tap("#plus"); await a.tap("#start"); await a.waitForSelector(".tile-car"); const first = await a.evaluate(() => games[0].board.join());
      await a.evaluate(() => { games[0].points = 500; games[0].left = 0; saveGames(); }); await a.reload(); await a.waitForSelector(".pass"); await a.tap(".pass button"); assert.equal(await a.evaluate(() => games[0].board.join()), first);
      await a.evaluate(() => { games[0].points = 700; games[0].left = 0; saveGames(); }); await a.reload(); await a.waitForSelector(".end"); assert.match(await a.innerText(".end h1"), /Ben wins/); await a.tap("[data-back]"); await a.tap('[data-to="scores"]'); await a.wide("scores with park");
    },
    async memory() {
      const p = await phone("Ada", "iPhone 13"); await p.hello(); await p.tap('[data-to="photos"]');
      const jpg = await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 900; c.height = 600; const x = c.getContext("2d"); x.fillStyle = "teal"; x.fillRect(0, 0, 900, 600); return c.toDataURL("image/jpeg").split(",")[1]; });
      await p.setInputFiles("#file", ["1", "2"].map((n) => ({ name: n + ".jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpg, "base64") }))); await p.waitForFunction(() => document.querySelectorAll(".album img").length === 2); await p.shot("photos");
      await p.tap("[data-back]"); await p.tap('[data-kind="memory"]'); await p.tap('[data-v="turns"]'); await p.fill("#extra", "Ben"); await p.tap("#plus"); await p.tap("#start"); await p.waitForSelector(".card");
      const g = (await games(p))[0]; assert.equal(g.cards.filter((c) => c[0] === "p").length, 4);
      const j = g.cards.findIndex((c) => c !== g.cards[0]); await p.locator(".card").nth(0).tap(); await p.locator(".card").nth(j).tap(); await p.waitForTimeout(300); await p.shot("memory"); await p.waitForFunction(() => document.querySelector(".turn").textContent.startsWith("Ben"), null, { timeout: 4000 });
      for (const f of new Set(g.cards)) for (let i = 0; i < g.cards.length; i++) if (g.cards[i] === f) await p.locator(".card").nth(i).tap();
      await p.waitForSelector(".end"); assert.match(await p.innerText(".end h1"), /Ben wins/); await p.shot("memory-end"); await p.wide("memory");
    },
    async seasons() { for (const s of ["winter", "spring", "summer", "autumn"]) { const p = await phone("Ada", "iPhone 13", "?season=" + s); await p.hello(); await p.shot("home-" + s); await p.context().close(); } },
  };
  const out = await Promise.allSettled(Object.entries(jobs).filter(([n]) => !only.length || only.includes(n)).map(async ([n, f]) => { try { await f(); console.log("ok  ", n); } catch (e) { console.log("FAIL", n, e.message.slice(0, 600)); throw e; } }));
  console.log("page errors:", errors); await b.close(); srv.close(); process.exit(out.some((o) => o.status === "rejected") || errors.length ? 1 : 0);
})();
