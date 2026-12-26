// Pure functions: no screen, no storage. Tested by dev/check.js.
const L = (() => {
  const D = typeof DISHES !== "undefined" ? { AISLES, ING, DISHES } : require("./dishes.js");
  const pad = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const date = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const norm = s => s.toLowerCase().trim().replace(/\s+/g, " ");

  // Names people type, matched to the stock: "onions" -> onion
  const names = {};
  for (const [k, [one, many]] of Object.entries(D.ING)) for (const n of [one, many]) if (n) { const c = norm(n.replace(/\(.*\)/, "")); names[c] = k; names[c + "s"] ??= k; if (c.endsWith("s")) names[c.slice(0, -1)] ??= k; }
  const UNITS = { g: ["g", 1], gram: ["g", 1], grams: ["g", 1], kg: ["g", 1000], ml: ["ml", 1], l: ["ml", 1000], litre: ["ml", 1000], litres: ["ml", 1000], tin: ["tin", 1], tins: ["tin", 1], can: ["tin", 1], cans: ["tin", 1], clove: ["clove", 1], cloves: ["clove", 1], bunch: ["bunch", 1], loaf: ["loaf", 1], pack: ["pack", 1], packs: ["pack", 1], packet: ["pack", 1], packets: ["pack", 1], jar: ["jar", 1], jars: ["jar", 1] };
  // "500 g potatoes" -> {k, name, unit, n, aisle}
  function parseLine(line) {
    let s = line.trim().slice(0, 80).replace(/^[-*•]\s*/, "").replace(/½/, ".5").replace(/¼/, ".25");
    if (!s) return null;
    let n = 0, unit = "";
    const m = s.match(/^(\d*[.,]?\d+)\s*(.*)$/);
    if (m && m[2]) {
      n = parseFloat(m[1].replace(",", ".")); s = m[2];
      const u = s.match(/^([a-zA-Z]+)\s+(?:of\s+)?(.+)$/);
      if (u && Object.hasOwn(UNITS, u[1].toLowerCase())) { const [un, f] = UNITS[u[1].toLowerCase()]; unit = un; n *= f; s = u[2]; }
    }
    const k = Object.hasOwn(names, norm(s)) ? names[norm(s)] : null;
    return { k, name: s.trim(), n, unit };
  }
  // Every ingredient of a dish in one shape, for `people` persons
  function parts(dish, people) {
    if (!dish) return [];
    if (dish.own) return (dish.lines || []).map(parseLine).filter(Boolean).map(p => {
      const g = p.k && D.ING[p.k], n = p.n * people / (dish.serves || 2);
      const unit = p.n ? p.unit : "-";
      return { key: `${p.k || norm(p.name)}|${unit}`, home: p.k || norm(p.name), k: p.k, one: g ? g[0] : p.name, many: g ? g[1] : "", aisle: g ? g[2] : "other", unit, n };
    });
    return dish.ing.map(([k, n]) => { const [one, many, aisle, unit] = D.ING[k]; return { key: `${k}|${unit}`, home: k, k, one, many, aisle, unit, n: n * people / 2 }; });
  }
  const PACKS = { bunch: "bunches", loaf: "loaves", "small tin": "small tins" };
  function amount({ n, unit, one, many }) {
    if (unit === "-" || !n) return one;
    const big = (x, u) => `${+(x / 1000).toFixed(2)} ${u}`;
    if (unit === "g" || unit === "ml") { const step = n < 100 ? 5 : n < 1000 ? 10 : 50, r = Math.ceil(n / step - 1e-9) * step; return `${r >= 1000 ? big(r, unit === "g" ? "kg" : "litre") : `${r} ${unit}`} ${one}`; }
    const c = Math.ceil(n - 1e-9);
    if (!unit) return `${c} ${c > 1 && many ? many : one}`;
    return `${c} ${c > 1 ? PACKS[unit] || unit + "s" : unit} ${one}`;
  }
  // The shopping list. A tick remembers for how many people a planned meal was bought,
  // so a meal or guest added later puts only its own share back on the list.
  const cover = e => `${e.id}|${e.dish}`;
  function shopping(plan, days, find, bought = {}) {
    const rows = new Map();
    for (const day of days) {
      const e = plan[day]; if (!e || !e.dish) continue;
      for (const p of parts(find(e.dish), e.people)) {
        const have = Math.min(e.people, bought[p.key]?.[cover(e)] || 0);
        for (const [done, share] of [[false, e.people - have], [true, have]]) {
          if (!share) continue;
          const id = p.key + (done ? "|done" : ""), r = rows.get(id) || { ...p, id, n: 0, done, days: [], covers: {} };
          r.n += p.n * share / e.people; if (!r.days.includes(day)) r.days.push(day); r.covers[cover(e)] = e.people; rows.set(id, r);
        }
      }
    }
    const order = Object.keys(D.AISLES);
    return [...rows.values()].sort((a, b) => order.indexOf(a.aisle) - order.indexOf(b.aisle) || a.one.localeCompare(b.one));
  }
  // What we don't eat
  const MEAT = ["beef", "pork", "lamb", "chicken"];
  // "olives" finds black olives but not olive oil; "tomato" finds chopped tomatoes
  const stem = w => w.replace(/(?<=[ohsx])es$|s$/, "");
  const says = (name, w) => { const n = norm(name || "").replace(/ \(.*\)/, ""); return ` ${n} `.includes(` ${w} `) || ` ${stem(n)}`.endsWith(` ${stem(w)}`); };
  function clash(dish, avoid = [], words = "") {
    const no = new Set(avoid.flatMap(a => a === "meat" ? MEAT : [a]));
    const list = words.split(/[,\n]/).map(norm).filter(w => w.length > 2);
    for (const p of parts(dish, 2)) {
      const hit = p.k && (D.ING[p.k][4] || "").split(" ").find(t => t && no.has(t));
      if (hit || list.some(w => says(p.one, w) || says(p.many, w))) return p.one;
    }
    return list.some(w => says(dish.name, w)) ? dish.name : "";
  }
  // Fresh or bought things of this dish that are already in the house (cupboard basics don't count)
  const uses = (dish, pantry = {}) => parts(dish, 2).filter(p => p.aisle !== "cup" && Object.hasOwn(pantry, p.home));
  // Fill empty days: wishes first, no clashes, within the time, not the same kind two days running.
  function fill(days, plan, dishes, { wishes = [], avoid, words, quick = 0, pantry = {}, rnd = Math.random } = {}) {
    const near = new Set(Object.entries(plan).filter(([d]) => Math.abs(date(d) - date(days[0])) < 12 * 864e5).map(([, e]) => e.dish));
    const pool = dishes.filter(d => !near.has(d.id) && !clash(d, avoid, words)), out = {};
    for (const day of days) {
      if (plan[day]) continue;
      const wd = date(day).getDay(), limit = quick && wd > 0 && wd < 6 ? quick : Infinity;
      const by = n => plan[addDays(day, n)] || out[addDays(day, n)];
      const kinds = [by(-1), by(1)].map(e => e && dishes.find(d => d.id === e.dish)?.kind).filter(Boolean);
      const used = new Set(Object.values(out).map(e => e.dish));
      const score = d => (wishes.includes(d.id) ? 12 : 0) + Math.min(4, uses(d, pantry).length) * 2.5 - (kinds.includes(d.kind) ? 5 : 0) + rnd() * 3;
      const best = pool.filter(d => !used.has(d.id) && (d.min || 0) <= limit).map(d => [score(d), d]).sort((a, b) => b[0] - a[0])[0];
      if (best) out[day] = { dish: best[1].id };
    }
    return out;
  }
  // Links: everything sits after the #, so it never reaches the web host.
  function pack(o) { const b = new TextEncoder().encode(JSON.stringify(o)); let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  const str = (v, n) => typeof v === "string" ? v.trim().slice(0, n) : "";
  const cleanDish = d => { const name = str(d?.name, 60), id = str(d?.id, 40); return name && /^own-[a-z0-9]+$/.test(id) ? { id, own: true, name, min: Math.min(600, Math.max(0, +d.min || 0)), serves: Math.min(12, Math.max(1, Math.round(+d.serves) || 2)), lines: (Array.isArray(d.lines) ? d.lines : []).slice(0, 40).map(l => str(l, 80)).filter(Boolean), how: str(d.how, 1500) } : null; };
  function unpack(text) {
    try {
      const m = String(text).match(/#?(?:send=)([\w-]+)/); if (!m || m[1].length > 40000) return null;
      const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))));
      const own = (Array.isArray(o.own) ? o.own : []).slice(0, 60).map(cleanDish).filter(Boolean);
      const known = id => D.DISHES.some(d => d.id === id) || own.some(d => d.id === id), from = str(o.from, 30);
      if (o.t === "wishes") {
        const wishes = (Array.isArray(o.wishes) ? o.wishes : []).slice(0, 40).map(w => ({ id: str(w?.id, 30), who: from, dish: known(w?.dish) ? w.dish : "", text: str(w?.text, 120) })).filter(w => /^[a-z0-9]+$/.test(w.id) && (w.dish || w.text));
        return wishes.length ? { t: "wishes", from, wishes, own } : null;
      }
      if (o.t === "plan" && o.plan && typeof o.plan === "object") {
        const plan = {};
        for (const [d, e] of Object.entries(o.plan).slice(0, 14)) if (/^\d{4}-\d\d-\d\d$/.test(d) && iso(date(d)) === d && e && (known(e.dish) || str(e.note, 60))) plan[d] = { id: /^[a-z0-9]+$/.test(e.id) ? str(e.id, 30) : uid(), dish: known(e.dish) ? e.dish : "", note: known(e.dish) ? "" : str(e.note, 60), people: Math.min(12, Math.max(1, Math.round(+e.people) || 2)) };
        return Object.keys(plan).length ? { t: "plan", from, plan, own } : null;
      }
    } catch { }
    return null;
  }
  return { iso, date, addDays, uid, parseLine, parts, amount, shopping, clash, uses, fill, pack, unpack, cover };
})();
if (typeof module !== "undefined") module.exports = L;
