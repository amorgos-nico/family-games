const a = require("assert"), L = require("../logic.js"), { DISHES, ING } = require("../dishes.js");
const find = id => DISHES.find(d => d.id === id) || own[id], own = { "own-a": { id: "own-a", own: true, name: "Mum's hotpot", serves: 4, lines: ["1 kg potatoes", "2 onions", "salt", "3 tins chopped tomatoes", "0,5 l milk"] } };
for (const d of DISHES) for (const [k] of d.ing) a(ING[k], d.id + " " + k);
const plan = { "2026-12-28": { id: "x", dish: "bolognese", people: 2 }, "2026-12-29": { id: "y", dish: "chilli", people: 4 }, "2026-12-30": { id: "z", dish: "own-a", people: 2 } };
const days = Object.keys(plan), get = (r, k) => r.find(x => x.key === k && !x.done);
let r = L.shopping(plan, days, find);
a.equal(L.amount(get(r, "beefmince|g")), "750 g minced beef");           // 250 + 500
a.equal(L.amount(get(r, "onion|")), "4 onions");                         // 1 + 2 + 1
a.equal(L.amount(get(r, "potato|g")), "500 g potatoes");
a.equal(L.amount(get(r, "choptom|tin")), "5 tins chopped tomatoes");     // 1 + 2 + 1.5
a.equal(L.amount(get(r, "milk|ml")), "250 ml milk");
a.equal(L.amount(r.find(x => x.one === "salt")), "salt");
// tick, then add a meal: only the new share comes back
const bought = { "onion|": get(r, "onion|").covers };
a(!get(L.shopping(plan, days, find, bought), "onion|"));
plan["2026-12-31"] = { id: "q", dish: "leeksoup", people: 2 };
a.equal(L.amount(get(L.shopping(plan, [...days, "2026-12-31"], find, bought), "onion|")), "1 onion");
plan["2026-12-28"].people = 4; // guests: only the extra share
a.equal(L.amount(get(L.shopping(plan, days, find, bought), "onion|")), "1 onion"); plan["2026-12-28"].people = 2;
// not eating
a(L.clash(find("bolognese"), ["meat"])); a(L.clash(find("fishpie"), ["fish"])); a(L.clash(find("risotto"), [], "Mushrooms")); a(!L.clash(find("dal"), ["meat", "fish", "shellfish"])); a(L.clash(find("salmon"), [], "potato")); a(L.clash(find("bolognese"), [], "tomatoes"));
a(!L.clash(find('bolognese'), [], 'olives')); a(L.clash(find('codtomato'), [], 'olives')); a(L.clash(find('chilli'), [], 'tomato')); a(L.clash(find('honeysalmon'), [], 'salmon'));
for (let i = 0; i < 300; i++) {
  const week = [...Array(7)].map((_, n) => L.addDays("2026-12-28", n)), f = L.fill(week, {}, DISHES, { avoid: ["meat", "shellfish"], words: "", quick: 30, wishes: ["dal", "salmon"] });
  const ids = Object.values(f).map(e => e.dish); a.equal(ids.length, 7); a.equal(new Set(ids).size, 7); a(ids.includes("salmon")); a(ids.includes("dal"));
  for (const [d, e] of Object.entries(f)) { a(!L.clash(find(e.dish), ["meat", "shellfish"])); const w = L.date(d).getDay(); if (w > 0 && w < 6) a(find(e.dish).min <= 30); }
}
// in the house: dishes that use it come first, cupboard basics don't count
a.deepEqual(L.uses(find("leeksoup"), { leek: 1, stock: 1 }).map(p => p.home), ["leek"]);
for (let i = 0; i < 100; i++) { const f = L.fill(["2026-12-28"], {}, DISHES, { pantry: { salmon: 1, broccoli: 1, ginger: 1 } }); a.equal(f["2026-12-28"].dish, "honeysalmon"); }
// links
const w = { t: "wishes", from: "Bén", wishes: [{ id: "a1", dish: "salmon" }, { id: "a2", text: "Something with <b>crème</b>" }], own: [] };
const u = L.unpack("https://x.y/#send=" + L.pack(w)); a.equal(u.wishes[1].text, w.wishes[1].text); a.equal(u.from, "Bén");
const p = L.unpack("#send=" + L.pack({ t: "plan", plan: { ...plan, "2026-13-99": { dish: "dal" } }, own: [own["own-a"]] })); a.equal(Object.keys(p.plan).length, 4);
a.equal(L.unpack("#send=zzz"), null); a.equal(L.unpack("hello"), null);
a.equal(L.addDays("2027-03-27", 2), "2027-03-29");
a.equal(L.parseLine("constructor").k, null);
console.log("ok");
