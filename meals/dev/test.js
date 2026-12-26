// Plays the planner on an iPhone-sized screen. Run: node dev/test.js [folder for pictures]
const { chromium, devices } = require("playwright"), a = require("assert"), http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), out = process.argv[2], T = { html: "text/html", js: "text/javascript", css: "text/css" };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split("?")[0].replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": T[f.split(".").pop()] + "; charset=utf-8" }).end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), errs = [];
  const phone = async o => { const c = await b.newContext({ ...devices["iPhone 13"], ...o }); await c.addInitScript(() => { navigator.share = async x => { window.shared = x; }; }); const p = await c.newPage(); p.setDefaultTimeout(4000); p.on("pageerror", e => errs.push(e.message)); await p.clock.setFixedTime(new Date(2026, 11, 28, 10)); await p.goto(url); return p; };
  const pic = async (p, n) => { const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); a(w <= 0, n + " too wide"); if (out) await p.waitForTimeout(350); if (out) await p.screenshot({ path: `${out}/${n}.png` }); };
  const tap = (p, t) => p.getByRole("button", { name: t }).first().click();
  // the eater
  const e = await phone(); await pic(e, "1-welcome"); await tap(e, "I just say"); await e.fill("#me", "Ben"); await tap(e, "Choose what I fancy");
  await tap(e, "Add a wish"); await e.locator(".dish", { hasText: "Fish pie" }).click();
  await tap(e, "Add a wish"); await e.fill("#wishtext", "Something with <b>rhubarb</b>"); await e.press("#wishtext", "Enter"); await pic(e, "2-fancy"); await tap(e, "Send to the cook");
  const l1 = (await e.evaluate(() => shared)).url; a(l1.includes("#send="));
  // the cook
  const c = await phone(); await tap(c, "I plan the meals"); await tap(c, "Start planning"); a(await c.locator("dialog").isVisible()); // people first
  await tap(c, "More"); await tap(c, "More"); await tap(c, "Shellfish"); await tap(c, "45 min"); await c.fill("#words", "olives"); await c.fill("#me", "Ada"); await pic(c, "3-rules"); await tap(c, "Start planning");
  await c.goto(l1); await c.waitForSelector("text=Ben would like"); await pic(c, "4-received"); await tap(c, "Add to our wishes"); a.equal(await c.locator(".dish").count(), 2); a(!(await c.content()).includes("<b>rhubarb"));
  a.equal(new URL(c.url()).hash, "");
  await c.locator("nav button").first().click(); await c.locator(".day").nth(1).click(); await pic(c, "5-pick"); a.equal(await c.locator(".dish", { hasText: "Cod with" }).count(), 0);
  await c.fill("#q", "beef"); await c.locator(".dish", { hasText: "Spaghetti bolognese" }).click(); await tap(c, "Choose for"); 
  await c.locator(".day").nth(2).click(); await tap(c, "Leftovers");
  await tap(c, "Fill the empty"); await c.waitForTimeout(100); a.equal(await c.locator(".day .add").count(), 0);
  const names = await c.locator(".day h3").allInnerTexts(); a.equal(new Set(names).size, 7); 
  a(names.includes("Fish pie")); // wish honoured (weekend, over 45 minutes)
  await c.waitForTimeout(100); await pic(c, "6-week");
  // move with swap
  await c.locator(".day").nth(1).click(); await pic(c, "7-dish"); await tap(c, "Other day"); await c.locator("dialog .item").nth(2).click(); a.equal(await c.locator(".day h3").nth(2).innerText(), "Spaghetti bolognese"); a.equal(await c.locator(".day h3").nth(1).innerText(), "Leftovers");
  // own dish
  await c.locator(".day").nth(1).click(); await tap(c, "Choose a dish instead"); await tap(c, "Add our own dish"); await c.fill("#fname", "Family hotpot"); await c.fill("#flines", "1 kg potatoes\n2 onions\nmint sauce"); await c.fill("#fserves", "4"); await tap(c, "Save this dish"); await tap(c, "Choose for");
  // shopping
  await c.locator("nav button").nth(1).click(); await c.fill("#extra", "Tea bags"); await c.press("#extra", "Enter"); await pic(c, "8-shopping");
  await tap(c, "What's already"); await c.getByRole("button", { name: "potatoes", exact: true }).click(); await c.fill("#homeadd", "Mint sauce"); await c.press("#homeadd", "Enter"); await pic(c, "8b-house"); await tap(c, "Done");
  a.equal(await c.locator('.item[role=checkbox]', { hasText: /^.*g potatoes/ }).count(), 0); await c.locator("text=Already in the house").scrollIntoViewIfNeeded(); await pic(c, "8c-have"); 
  const mince = c.locator(".item", { hasText: "minced beef" }).first(); await mince.click(); a.equal(await c.locator(".item[aria-checked=true]", { hasText: "minced beef" }).count(), 1);
  a.equal(await c.locator(".item", { hasText: "mint sauce" }).count(), 1); await c.locator(".item", { hasText: "mint sauce" }).click(); a.equal(await c.locator(".item[role=checkbox]", { hasText: "mint sauce" }).count(), 1); await tap(c, "Undo");
  await tap(c, "Send the list"); const t = (await c.evaluate(() => shared)).text; a(/Tea bags/.test(t) && !/mint sauce/i.test(t) && !/minced beef/.test(t)); if (out) fs.writeFileSync(out + "/list.txt", t);
  await c.locator("nav button").first().click(); await tap(c, "Send the week"); const l2 = (await c.evaluate(() => shared)).url;
  await e.goto(l2); await e.waitForSelector("text=Ada's plan"); await tap(e, "Put it on my phone"); a.equal(await e.locator(".day h3").count(), 7); a.equal(await e.locator(".day h3").nth(1).innerText(), "Family hotpot");
  await c.reload(); a.equal(await c.locator(".day h3").count(), 7); // remembered
  const d = await phone({ colorScheme: "dark", viewport: { width: 360, height: 700 } }); await d.goto(l2); await tap(d, "Put it on my phone"); await pic(d, "9-dark");
  a.deepEqual(errs, []); await b.close(); srv.close(); console.log("ok");
})().catch(e => { console.error(e); process.exit(1); });
