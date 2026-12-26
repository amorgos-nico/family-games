// Run: node mystery/dev/test.js [folder for screenshots]
const { chromium } = require("playwright"), assert = require("assert"), path = require("path"), http = require("http"), fs = require("fs");
const st = require("../story.js"), root = path.join(__dirname, ".."), shots = process.argv[2];

// 1. The mystery. Use only what is public plus what INNOCENT players know, and solve it.
for (let c = 0; c < 4; c++) {
  const inn = [0, 1, 2, 3].filter(r => r !== c), g = { culprit: c, ev: [...inn.slice(0, 2), c, inn[2]] };
  const who = i => `<${i}>`, cards = r => [0, 1, 2].map(a => st.secretCard(g, r, a, who).map(x => x.t).join("\n"));
  const alibi = new Set(), noAlibi = new Set();
  for (const w of inn) {
    assert(cards(w)[1].includes("for the whole blackout")); alibi.add(w);
    assert(cards(w)[0].includes("INNOCENT"));
    const about = (w + 1) % 4; assert(cards(w)[2].includes(`<${about}>`));
    const i = g.ev.indexOf(about), x = st.exhibit(g, i);
    (x.detail === st.ROLES[about].before ? noAlibi : alibi).add(about);
  }
  assert(cards(c)[0].includes("MURDERER") && !cards(c)[1].includes("for the whole blackout"));
  assert.deepEqual([...noAlibi], [c]); assert(!alibi.has(c)); assert.equal(alibi.size, 3);
}
console.log("ok  each of the four murderers can be found from innocent players' cards");

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split(/[?#]/)[0].replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "text/plain" }); r.end(b); }); }).listen(0);
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), errs = [];
  const phone = async (w = 390) => { const c = await b.newContext({ viewport: { width: w, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true }); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", e => errs.push(e.message)); return p; };
  let k = 0;
  const T = async (p, t) => p.getByRole("button", { name: t, exact: typeof t === "string" }).first().click();
  const snap = async (p, n) => { assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "too wide: " + n); if (shots) await p.screenshot({ path: `${shots}/${String(++k).padStart(2, "0")}-${n}.png`, fullPage: true }); };
  const N = ["Robin", "O'Neil <b>x</b>", "Kim", "Wilhelmina-Maria"];
  const setup = async (p, m) => {
    await p.goto(url); await p.waitForTimeout(300); await snap(p, "home"); await T(p, "Start a new game"); await T(p, "Next"); await p.waitForSelector("#toast.show");
    for (let i = 0; i < 4; i++) await p.fill(`[name=n${i}]`, N[i]);
    await p.click("summary"); await p.fill("[name=dish]", "cheese fondue"); await snap(p, "names"); await T(p, "Next"); await snap(p, "mode"); await T(p, m);
  };
  const game = p => p.evaluate(() => JSON.parse(localStorage.getItem("trifle1")));
  const votes = async (p, g, right) => {
    await snap(p, "vote"); await T(p, /Start the vote|Vote on this/);
    const ci = g.deal.indexOf(g.culprit);
    for (let i = 0; i < 4; i++) { await T(p, /let me vote/); const t = right && i !== ci ? ci : (i + 1) % 4 === ci && !right ? (i + 2) % 4 : (i + 1) % 4; await p.click(`.person[data-v="${t}"]`); if (!i) await snap(p, "voting"); await T(p, "That is my vote"); }
    await snap(p, "count"); await T(p, "Who did it?"); await snap(p, "who");
    const txt = await p.innerText("main"); assert(txt.includes(st.ROLES[g.culprit].name)); assert(txt.includes(right ? "The detectives win" : "gets away with it"));
    await T(p, "How could we have known?"); await snap(p, "why"); await T(p, /everybody.s secrets/i); await snap(p, "secrets");
  };
  // 2. One phone, every murderer
  const one = [0, 1, 2, 3].map(async c => {
    const p = await phone(c === 3 ? 320 : 390); await setup(p, "Play with one phone");
    await p.evaluate(c => { const s = JSON.parse(localStorage.getItem("trifle1")), inn = [0, 1, 2, 3].filter(r => r !== c); s.g.culprit = c; s.g.ev = [inn[2], inn[0], c, inn[1]]; localStorage.setItem("trifle1", JSON.stringify(s)); }, c);
    await p.reload(); await T(p, "Carry on with our game");
    for (let a = 0; a < 3; a++) {
      if (!a) assert((await p.innerText("main")).includes("cheese fondue"));
      await snap(p, "story"); await T(p, "Now the secret cards");
      for (let i = 0; i < 4; i++) { if (!i) await snap(p, "pass"); await T(p, /show my card/); assert(!(await p.$("main .paper b"))); await snap(p, "card"); await T(p, "I have read it, hide it"); }
      await snap(p, "talk");
      if (a === 1) { // leave and come back: the game is still there
        const before = await game(p); await T(p, "Pause the game"); assert.equal(await p.evaluate(() => document.querySelector("a").href), new URL("../", url).href); if (!c) await snap(p, "paused"); assert.deepEqual(await game(p), before);
        await p.reload(); await T(p, "Carry on with our game"); await T(p, "Look at my card again"); await T(p, "Kim"); await T(p, "Yes, I am Kim"); await snap(p, "peek"); await T(p, "Hide my cards"); }
      if (a === 2) { await p.click("text=We are stuck"); await T(p, "Another hint"); await T(p, "Another hint"); assert.equal(await p.locator("#hints p").count(), 3); }
      await T(p, /ready/);
    }
    await votes(p, (await game(p)).g, c % 2 === 0); await T(p, "Finish the game"); assert.equal(await game(p), null);
    console.log("ok  one phone, murderer", c);
  });
  // 3. Four phones through the link, at the same time
  const four = (async () => {
  const h = await phone(); await setup(h, "Play with four phones"); await snap(h, "share");
  const link = await h.evaluate(() => linkFor(S.g)), g = (await game(h)).g; await T(h, "Everybody is in");
  for (let i = 0; i < 4; i++) {
    const p = i ? await phone() : h; if (i) await p.goto(link);
    if (i === 1) await snap(p, "whoareyou");
    await p.click(`[data-v="${i}"]`); await p.click(`[data-v="${i}"]`); assert.deepEqual((await game(p)).g, g); if (!i) { await T(p, "Send the link again"); await T(p, "Everybody is in"); }
    for (let a = 0; a < 3; a++) { await T(p, "Now my secret card"); await T(p, "Show my card"); const t = await p.innerText("main"); if (!a) assert.equal(t.includes("MURDERER"), g.deal[i] === g.culprit); await T(p, "I have read it, hide it"); if (a === 1 && i) { await p.goto(link); assert.equal((await game(p)).step, 5); } await T(p, /ready/); }
    if (i) assert((await p.innerText("main")).includes("Put your own phone away"));
  }
  await votes(h, g, true);
  const bad = await phone(); await bad.goto(url + "#g=abc"); await bad.waitForSelector("#toast.show");
  const seen = await bad.evaluate(() => { const c = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) { const g = newGame([], {}); c[g.culprit]++; if (g.ev.indexOf(g.culprit) < 2) throw 1; } return c; });
  assert(Math.min(...seen) > 850); console.log("ok  four phones; murderers dealt evenly", seen);
  })();
  await Promise.all([...one, four]);
  assert.deepEqual(errs, []); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
