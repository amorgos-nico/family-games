// Tests the puzzle writer with a stand-in for Claude. DB=postgres://... node dev/ai-test.mjs
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import assert from "node:assert"; import { createRequire } from "node:module"; import postgres from "postgres";
import { makeHandler } from "../supabase/functions/puzzle/handler.ts";
const { chromium, devices } = createRequire(import.meta.url)("playwright"), root = path.join(import.meta.dirname, "..");
const lines = fs.readFileSync(root + "/packs.js", "utf8").match(/"Animals": `([^`]+)`/)[1].split("\n").map((l) => { const [word, clue, hint] = l.split("|"); return { word: word.toLowerCase(), clue, hint }; });
const seen = []; let reply = null;
const ai = { beta: { messages: { create: async (r) => { seen.push(r); await new Promise((x) => setTimeout(x, 300)); return reply ?? { stop_reason: "end_turn", content: [{ type: "text", text: r.output_config.format ? JSON.stringify({ suitable: true, title: "Creature Comforts", entries: [...lines, { word: "leak", clue: "a leak", hint: "" }] }) : "Think of a very large creature. It never forgets, they say." }] }; } } } };
const sql = postgres(process.env.DB, { prepare: false, max: 3 }), h = makeHandler(sql, ai);
await sql.unsafe(fs.readFileSync(root + "/supabase/migrations/20261226150001_init.sql", "utf8"));
const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("family:testcode1")))].map((b) => b.toString(16).padStart(2, "0")).join("");
await sql`insert into settings values ('family_code', ${digest})`;
const call = async (b) => { const r = await h(new Request("http://x", { method: "POST", body: JSON.stringify(b) })); return [r.status, await r.json()]; };
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
const srv = http.createServer(async (q, s) => {
  if (q.url === "/ai") { const c = []; for await (const x of q) c.push(x); const r = await h(new Request("http://x", { method: q.method, body: q.method === "POST" ? Buffer.concat(c) : undefined })); s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(await r.text()); }
  const f = root + q.url.split(/[?#]/)[0].replace(/\/$/, "/index.html"); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": types[path.extname(f)] }); s.end(f.endsWith("config.js") ? 'window.AI_URL="/ai";' : fs.readFileSync(f)); }).listen(8098);
const b = await chromium.launch(); let bad = 0;
try {
  assert.equal((await call({ action: "puzzle", topic: "x", code: "nope" }))[0], 403); assert.equal(seen.length, 0);
  const errors = [], phone = async (name, dev, url = "http://localhost:8098/") => { const c = await b.newContext({ ...devices[dev], defaultBrowserType: undefined }), p = await c.newPage(); p.on("pageerror", (e) => errors.push(e.message)); await p.route(/fonts\.g/, (r) => r.abort()); await p.addInitScript(() => { navigator.share = async (d) => { window.shared = d; }; }); await p.goto(url); await p.fill("#name", name); await p.click("form button"); return p; };
  const p = await phone("Ada", "iPhone 13"); await p.tap('[data-kind="crossword"]'); await p.screenshot({ path: "shots/ai-setup.png" });
  await p.fill("#topic", "Our trip to <Crete>"); await p.tap("#write"); await p.fill("#famcode", "wrong"); await p.tap('dialog [value="yes"]'); await p.waitForSelector("#toast.on");
  await p.tap("#write"); await p.fill("#famcode", "Test-Code1"); await p.tap('dialog [value="yes"]'); await p.waitForSelector(".cross");
  assert(!seen[0].messages[0].content.includes("<Crete>")); assert.equal(await p.innerText(".bar h2"), "Creature Comforts");
  await p.tap('[data-tool="ask"]'); await p.waitForFunction(() => /never forgets/.test(document.querySelector("#nudge").textContent)); await p.screenshot({ path: "shots/ai-crossword.png" });
  const g = await p.evaluate(() => JSON.parse(localStorage["fg.games"])[0]);
  for (const [i, c] of [...g.p.solution].entries()) if (c !== ".") { await p.locator(`[data-i="${i}"]`).click(); await p.locator(`.keys [data-key="${c}"]`).click(); }
  await p.tap("#send"); const link = (await p.evaluate(() => shared)).url;
  const q = await phone("Ben", "Pixel 7", link); await q.tap("#play"); await q.fill("#famcode", "testcode1"); await q.tap('dialog [value="yes"]'); await q.waitForSelector(".cross");
  assert.equal((await q.evaluate(() => JSON.parse(localStorage["fg.games"])[0])).p.solution, g.p.solution);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  const ok = { code: "testcode1" };
  reply = { stop_reason: "refusal", content: [] }; assert.match((await call({ ...ok, action: "puzzle", topic: "x" }))[1].error, /different topic/);
  reply = { stop_reason: "schema_enforcement_failed", content: [{ type: "text", text: "{" }] }; assert.equal((await call({ ...ok, action: "puzzle", topic: "x" }))[0], 400);
  reply = { stop_reason: "end_turn", content: [{ type: "text", text: "It is a TIGER." }] }; assert.equal((await call({ ...ok, action: "explain", word: "TIGER", clue: "c", hint: "h" }))[0], 400);
  reply = null; const many = await Promise.all(Array.from({ length: 30 }, () => call({ ...ok, action: "puzzle", topic: "y" }))); assert.equal(many.filter((r) => r[0] === 200).length, 17);
  for (let i = 0; i < 60; i++) await call({ code: "bad" + i, action: "check" }); assert.equal((await call({ ...ok, action: "check" }))[0], 429);
  assert.deepEqual(errors, []); console.log("ok, all AI checks passed");
} catch (e) { bad = 1; console.log("FAIL", e.message, e.stack?.split("\n")[1]); }
await b.close(); await sql.end(); srv.close(); process.exit(bad);
