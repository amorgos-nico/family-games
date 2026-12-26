// Tries the front door (invite.js) with a made-up family code: node dev/invite-test.js (needs Playwright)
const { chromium, devices } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"), crypto = require("crypto");
const root = path.join(__dirname, ".."), shots = path.join(__dirname, "shots"); fs.mkdirSync(shots, { recursive: true });
const read = (f) => fs.readFileSync(path.join(root, f), "utf8"), CODE = "tiger-maple-stone-cloud-ember-royal", plain = CODE.replace(/-/g, "");
const newest = fs.readdirSync(path.join(root, "supabase/migrations")).filter((f) => f.endsWith("_family_code.sql")).sort().at(-1);
assert.equal(/FAMILY_PRINT = "(\w+)"/.exec(read("config.js"))[1], /'([0-9a-f]{64})'/.exec(read("supabase/migrations/" + newest))[1], "config.js and the newest family code differ");
const print = crypto.createHash("sha256").update("family:" + plain).digest("hex");
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
let server = "up";
const srv = http.createServer((q, s) => {
  if (q.url === "/album") { if (server === "down") return q.socket.destroy(); s.writeHead(server === "no" ? 403 : 200, { "Content-Type": "application/json" }); return s.end(server === "no" ? '{"error":"no","code":true}' : '{"ids":[]}'); }
  const f = path.join(root, q.url.split(/[?#]/)[0].replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": type[path.extname(f)] || "text/plain" }); s.end(f.endsWith("config.js") ? `window.ALBUM_URL="/album";window.FAMILY_PRINT="${print}";` : fs.readFileSync(f)); });
(async () => {
  await new Promise((r) => srv.listen(8096, r));
  const U = "http://localhost:8096/", b = await chromium.launch(), errors = []; let bad = 0;
  const phone = async (url, seed) => { const c = await b.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined }); if (seed) { const s = await c.newPage(); await s.goto(U + "icon.png"); await s.evaluate((o) => { for (const k in o) localStorage.setItem(k, JSON.stringify(o[k])); }, seed); await s.close(); }
    const p = await c.newPage(); p.setDefaultTimeout(6000); await p.route(/fonts\.g/, (r) => r.abort()); p.on("pageerror", (e) => errors.push(e.message)); await p.goto(url); return p; };
  const shut = async (p) => { await p.waitForSelector("#invite"); assert.equal((await p.innerText("#app")).trim(), ""); };
  const paste = async (p, t) => { await p.fill("#invitation", t); await p.click("#invite button"); };
  const opened = async (p, sel) => { await p.waitForSelector(sel); assert.equal(await p.$("#invite"), null); };
  try {
    // A stranger gets nowhere, a wrong link says so, the right one opens, also pasted as part of a message
    let p = await phone(U); await shut(p); assert(!/still here/.test(await p.innerText("#invite"))); await p.screenshot({ path: shots + "/invite.png" });
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await paste(p, "hello"); await p.waitForFunction(() => /isn't the invitation/.test(document.querySelector("#invite .no").textContent)); await shut(p); await p.screenshot({ path: shots + "/invite-wrong.png" });
    await paste(p, `Come and play! ${U}#family=${CODE} See you soon`); await opened(p, "#name");
    assert(p.url().endsWith("#family=" + plain)); // so that the home screen takes it along
    await p.fill("#name", "Ada"); await p.click("form button"); await p.waitForSelector(".tiles"); assert.match(await p.innerText(".foot"), /Family photos/);
    await p.evaluate(() => { navigator.share = async (d) => { window.shared = d; }; }); await p.tap("[data-more]"); await p.screenshot({ path: shots + "/invite-more.png" }); await p.tap("#invite-someone"); await p.waitForFunction(() => window.shared); assert.equal((await p.evaluate(() => shared)).url, U + "#family=" + plain);
    await p.reload(); await opened(p, ".tiles");
    const L = U + "#family=" + CODE, good = [L, `  ${L}  `, L + ".", `Tap this: ${L} bye`, `You're invited!\n${L}\nOn an iPhone: open it in Safari.`, L + "On an iPhone", L.replace("stone-", "stone-\n"), L.replace("#", "%23"), L.replace("#", "%23").replace("=", "%3D"), L.replace("#", "%2523"), L.toUpperCase(), CODE, plain, `The code is ${CODE}. Enjoy`, L.replace(/-/g, "\u2011"), `<${L}>`, `[link](${L})`, U + "?x=1#family=" + CODE];
    for (const t of good) { const q = await phone(U); await shut(q); await paste(q, t); await opened(q, "#name").catch(() => assert.fail("refused: " + t)); await q.context().close(); }
    for (const [t, say] of [[U, /invitation is missing/], [U + "meals/", /invitation is missing/], [L.slice(0, -3), /Copy the whole link again/], [U + "#family=aaaa-bbbb-cccc-dddd-eeee", /ask for the new one/], ["", /Paste the invitation/], ["hello", /isn't the invitation/]]) { const q = await phone(U); await paste(q, t); await q.waitForFunction((r) => new RegExp(r).test(document.querySelector("#invite .no").textContent), say.source); if (t === U) await q.screenshot({ path: shots + "/invite-plain.png" }); await q.context().close(); }
    for (const h of [CODE + "%20bye", CODE + "."]) { const q = await phone(U + "#family=" + h); await opened(q, "#name"); assert(q.url().endsWith("=" + plain)); await q.context().close(); }
    console.log("ok   door, wrong link, pasted message");

    // The same phone is in everywhere; the home screen app starts empty but with the same address
    await p.goto(U + "meals/"); await opened(p, "text=I plan the meals"); await p.goto(U + "mystery/"); await opened(p, "text=Start a new game");
    p = await phone(U + "#family=" + plain); await opened(p, "#name"); p = await phone(U + "#family=" + CODE); await opened(p, "#name"); assert(p.url().endsWith(plain));
    p = await phone(U + "#family=old-old-old-old-old-old"); await shut(p); assert.match(await p.innerText("#invite .no"), /any more/);
    await p.evaluate((h) => { location.hash = h; }, "#family=" + CODE); await opened(p, "#name"); console.log("ok   link, home screen, old link");

    // The planner and the mystery on their own
    p = await phone(U + "meals/"); await shut(p); await p.screenshot({ path: shots + "/invite-meals.png" }); await paste(p, U + "#family=" + CODE); await opened(p, "text=I plan the meals");
    p = await phone(U + "mystery/#family=" + CODE); await opened(p, "text=Start a new game"); console.log("ok   planner and mystery");

    // Somebody who already played keeps everything, with and without the code
    const had = { "fg.me": "Ben", "fg.people": ["Ben"], "fg.scores": [{ at: 1, name: "Ben", kind: "wordle", detail: "in 3", won: true }] };
    p = await phone(U, had); await shut(p); assert.match(await p.innerText("#invite"), /still here/); await paste(p, CODE); await opened(p, ".tiles"); assert.match(await p.innerText("h1"), /Ben/); assert.equal(await p.evaluate(() => scores.length), 1);
    p = await phone(U, { ...had, "fg.code": plain }); await opened(p, ".tiles");
    p = await phone(U + "meals/", { "meals.v1": { v: 1, role: "cook", me: "Sue", people: 4, plan: { "2099-01-01": "x" } } }); await shut(p); await paste(p, CODE); await p.waitForFunction(() => !document.querySelector("#invite")); assert.equal(await p.evaluate(() => S.me + S.people), "Sue4"); console.log("ok   nothing is lost");

    // Links that people send each other survive the door
    const sender = await phone(U, { ...had, "fg.code": plain }), link = await sender.evaluate(() => makeLink({ kind: "wordle", seed: 5, players: ["Ben"], score: 3, id: "abc" }));
    assert(!link.includes("family"));
    p = await phone(link, { ...had, "fg.code": plain }); await p.waitForSelector("#play"); p = await phone(link, had); await shut(p); await paste(p, CODE); await p.waitForSelector("#play");
    await sender.goto(U + "mystery/"); const g = await sender.evaluate(() => linkFor({ id: "t1", names: ["A", "B", "C", "D"], culprit: 1, ev: [0, 2, 1, 3], dish: "pie" })).catch(() => "");
    if (g) { p = await phone(g, { "fg.code": plain }); await p.waitForFunction(() => !location.hash); assert.equal(await p.$("#invite"), null); }
    console.log("ok   links");

    // The server asleep or confused: who is in, stays in; a new guest can still come in
    for (server of ["down", "no"]) { p = await phone(U, { ...had, "fg.code": plain }); await opened(p, ".tiles"); await p.waitForTimeout(400); await p.reload(); await opened(p, ".tiles"); await p.tap('[data-kind="wordle"]'); await p.waitForSelector("#start"); p = await phone(U + "#family=" + CODE); await opened(p, "#name"); }
    console.log("ok   without the server");
    assert.deepEqual(errors, []);
  } catch (e) { bad = 1; console.log("FAIL", e.message, e.stack?.split("\n").find((l) => l.includes("invite-test"))); }
  await b.close(); srv.close(); process.exit(bad);
})();
