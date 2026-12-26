// Tests the shared album with a real, empty Postgres. DB=postgres://... node dev/album-test.mjs
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import assert from "node:assert"; import { createRequire } from "node:module"; import postgres from "postgres";
import { makeAlbum } from "../supabase/functions/album/handler.ts";
const { chromium, devices } = createRequire(import.meta.url)("playwright"), root = path.join(import.meta.dirname, ".."), shots = path.join(import.meta.dirname, "shots"); fs.mkdirSync(shots, { recursive: true });
const sql = postgres(process.env.DB, { prepare: false, max: 4, onnotice() {} }), h = makeAlbum(sql);
for (const f of ["20261226150001_init", "20261226150002_album", "20261226180000_park_cast"]) await sql.unsafe(fs.readFileSync(`${root}/supabase/migrations/${f}.sql`, "utf8"));
const CODE = "tiger-maple-stone-cloud-ember-royal", setCode = async (c) => { const d = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("family:" + c.replace(/-/g, ""))))].map((b) => b.toString(16).padStart(2, "0")).join(""); await sql`insert into settings values ('family_code', ${d}) on conflict (key) do update set value = excluded.value`; };
await setCode(CODE);
const call = async (b) => { const r = await h(new Request("http://x", { method: "POST", body: JSON.stringify(b) })); return [r.status, await r.json()]; };
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
let down = false;
const srv = http.createServer(async (q, s) => {
  if (q.url === "/album") { if (down) return q.socket.destroy(); const c = []; for await (const x of q) c.push(x); const r = await h(new Request("http://x", { method: q.method, body: q.method === "POST" ? Buffer.concat(c) : undefined })); s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(await r.text()); }
  const f = root + q.url.split(/[?#]/)[0].replace(/\/$/, "/index.html"); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": types[path.extname(f)] }); s.end(f.endsWith("config.js") ? 'window.ALBUM_URL="/album";' : fs.readFileSync(f)); }).listen(8097);
const b = await chromium.launch(), U = "http://localhost:8097/"; let bad = 0;
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`, ok = { code: CODE };
try {
  // The server on its own
  for (const code of ["", "nope", "tigermaplestonecloudemberroyak", undefined, {}]) for (const action of ["list", "photos", "add", "remove", "cast", "cast-save"]) assert.equal((await call({ code, action, id: id(1), ids: [id(1)], data: "/9j/AAAA" }))[0], 403);
  assert.equal((await call({ ...ok, action: "add", id: id(1), data: "iVBORw0KGgo=" }))[0], 400); assert.equal((await call({ ...ok, action: "add", id: "x' or 1=1", data: "/9j/AAAA" }))[0], 400);
  assert.equal((await call({ ...ok, action: "add", id: id(1), data: "/9j/" + "A".repeat(500_000) }))[0], 400);
  const same = await Promise.all([1, 1, 1].map(() => call({ ...ok, action: "add", id: id(1), data: "/9j/AAAA" }))); assert(same.every((r) => r[0] === 200)); assert.equal((await call({ ...ok, action: "list" }))[1].ids.length, 1);
  const big = "/9j/" + "Ab+/".repeat(3000); await call({ ...ok, action: "add", id: id(2), data: big }); assert.equal((await call({ ...ok, action: "photos", ids: [id(2), "zz"] }))[1].photos[0].data, big);
  const many = await Promise.all(Array.from({ length: 310 }, (_, i) => call({ ...ok, action: "add", id: id(i + 10), data: "/9j/AAAA" }))); assert.equal(many.filter((r) => r[0] === 200).length, 298); assert.match(many.find((r) => r[0] === 400)[1].error, /full/);
  assert.equal((await call({ ...ok, action: "photos", ids: Array.from({ length: 50 }, (_, i) => id(i + 10)) }))[1].photos.length, 10);
  await sql`delete from album_photos`;
  assert.equal((await sql`select relrowsecurity as r from pg_class where relname = 'album_photos'`)[0].r, true);

  // Two phones
  const errors = [], phone = async (name, dev, hash = "") => { const c = await b.newContext({ ...devices[dev], defaultBrowserType: undefined }), p = await c.newPage(); p.on("pageerror", (e) => errors.push(name + ": " + e.message)); await p.route(/fonts\.g/, (r) => r.abort()); await p.goto(U + hash); await p.fill("#name", name); await p.click("form button"); p.shot = (n) => p.screenshot({ path: `${shots}/${n}.png` }); return p; };
  const pics = async (p, ...colours) => (await p.evaluate((cs) => cs.map((k) => { const c = document.createElement("canvas"); c.width = 600; c.height = 400; const x = c.getContext("2d"); x.fillStyle = k; x.fillRect(0, 0, 600, 400); return c.toDataURL("image/jpeg").split(",")[1]; }), colours)).map((j, n) => ({ name: n + ".jpg", mimeType: "image/jpeg", buffer: Buffer.from(j, "base64") }));
  const count = (p, n) => p.waitForFunction((n) => document.querySelectorAll(".album img").length === n, n), rows = async () => (await sql`select count(*)::int as n from album_photos`)[0].n;
  const until = async (n) => { for (let i = 0; i < 50 && await rows() !== n; i++) await new Promise((r) => setTimeout(r, 100)); assert.equal(await rows(), n); };
  const toast = (p, re) => p.waitForFunction((s) => { const t = document.querySelector("#toast"); return t.className === "on" && new RegExp(s).test(t.textContent); }, re.source);

  const a = await phone("Ada", "iPhone 13"); await a.tap('[data-to="photos"]'); await a.setInputFiles("#file", await pics(a, "teal")); await count(a, 1); assert.equal(await rows(), 0); await a.shot("album-before");
  await a.tap("#join"); await a.fill("#famlink", "hello"); await a.tap('dialog [value="yes"]'); await toast(a, /isn't a family link/);
  await a.tap("#join"); await a.fill("#famlink", U + "#family=wrong-wrong-wrong-wrong"); await a.tap('dialog [value="yes"]'); await toast(a, /doesn't work any more/); assert.equal(await a.evaluate(() => inAlbum()), false);
  await a.tap("#join"); await a.fill("#famlink", ` ${U}#family=${CODE} `); await a.tap('dialog [value="yes"]'); await toast(a, /You're in/); await a.waitForSelector("#shareown"); assert.equal(await rows(), 0); // nothing is shared without asking
  await a.shot("album-joined"); await a.tap("#shareown"); await a.tap('dialog [value="yes"]'); await until(1); await a.waitForSelector("#shareown", { state: "detached" });
  await a.setInputFiles("#file", await pics(a, "tomato", "gold")); await until(3); await count(a, 3);

  const c = await phone("Ben", "Pixel 7", "#family=" + CODE); await c.waitForFunction(() => /Family photos/.test(document.querySelector(".foot").textContent)); assert(c.url().endsWith("#family=" + CODE)); // kept for the home screen
  await c.tap('[data-to="photos"]'); await count(c, 3); await c.waitForFunction(() => [...document.querySelectorAll(".album img")].every((i) => i.naturalWidth === 480)); await c.shot("album-other"); assert(c.url().endsWith("#family=" + CODE));
  await c.locator(".open-photo").nth(0).tap(); await c.fill("#f-place", "Whitby"); await c.tap('dialog [value="yes"]'); await c.waitForFunction(() => /Whitby/.test(document.querySelector(".album").textContent));
  await c.tap("[data-back]"); await c.tap('[data-kind="memory"]'); await c.tap("#start"); await c.waitForSelector(".card"); assert.equal(await c.evaluate(() => JSON.parse(localStorage["fg.games"])[0].cards.filter((x) => x[0] === "p").length), 6);

  // Ben removes one; it goes everywhere. Labels are never sent.
  await c.tap("[data-back]"); await c.tap('[data-to="photos"]'); await count(c, 3); await c.locator(".album .x").nth(1).tap(); await c.waitForFunction(() => /whole family/.test(document.querySelector("dialog").textContent)); await c.tap('dialog [value="yes"]'); await until(2); await count(c, 2);
  await a.reload(); await a.tap('[data-to="photos"]'); await count(a, 2); assert(!/Whitby/.test(await a.innerText(".album")));
  assert.deepEqual((await sql`select column_name as c from information_schema.columns where table_name = 'album_photos' order by 1`).map((r) => r.c), ["at", "data", "id"]);

  // The car park: one phone sets a name and a face, the other gets them; a name set by the other does not undo the face
  const bad2 = [{ role: "nobody", name: "X" }, { role: "crown", name: 5 }, { role: "crown", name: "x".repeat(41) }, { role: "crown", name: "X", face: "iVBORw0KGgo=" }, { role: "crown", name: "X", face: "/9j/" + "A".repeat(80_000) }];
  for (const x of bad2) assert.equal((await call({ ...ok, action: "cast-save", ...x }))[0], 400);
  await a.tap("[data-back]"); await a.tap('[data-kind="park"]'); await a.tap("#whois"); await a.fill("#famname", "Tester"); await a.fill('[data-name="0"]', "Ada"); await a.fill('[data-name="5"]', "Zoë");
  await a.tap('[data-face="0"]'); await a.waitForSelector(".crop"); await a.shot("park-choose"); await a.setInputFiles(".crop input[type=file] >> nth=1", await pics(a, "tomato")); await a.waitForSelector(".frame canvas"); await a.waitForTimeout(200); await a.shot("park-crop"); await a.tap("#use"); await a.waitForSelector("#car-0 image", { state: "attached" }); await a.shot("park-cast"); await a.tap("#ready"); await a.waitForSelector("#duel"); await a.shot("park-hub");
  assert.deepEqual((await sql`select role, name, face is not null as f from park_cast order by role`).map((r) => [r.role, r.name, r.f]), [["balloons", "Zoë", false], ["crown", "Ada", true], ["family", "Tester", false]]);
  await c.tap("[data-back]"); await c.tap('[data-kind="park"]'); await c.waitForSelector("#car-0 image", { state: "attached" }); await c.waitForFunction(() => document.querySelector(".bar h2").textContent === "Tester Park");
  await c.tap("#whois"); await c.fill('[data-name="0"]', "Adah"); await c.tap("#ready"); await c.waitForSelector("#duel"); assert.deepEqual((await sql`select name, length(face) > 500 as f from park_cast where role = 'crown'`)[0], { name: "Adah", f: true });
  await a.reload(); await a.waitForFunction(() => cast.crown.name === "Adah"); assert.equal(await a.evaluate(() => Object.values(cast).some((x) => x.todo)), false);
  assert.equal((await sql`select relrowsecurity as r from pg_class where relname = 'park_cast'`)[0].r, true);
  // The server: a face only replaces the one that phone knew, a name leaves the face alone, sending twice is fine
  const J = (x) => "/9j/" + x.repeat(4), save = (o) => call({ ...ok, action: "cast-save", role: "race", ...o }), race = async () => (await call({ ...ok, action: "cast" }))[1].cast.find((x) => x.role === "race");
  const both = await Promise.all([save({ face: J("AAAA"), was: null }), save({ face: J("BBBB"), was: null })]); assert.deepEqual(both.map((r) => r[0]).sort(), [200, 409]); const won = await race();
  assert.equal((await save({ face: won.face, was: null }))[0], 200); await save({ name: "Cas" }); assert.equal((await race()).face, won.face); await save({ name: "Cas", face: null }); assert.equal((await race()).face, won.face);
  assert.equal((await save({ face: J("CCCC"), was: won.v }))[0], 200); assert.equal((await save({ face: null, was: won.v }))[0], 409); assert.equal((await race()).name, "Cas"); assert.equal((await save({}))[0], 400);
  await sql`delete from park_cast where role in ('race', 'mischief', 'dinner')`;
  // Two people make their own photo at the same moment; then two phones do the same person
  const snap = async (p, colour, sel = "#cam") => { await p.setInputFiles(sel, await pics(p, colour)); await p.waitForSelector(".frame canvas"); await p.waitForTimeout(150); };
  for (const p of [a, c]) { await p.goto("about:blank"); await p.goto(U); await p.tap('[data-kind="park"]'); await p.waitForSelector("#selfie"); }
  await c.shot("me-invite"); await c.tap("#selfie"); await c.waitForSelector("[data-me]"); await c.shot("me-who"); await c.tap('[data-me="1"]'); await c.shot("me-photo"); await snap(c, "navy");
  await a.tap("#selfie"); await a.waitForSelector("[data-me], #snap"); if (await a.$("#notme")) await a.tap("#notme"); await a.tap('[data-me="2"]'); await snap(a, "gold", "#lib"); await Promise.all([a.tap("#use"), c.tap("#use")]);
  for (const p of [a, c]) await p.waitForFunction(() => cast.mischief?.v && cast.dinner?.v).catch(async () => { await p.evaluate(() => syncCast()); await p.waitForFunction(() => cast.mischief?.v && cast.dinner?.v); });
  assert.deepEqual((await sql`select role, name from park_cast where role in ('mischief', 'dinner') and face is not null order by role`).map((r) => [r.role, r.name]), [["dinner", "Ada"], ["mischief", "Ben"]]); await c.shot("me-done");
  await c.tap("#skip"); await c.waitForSelector(".me"); await c.shot("me-hub"); assert.equal(await c.evaluate(() => !!avatar("Ben") && !!avatar("Ada") && !avatar("Nobody")), true); await c.tap("[data-back]"); await c.waitForSelector("h1 .ava"); await c.shot("me-home");
  await c.tap('[data-to="scores"]'); await c.waitForSelector("td .ava"); await c.shot("me-scores"); await c.tap("[data-back]");
  // Ada fills in the joker while Ben, who has not seen that yet, does so too: Ben is asked
  await a.evaluate(() => go("parkcast")); await c.evaluate(() => go("parkcast")); await c.waitForTimeout(400); await a.waitForSelector(".cast"); const pickFor = async (p, i, colour) => { await p.tap(`[data-face="${i}"]`); await p.setInputFiles(".crop input[type=file] >> nth=0", await pics(p, colour)); await p.waitForSelector(".frame canvas"); await p.waitForTimeout(150); await p.tap("#use"); };
  await pickFor(a, 3, "purple"); await a.waitForFunction(() => cast.chaos?.v); const first = (await sql`select md5(face) as v from park_cast where role = 'chaos'`)[0].v; await pickFor(c, 3, "orange"); await c.waitForSelector(".both"); await c.shot("me-clash"); assert.equal((await sql`select md5(face) as v from park_cast where role = 'chaos'`)[0].v, first);
  await c.tap('dialog [value="no"]'); assert.equal(await c.evaluate(() => cast.chaos.v), first); assert.equal(await c.evaluate(() => Object.values(cast).some((x) => x.todo)), false);
  // Replacing someone else's photo asks first; your own does not
  await pickFor(c, 3, "orange"); await c.waitForFunction(() => /Replace the photo/.test(document.querySelector("dialog").textContent)); await c.tap('dialog [value="yes"]'); await c.waitForFunction((v) => cast.chaos.v && cast.chaos.v !== v && !cast.chaos.todo, first);
  await c.evaluate(() => go("parkme")); await snap(c, "teal"); await c.tap("#use"); await c.waitForFunction(() => !cast.mischief.todo); assert.equal(await c.evaluate(() => document.querySelector("#dialog").open), false);
  for (const p of [a, c]) { await p.goto("about:blank"); await p.goto(U); }
  await a.tap('[data-to="photos"]'); await c.tap('[data-to="photos"]'); await count(c, 2);

  // The server sleeps: photos and games stay, a removal waits, an addition is sent later
  down = true; await c.reload(); await c.tap('[data-to="photos"]'); await count(c, 2); await c.setInputFiles("#file", await pics(c, "navy")); await count(c, 3); await c.waitForFunction(() => /Still to send: 1/.test(document.querySelector("#family").textContent)); await c.shot("album-asleep");
  await c.waitForFunction(() => document.querySelector("#toast").className !== "on"); // the same words are on it already
  await c.locator(".album .x").nth(1).tap(); await c.tap('dialog [value="yes"]'); await toast(c, /can't reach/); await count(c, 3);
  down = false; await c.reload(); await until(3); await a.reload(); await a.tap('[data-to="photos"]'); await count(a, 3);

  // A new code shuts everyone out, keeps their copies, and an old link does not undo the new one
  await setCode("brand-new-code-for-everyone"); await a.reload(); await a.tap('[data-to="photos"]'); await a.waitForSelector("#join"); await count(a, 3);
  await a.tap("#join"); await a.fill("#famlink", U + "#family=brand-new-code-for-everyone"); await a.tap('dialog [value="yes"]'); await toast(a, /You're in/); await count(a, 3); assert.equal(await rows(), 3);
  await a.goto("about:blank"); await a.goto(U + "#family=" + CODE); await toast(a, /doesn't work any more/); assert.equal(await a.evaluate(() => store.get("code")), "brandnewcodeforeveryone");
  await a.reload(); await a.waitForTimeout(500); assert.equal(await a.evaluate(() => inAlbum()), true);
  assert.equal(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errors, []); console.log("ok, all album checks passed");
} catch (e) { bad = 1; console.log("FAIL", e.message, e.stack?.split("\n").find((l) => l.includes("album-test"))); }
await b.close(); await sql.end(); srv.close(); process.exit(bad);
