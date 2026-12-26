// Plays every game in a browser: node dev/test.js (needs Playwright)
const { chromium, devices } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, ".."), shots = path.join(__dirname, "shots"); fs.mkdirSync(shots, { recursive: true });
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
const srv = http.createServer((q, s) => { const f = path.join(root, q.url.split(/[?#]/)[0].replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": type[path.extname(f)] || "text/plain" }); s.end(fs.readFileSync(f)); });
const U = "http://localhost:8099/";
const games = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("fg.games") || "[]"));
(async () => {
  await new Promise((r) => srv.listen(8099, r));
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
  const jobs = {
    async wordleChallenge() {
      const a = await phone("Ada", "iPhone 13"); await a.shot("hello"); await a.hello(); await a.shot("home"); await a.wide("home");
      await a.tap('[data-kind="wordle"]'); await a.tap("#start");
      await type(a, "QQQQQ"); await a.tap('[data-key="Enter"]'); await a.waitForSelector("#toast.on"); assert.equal((await games(a))[0].boards[0].length, 0);
      for (let i = 0; i < 5; i++) await a.tap('[data-key="Backspace"]');
      const other = (await games(a))[0].answer === "CRANE" ? "SLATE" : "CRANE"; await type(a, other); await a.tap('[data-key="Enter"]'); await a.waitForTimeout(100); await a.shot("wordle"); await a.wide("wordle");
      await a.reload(); await a.tap("[data-game]"); assert.equal(await a.locator(".board i.g,.board i.y,.board i.n").count(), 5);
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
      await p.reload(); await p.tap("[data-game]");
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
        if (n === "Ada") { await p.shot("quiz-ask"); await p.tap('[data-do="save"]'); await p.waitForSelector("#toast.on"); await p.reload(); await p.tap("[data-game]"); await p.tap(".pass button"); }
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
        if (!r) { await p.shot("quiz-guess"); await p.reload(); await p.tap("[data-game]"); } await p.tap('[data-do="open"]'); await p.wide("quiz"); if (!r) await p.shot("quiz-answer");
        assert.deepEqual((await games(p))[0].points, points); await p.tap('[data-do="on"]');
      }
      assert.equal(own, 1); await p.waitForSelector(".end"); await p.shot("quiz-end"); await p.tap(".end [data-back]"); await p.shot("home-small"); await p.tap('[data-to="scores"]'); await p.wide("scores");
    },
    async knowEachOther() {
      const p = await phone("Ada", "iPhone 13"); await p.hello(); await p.evaluate(() => scrollTo(0, 9999)); await p.shot("home-below"); await p.tap('[data-kind="know"]'); await p.fill("#extra", "Ben"); await p.tap("#plus"); await p.tap('#count [data-v="5"]'); await p.tap("#start");
      for (const who of [0, 1]) { await p.tap(".pass button"); for (let i = 0; i < 5; i++) { if (!i) { await p.tap('[data-do="next"]'); assert.equal((await games(p))[0].step, 0); } await p.tap(`[data-k="mine"][data-o="0"]`); await p.tap(`[data-k="guess"][data-o="${who && i < 2 ? 1 : 0}"]`); if (!i && !who) await p.shot("know"); await p.tap('[data-do="next"]'); } }
      await p.tap(".pass button"); await p.shot("know-reveal"); for (let i = 0; i < 5; i++) await p.tap('[data-do="on"]');
      await p.waitForSelector(".end"); assert.match(await p.innerText(".end h1"), /Ada wins/); assert.match(await p.innerText("#q h2"), /8 out of 10/); await p.shot("know-end"); await p.wide("know");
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
  const out = await Promise.allSettled(Object.entries(jobs).map(async ([n, f]) => { try { await f(); console.log("ok  ", n); } catch (e) { console.log("FAIL", n, e.message.slice(0, 600)); throw e; } }));
  console.log("page errors:", errors); await b.close(); srv.close(); process.exit(out.some((o) => o.status === "rejected") || errors.length ? 1 : 0);
})();
