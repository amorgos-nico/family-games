"use strict";
let S = Store.load(), tab = S.role === "eater" ? "wishes" : "week", from = L.iso(new Date()), view = null, undo = null, toastT;
const $ = s => document.querySelector(s), sheet = $("#sheet");
const h = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const save = () => { Store.save(S); if (!Store.ok) toast("This phone is not letting me save. Is private browsing on?"); };
const find = id => DISHES.find(d => d.id === id) || S.own.find(d => d.id === id);
const all = () => [...S.own, ...DISHES];
const today = () => L.iso(new Date());
const week = () => [...Array(7)].map((_, i) => L.addDays(from, i));
const fmt = (d, o) => L.date(d).toLocaleDateString("en-GB", o);
const long = d => d === today() ? "today" : fmt(d, { weekday: "long" });
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const people = () => S.people || 2;
const framed = self !== top;

// Pictures: one plate per dish, drawn from a shape and three colours
function art(d) {
  const [k, a, b, c] = d?.art || ["plate", "#e8b04b", "#d5472c", "#4f9a45"], o = [];
  const dots = (n, r, R, f, s = 0) => [...Array(n)].map((_, i) => { const t = i * 2.4 + s, q = R * Math.sqrt((i + .6) / n); return `<circle cx="${(50 + q * Math.cos(t)).toFixed(1)}" cy="${(50 + q * Math.sin(t)).toFixed(1)}" r="${r}" fill="${f}"/>`; }).join("");
  const leaf = (x, y, r, f) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="3.2" transform="rotate(${r} ${x} ${y})" fill="${f}"/>`;
  if (k === "pasta") { o.push(`<circle cx="50" cy="50" r="27" fill="${a}"/><g fill="none" stroke="#0002" stroke-width="2">${[0, 40, 80, 120, 160].map(r => `<path d="M26 50c8-16 38-18 47-3M29 58c10-12 30-12 41 0" transform="rotate(${r} 50 50)"/>`).join("")}</g><path d="M37 43c4-10 22-9 27 0s-1 19-13 19-18-10-14-19z" fill="${b}"/>${dots(6, 2.4, 11, "#fff5", 1)}`, leaf(48, 45, -30, c), leaf(56, 50, 35, c)); }
  else if (k === "bowl") o.push(`<circle cx="50" cy="50" r="30" fill="${a}"/><circle cx="50" cy="50" r="30" fill="none" stroke="#0002" stroke-width="3"/>${dots(9, 4.6, 24, b, .5)}`, leaf(42, 40, 20, c), leaf(60, 47, -40, c), leaf(48, 62, 60, c));
  else if (k === "bake") o.push(`<rect x="20" y="28" width="60" height="44" rx="9" fill="#c8321f"/><rect x="24" y="32" width="52" height="36" rx="6" fill="${a}"/><path d="M24 44q9-7 17 0t17 0 18 0M24 56q9-7 17 0t17 0 18 0" fill="none" stroke="${b}" stroke-width="5"/>${dots(8, 2.6, 17, c)}`);
  else if (k === "pie") o.push(`<circle cx="50" cy="50" r="30" fill="${c}"/><circle cx="50" cy="50" r="29" fill="none" stroke="${b}" stroke-width="6" stroke-dasharray="7 2.1"/><circle cx="50" cy="50" r="25" fill="${a}"/>${dots(8, 3.8, 19, b)}`, leaf(45, 45, 30, c), leaf(58, 56, -20, c));
  else if (k === "burger") o.push(`<path d="M24 47c0-16 12-24 26-24s26 8 26 24z" fill="${a}"/><path d="M21 47h58q-5 8-10 3-5 7-10 0-5 7-10 0-5 7-10 0-5 6-9 0-5 4-9-3z" fill="${c}"/><rect x="23" y="54" width="54" height="9" rx="4.5" fill="${b}"/><path d="M24 65h52c0 8-5 11-12 11H36c-7 0-12-3-12-11z" fill="${a}"/><g fill="#fff9"><circle cx="40" cy="34" r="1.6"/><circle cx="50" cy="30" r="1.6"/><circle cx="60" cy="35" r="1.6"/></g>`);
  else o.push(`<path d="M30 38c7-10 26-10 32-1s-3 17-15 17-23-7-17-16z" fill="${a}"/><path d="M36 40l5 8M44 37l5 10M52 37l4 8" stroke="#0003" stroke-width="2.4" stroke-linecap="round"/>${[[31, 60], [40, 65], [37, 57], [47, 61]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.4" fill="${b}"/>`).join("")}<g fill="${c}">${[[62, 57], [68, 51], [60, 65], [70, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.6"/>`).join("")}</g>`);
  return `<svg class="art" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="46" fill="#0b1c5233"/><circle cx="50" cy="50" r="46" fill="#fff"/><circle cx="50" cy="50" r="44" fill="none" stroke="#3f68d8" stroke-width="3"/><circle cx="50" cy="50" r="34" fill="#edf1fb"/>${o.join("")}</svg>`;
}
const ICON = {
  week: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6"/></svg>',
  wishes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 20S3.5 15 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.500 2c0 6-8.500 11-8.500 11z"/></svg>',
  rules: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.800"/><circle cx="8" cy="17" r="2.800"/></svg>',
  tick: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L19 7"/></svg>'
};
const AVOID = [["meat", "All meat"], ["pork", "Pork"], ["beef", "Beef"], ["lamb", "Lamb"], ["chicken", "Chicken"], ["fish", "Fish"], ["shellfish", "Shellfish"], ["dairy", "Milk and cheese"], ["egg", "Egg"], ["gluten", "Gluten"], ["nuts", "Nuts"], ["mushroom", "Mushrooms"], ["onion", "Onion and garlic"], ["spicy", "Spicy food"]];

function toast(text, act) {
  const t = $("#toast"); t.innerHTML = `<span>${h(text)}</span>${act ? `<button data-a="undo">Undo</button>` : ""}`; undo = act || null;
  if (sheet.open) sheet.append(t); else document.body.append(t);
  t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), act ? 7000 : 4000);
}
const btn = (a, text, cls = "", v = "") => `<button class="btn ${cls}" data-a="${a}" data-v="${h(v)}">${h(text)}</button>`;
const chip = (a, v, text, on) => `<button class="chip" data-a="${a}" data-v="${h(v)}" aria-pressed="${!!on}">${h(text)}</button>`;
const head = (title, sub = "", nav = "") => $("#top").innerHTML = `<div><h1>${h(title)}</h1><button class="round" data-a="rules" aria-label="Our wishes and settings">${ICON.rules}</button>${sub ? `<p>${h(sub)}</p>` : ""}${nav}</div>`;
const planned = id => Object.keys(S.plan).filter(d => S.plan[d].dish === id && d >= today()).sort()[0];
const wishers = id => [...new Set(S.wishes.filter(w => w.dish === id).map(w => w.who || "Someone"))].join(" and ");
const ours = d => L.clash(d, S.avoid, S.words);

function draw() {
  document.body.classList.toggle("welcome", !S.role);
  $("#tabs").hidden = !S.role; $("#top").hidden = !S.role;
  if (!S.role) return welcome();
  const open = S.wishes.filter(w => !(w.dish && planned(w.dish))).length;
  $("#tabs").innerHTML = `<div>${[["week", "Week"], ["shop", "Shopping"], ["wishes", "Wishes"]].map(([k, t]) => `<button data-a="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ""}>${ICON[k]}<span>${t}</span>${k === "wishes" && open && S.role === "cook" ? `<i aria-label="${open} open">${open}</i>` : ""}</button>`).join("")}</div>`;
  ({ week: drawWeek, shop: drawShop, wishes: drawWishes })[tab]();
}
function welcome() {
  $("#app").innerHTML = `<div class="table">${["fishpie", "salmon", "bolognese"].map(i => art(find(i))).join("")}</div>
  <h1>What's for dinner?</h1><p>Choose the meals for the week and the shopping list writes itself.</p>
  ${btn("role", "I plan the meals", "gold", "cook")}${btn("role", "I just say what I fancy", "light", "eater")}
  <p class="note">Everything stays on this phone. No account needed.</p>`;
}
const weekNav = () => `<div class="weeknav"><button class="round" data-a="shift" data-v="-7" aria-label="Earlier" ${from <= today() ? "hidden" : ""}>‹</button><span>${fmt(from, { day: "numeric", month: "long" })} to ${fmt(L.addDays(from, 6), { day: "numeric", month: "long" })}</span><button class="round" data-a="shift" data-v="7" aria-label="Later">›</button></div>`;
function drawWeek() {
  const days = week(), n = days.filter(d => S.plan[d]).length;
  head("What's for dinner?", "", weekNav());
  $("#app").innerHTML = `<div>${days.map(d => {
    const e = S.plan[d], x = e && find(e.dish), who = x && wishers(x.id);
    return `<button class="day" data-a="day" data-v="${d}"><span class="date ${d === today() ? "now" : ""}">${fmt(d, { weekday: "short" })}<b>${L.date(d).getDate()}</b></span>${x ? art(x) : `<span class="none" aria-hidden="true">${e ? "–" : "+"}</span>`}<span>${x ? `<h3>${h(x.name)}</h3><p>${x.min ? x.min + " min, " : ""}for ${e.people}</p>${who ? `<p class="wish">${h(who)} asked for this</p>` : ""}` : e ? `<h3>${h(e.note)}</h3>` : `<span class="add">Choose a dish</span>`}</span></button>`;
  }).join("")}</div>
  ${btn("home", homeText(), "light")}
  ${n < 7 ? btn("fill", n ? "Fill the empty days for me" : "Suggest a week for me", "gold") : ""}
  ${n ? `<div class="two">${btn("tab", "Shopping list", "light", "shop")}${btn("sendplan", "Send the week", "light")}</div>` : ""}`;
}
const homeText = () => { const n = Object.keys(S.pantry).length; return n ? `In the house: ${plural(n, "thing")}` : "What's already in the house?"; };
const shopRows = () => L.shopping(S.plan, shopDays().filter(d => !S.skip.includes(d)), find, S.bought).map(r => ({ ...r, have: !r.done && Object.hasOwn(S.pantry, r.home) }));
const shopDays = () => week().filter(d => S.plan[d]?.dish);
function drawShop() {
  const days = shopDays(), rows = shopRows(), have = rows.filter(r => r.have);
  const todo = rows.filter(r => !r.done && !r.have && r.aisle !== "cup").length + S.extras.filter(x => !x.done).length;
  head("Shopping list", days.length || S.extras.length ? (todo ? `${plural(todo, "thing")} to get` : "All done!") : "", weekNav());
  const item = (r, a, v) => `<button class="item" role="checkbox" aria-checked="${!!r.done}" data-a="${a}" data-v="${h(v)}"><span class="box">${ICON.tick}</span><span class="t">${h(r.label)}</span><small>${h(r.sub || "")}</small></button>`;
  const line = r => item({ label: L.amount(r), done: r.done, sub: r.days.map(d => fmt(d, { weekday: "short" })).join(", ") }, "tick", r.id);
  $("#app").innerHTML = `${days.length ? `<div class="lab"><span>Shop for</span><div class="chips">${days.map(d => chip("skip", d, fmt(d, { weekday: "short", day: "numeric" }), !S.skip.includes(d))).join("")}</div></div>` : `<p>No dishes planned for these days yet. Choose some on the Week page and the ingredients appear here.</p>${btn("tab", "Go to the week", "gold", "week")}`}
  ${btn("home", homeText(), "light")}
  <form class="join" data-f="extra"><input id="extra" maxlength="80" placeholder="Add milk, tea bags…" aria-label="Add something else" autocomplete="off" enterkeyhint="done"><button class="btn">Add</button></form>
  ${S.extras.length ? `<div><h3 class="aisle">Extras</h3>${S.extras.map(x => item({ label: x.text, done: x.done }, "extratick", x.id)).join("")}</div>` : ""}
  ${Object.entries(AISLES).map(([k, t]) => { const r = rows.filter(x => x.aisle === k && !x.done && !x.have); return r.length ? `<div><h3 class="aisle">${t}</h3>${r.map(line).join("")}</div>` : ""; }).join("")}
  ${have.length ? `<div><h3 class="aisle">Already in the house</h3><p class="note" style="padding-top:8px">Check that there is enough. Tap anything that has run out and it goes back on the list.</p>${have.map(r => `<button class="item" data-a="out" data-v="${h(r.home)}"><span></span><span>${h(L.amount(r))}</span><small>Run out?</small></button>`).join("")}</div>` : ""}
  ${rows.some(r => r.done) ? `<div><h3 class="aisle">Got it</h3>${rows.filter(r => r.done).map(line).join("")}</div>` : ""}
  ${S.extras.some(x => x.done) ? btn("clearextras", "Clear ticked extras", "light") : ""}
  ${todo || rows.some(r => !r.done && !r.have) ? btn("sendlist", framed || !navigator.share ? "Copy the list" : "Send the list", "gold") : ""}`;
}
function drawWishes() {
  const eater = S.role === "eater";
  head(eater ? "What do you fancy?" : "Who fancies what?", eater ? "Pick a few dishes and send them to the cook." : "Wishes come first when the planner fills your week.");
  $("#app").innerHTML = `${S.wishes.length ? `<div>${S.wishes.map(w => { const d = find(w.dish), p = d && planned(d.id); return `<button class="dish" data-a="wish" data-v="${w.id}">${art(d)}<span><h3>${h(d ? d.name : w.text)}</h3><p>${h(w.who || "Someone")}${p ? `, planned for ${long(p)}` : ""}</p></span></button>`; }).join("")}</div>` : `<div class="hero">${art(find("fishchips"))}</div><p>${eater ? "Nothing here yet. What would you like to eat this week?" : "No wishes yet. Add one here, or let someone send theirs from their own phone."}</p>`}
  ${btn("addwish", "Add a wish", eater && S.wishes.length ? "light" : "gold")}
  ${eater && S.wishes.length ? btn("sendwishes", "Send to the cook", "gold") : ""}
  ${eater ? "" : btn("invite", "Ask someone what they fancy", "light")}`;
}

// Sheets
function show(v) { view = v; paint(); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
function close() { view = null; document.body.append($("#toast")); if (sheet.open) sheet.close(); sheet.innerHTML = ""; draw(); }
const bar = t => `<div class="bar"><h2>${h(t)}</h2><button class="round" data-a="close" aria-label="Close">×</button></div>`;
const stepper = (a, n, label) => `<div class="step"><button type="button" data-a="${a}" data-v="-1" aria-label="Fewer">−</button><b aria-live="polite">${n || "?"}</b><button type="button" data-a="${a}" data-v="1" aria-label="More">+</button><span>${label}</span></div>`;
function paint() { const t = $("#toast"); document.body.append(t); sheet.innerHTML = `<div class="in">${VIEWS[view.v]()}</div>`; if (t.classList.contains("on")) sheet.append(t); }
const VIEWS = {
  pick() {
    const d = view.day;
    return `${bar(d ? `Dinner ${d === today() ? "today" : "on " + long(d)}` : "What do you fancy?")}
    ${d ? "" : `<label>Whose wish is it?<input id="who" maxlength="30" value="${h(view.who)}" placeholder="Name" autocomplete="off"></label><form class="join" data-f="wishtext"><input id="wishtext" maxlength="120" placeholder="Type anything, or pick below" aria-label="Your wish" autocomplete="off"><button class="btn">Add</button></form>`}
    <div class="chips scroll">${["All", "Wished for", "Uses what we have", "Under 30 min", "Our own", ...new Set(DISHES.map(x => x.kind))].filter(k => (k !== "Our own" || S.own.length) && (k !== "Uses what we have" || Object.keys(S.pantry).length) && (k !== "Wished for" || d && S.wishes.some(w => w.dish))).map(k => chip("kind", k, k, view.kind === k)).join("")}</div>
    <input id="q" type="search" placeholder="Search a dish or ingredient" aria-label="Search" value="${h(view.q)}" autocomplete="off">
    <div id="list">${list()}</div>
    ${btn("newdish", "Add our own dish", "light")}
    ${d ? `<h3>Not cooking?</h3><div class="chips">${["Leftovers", "Eating out", "Takeaway"].map(n => chip("note", n, n)).join("")}</div>` : ""}`;
  },
  dish() {
    const d = find(view.id), e = view.day && S.plan[view.day], mine = e && e.dish === d.id, n = view.n, bad = ours(d);
    return `${bar(d.name)}<div class="hero">${art(d)}</div>${stepper("n", n, n === 1 ? "person" : "people")}
    ${bad ? `<p class="wish">Contains ${h(bad)}, which is on your "don't eat" list.</p>` : ""}
    ${mine ? `<div class="two">${btn("change", "Other dish", "light")}${btn("move", "Other day", "light")}</div>` : view.day ? btn("plan", `Choose for ${long(view.day)}`, "gold") : btn("when", "Plan this dish", "gold")}
    <h3>You need</h3>${L.parts(d, n).length ? `<ul>${L.parts(d, n).map(p => `<li>${h(L.amount(p))}${Object.hasOwn(S.pantry, p.home) ? ' <span class="have">(in the house)</span>' : ""}</li>`).join("")}</ul>` : "<p>No ingredients written down yet.</p>"}
    ${d.how ? `<h3>How to make it${d.min ? `, ${d.min} minutes` : ""}</h3><p>${h(d.how)}</p>` : ""}
    ${view.wish ? btn("delwish", "Remove this wish", "red", view.wish) : ""}${d.own ? btn("newdish", "Edit this dish", "light", d.id) : ""}${mine ? btn("clear", "Take it off the plan", "red") : ""}`;
  },
  home() {
    const own = Object.keys(S.pantry).filter(k => !Object.hasOwn(ING, k)); 
    return `${bar("What's in the house?")}<p>Tick what you have. It stays off the shopping list, and dishes that use it come first.</p>
    <form class="join" data-f="home"><input id="homeadd" maxlength="60" placeholder="Something else you have" aria-label="Something else you have" autocomplete="off"><button class="btn">Add</button></form>
    ${own.length ? `<h3>Also in the house</h3><div class="chips">${own.map(k => chip("have", k, S.pantry[k], true)).join("")}</div>` : ""}
    ${Object.entries(AISLES).map(([a, t]) => { const l = Object.entries(ING).filter(([, i]) => i[2] === a).sort((x, y) => x[1][0].localeCompare(y[1][0])); return l.length ? `<h3>${a === "cup" ? "In the cupboard" : t}</h3><div class="chips">${l.map(([k, i]) => chip("have", k, (i[1] || i[0]).replace("bunches of ", ""), Object.hasOwn(S.pantry, k))).join("")}</div>` : ""; }).join("")}
    ${Object.keys(S.pantry).length ? btn("homeclear", "Untick everything", "red") : ""}<div class="foot">${btn("close", "Done", "gold")}</div>`;
  },
  note() { return `${bar(S.plan[view.day].note)}<p>${h(fmt(view.day, { weekday: "long", day: "numeric", month: "long" }))}</p>${btn("change", "Choose a dish instead", "gold")}${btn("move", "Move to another day", "light")}${btn("clear", "Clear this day", "red")}`; },
  days() { return `${bar("Which day?")}<div>${week().map(d => { const e = S.plan[d]; return `<button class="item" data-a="today" data-v="${d}" ${view.day === d ? "hidden" : ""}><span></span><span><b>${fmt(d, { weekday: "long", day: "numeric" })}</b></span><small>${e ? h(find(e.dish)?.name || e.note) : "free"}</small></button>`; }).join("")}</div>${view.day ? '<p class="note">If that day already has something, the two swap places.</p>' : '<p class="note">This replaces what is planned on that day.</p>'}`; },
  wishtext() { const w = S.wishes.find(x => x.id === view.id); return `${bar(w.text)}<p>${h(w.who || "Someone")} would like this.</p>${btn("fromwish", "Make it one of our dishes", "gold", w.id)}${btn("delwish", "Remove this wish", "red", w.id)}`; },
  form() {
    const d = view.d;
    return `${bar(d.id ? "Edit dish" : "Our own dish")}<form class="in" style="padding:0" data-f="dish"><label>Name<input id="fname" required maxlength="60" value="${h(d.name)}" autocomplete="off"></label>
    <label>Ingredients<small>One on each line, for example: 500 g potatoes</small><textarea id="flines" rows="6">${h((d.lines || []).join("\n"))}</textarea></label>
    <div class="two"><label>For how many?<input id="fserves" type="number" inputmode="numeric" min="1" max="12" value="${h(d.serves || people())}"></label><label>Minutes<input id="fmin" type="number" inputmode="numeric" min="0" max="600" value="${h(d.min || "")}"></label></div>
    <label>How do you make it?<small>You can leave this empty</small><textarea id="fhow" maxlength="1500">${h(d.how)}</textarea></label><button class="btn gold">Save this dish</button></form>${d.id ? btn("deldish", "Delete this dish", "red", d.id) : ""}`;
  },
  rules() {
    return `${bar(view.first ? "First, a few questions" : "Our wishes")}
    ${S.role === "cook" || !view.first ? `<div class="lab">How many people do you usually cook for?${stepper("ppl", S.people, S.people === 1 ? "person" : "people")}</div>
    <div class="lab"><span>What don't you eat?</span><small>Those dishes are kept out of sight. With an allergy, always check the packet too.</small><div class="chips">${AVOID.map(([k, t]) => chip("avoid", k, t, S.avoid.includes(k))).join("")}</div></div>
    <label>Anything else you don't like?<input id="words" maxlength="200" value="${h(S.words)}" placeholder="For example: olives, leek" autocomplete="off"></label>
    <div class="lab">How long may cooking take on weekdays?<div class="chips">${[[20, "20 min"], [30, "30 min"], [45, "45 min"], [0, "No limit"]].map(([v, t]) => chip("quick", v, t, S.quick === v)).join("")}</div></div>` : ""}
    <label>Your first name<input id="me" maxlength="30" value="${h(S.me)}" autocomplete="off"></label>
    ${view.first ? btn("rulesdone", S.role === "cook" ? "Start planning" : "Choose what I fancy", "gold") : `${btn("close", "Done", "gold")}<h3>Received a link?</h3><p class="note">Tapping it is enough. If the wishes or the week don't appear, paste the link here.</p><form class="join" data-f="paste"><input id="paste" aria-label="Link" placeholder="Paste the link" autocomplete="off"><button class="btn">Open</button></form>${btn("role", S.role === "cook" ? "On this phone I only say what I fancy" : "On this phone I plan the meals", "light", S.role === "cook" ? "eater" : "cook")}`}`;
  },
  got() {
    const g = view.g, name = g.from || "Someone";
    if (g.t === "wishes") return `${bar(`${name} would like`)}<div>${g.wishes.map(w => { const d = find(w.dish) || g.own.find(x => x.id === w.dish); return `<div class="dish">${art(d)}<h3>${h(d ? d.name : w.text)}</h3></div>`; }).join("")}</div>${btn("accept", "Add to our wishes", "gold")}${btn("close", "Not now", "light")}`;
    return `${bar(`${g.from ? g.from + "'s" : "The"} plan for the week`)}<div>${Object.entries(g.plan).sort().map(([d, e]) => { const x = find(e.dish) || g.own.find(o => o.id === e.dish); return `<div class="item"><span></span><span><b>${fmt(d, { weekday: "long" })}</b><br>${h(x?.name || e.note)}</span><small></small></div>`; }).join("")}</div>${btn("accept", "Put it on my phone", "gold")}${btn("close", "Not now", "light")}<p class="note">This replaces what your phone has for these days.</p>`;
  }
};
function list() {
  const q = view.q.toLowerCase().trim(), k = view.kind;
  const hit = all().filter(d => (k === "All" || (k === "Wished for" ? wishers(d.id) : k === "Uses what we have" ? L.uses(d, S.pantry).length : k === "Under 30 min" ? d.min && d.min <= 30 : k === "Our own" ? d.own : d.kind === k)) && (!q || d.name.toLowerCase().includes(q) || L.parts(d, 2).some(p => (p.one + " " + p.many).toLowerCase().includes(q))));
  const ok = hit.filter(d => view.hidden || !ours(d)).map(d => [d, (wishers(d.id) ? 100 : 0) + L.uses(d, S.pantry).length]).sort((a, b) => b[1] - a[1]).map(x => x[0]), hid = hit.length - ok.length;
  return ok.map(d => { const who = wishers(d.id), p = planned(d.id), u = L.uses(d, S.pantry); return `<button class="dish" data-a="open" data-v="${d.id}">${art(d)}<span><h3>${h(d.name)}</h3><p>${[d.min ? d.min + " min" : "", p ? "planned for " + long(p) : ""].filter(Boolean).join(", ")}</p>${who && view.day ? `<p class="wish">${h(who)} fancies this</p>` : ""}${u.length ? `<p class="have">You have: ${h(u.map(x => x.one).join(", "))}</p>` : ""}</span></button>`; }).join("") + (!hit.length ? "<p>No dish found. You can add it yourself.</p>" : "") + (hid ? btn("unhide", `Show ${plural(hid, "dish").replace("dishs", "dishes")} you don't eat`, "light") : "");
}
const pick = (day, x = {}) => show({ v: "pick", day, kind: "All", q: "", who: S.me, ...x });
function setDay(day, e) { const old = S.plan[day]; S.plan[day] = { id: L.uid(), dish: "", note: "", people: people(), ...e }; save(); return old; }
function addWish(w) { S.wishes.push({ id: L.uid(), who: view.who.trim(), dish: "", text: "", ...w }); if (S.role === "eater" && !S.me) S.me = view.who.trim(); save(); }

async function send(text, url) {
  if (framed && url) return toast("This is a preview. Sending works once the planner has its own web address.");
  if (navigator.share && !framed) { try { await navigator.share(url ? { text, url } : { text }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url ? `${text} ${url}` : text); toast("Copied. Paste it into a message."); } catch { toast("Copying did not work on this phone."); }
}
const base = () => location.href.split("#")[0];
const link = o => `${base()}#send=${L.pack({ ...o, from: S.me })}`;
const ownIn = ids => S.own.filter(d => ids.includes(d.id));
function receive(text) { const g = L.unpack(text); if (g) show({ v: "got", g }); else toast("That link is not complete. Ask for it again."); return !!g; }

const DO = {
  undo() { undo?.(); undo = null; $("#toast").classList.remove("on"); save(); view ? paint() : draw(); },
  close, tab(v) { tab = v; draw(); scrollTo(0, 0); },
  shift(v) { from = L.addDays(from, +v); if (from < today()) from = today(); draw(); },
  role(v) { const first = !S.role; S.role = v; tab = v === "cook" ? "week" : "wishes"; save(); draw(); first ? show({ v: "rules", first: true }) : close(); },
  rules() { show({ v: "rules" }); },
  rulesdone() { if (S.role === "cook" && !S.people) return toast("How many people do you cook for? Tap the plus."); close(); },
  ppl(v) { S.people = Math.min(12, Math.max(1, S.people + +v)); save(); keep(); },
  avoid(v) { S.avoid = S.avoid.includes(v) ? S.avoid.filter(x => x !== v) : [...S.avoid, v]; save(); keep(); },
  quick(v) { S.quick = +v; save(); keep(); },
  home() { show({ v: "home" }); },
  have(v) { if (Object.hasOwn(S.pantry, v)) delete S.pantry[v]; else S.pantry[v] = ING[v][0]; save(); keep(); },
  out(v) { const old = S.pantry[v]; delete S.pantry[v]; save(); draw(); toast("Back on the list", () => { S.pantry[v] = old; }); },
  homeclear() { const old = S.pantry; S.pantry = {}; save(); keep(); toast("All unticked", () => { S.pantry = old; }); },
  day(v) { const e = S.plan[v]; !e ? pick(v) : e.dish ? show({ v: "dish", id: e.dish, day: v, n: e.people }) : show({ v: "note", day: v }); },
  kind(v) { view.kind = v; const x = sheet.querySelector(".scroll").scrollLeft; keep(); sheet.querySelector(".scroll").scrollLeft = x; },
  unhide() { view.hidden = true; $("#list").innerHTML = list(); },
  open(v) { if (view.day) return show({ v: "dish", id: v, day: view.day, n: S.plan[view.day]?.people || people() }); addWish({ dish: v }); const w = S.wishes.at(-1); close(); toast(`${find(v).name} is on the wish list`, () => { S.wishes = S.wishes.filter(x => x !== w); }); },
  n(v) { view.n = Math.min(12, Math.max(1, view.n + +v)); const e = S.plan[view.day]; if (e && e.dish === view.id) { e.people = view.n; save(); } keep(); },
  plan() { const { day, id, n } = view; setDay(day, { dish: id, people: n }); close(); toast(`${find(id).name} is planned`); },
  note(v) { setDay(view.day, { note: v }); close(); },
  change() { pick(view.day); },
  move() { show({ v: "days", day: view.day }); },
  when() { show({ v: "days", id: view.id, n: view.n }); },
  today(v) {
    if (view.day) { const a = S.plan[view.day], b = S.plan[v]; S.plan[v] = a; if (b) S.plan[view.day] = b; else delete S.plan[view.day]; save(); }
    else setDay(v, { dish: view.id, people: view.n });
    tab = "week"; close();
  },
  clear() { const { day } = view, e = S.plan[day]; delete S.plan[day]; save(); close(); toast("Taken off the plan", () => { S.plan[day] = e; }); },
  fill() {
    const f = L.fill(week(), S.plan, all(), { wishes: S.wishes.map(w => w.dish), avoid: S.avoid, words: S.words, quick: S.quick, pantry: S.pantry }), days = Object.keys(f);
    if (!days.length) return toast("No dish fits your wishes. Allow a little more, or add your own.");
    for (const d of days) setDay(d, f[d]); draw(); scrollTo(0, 0); toast(`${plural(days.length, "day")} filled in`, () => { for (const d of days) delete S.plan[d]; });
  },
  skip(v) { S.skip = S.skip.includes(v) ? S.skip.filter(x => x !== v) : [...S.skip, v]; save(); draw(); },
  tick(v) {
    const r = shopRows().find(x => x.id === v); if (!r) return;
    const b = S.bought[r.key] ||= {}; for (const [c, n] of Object.entries(r.covers)) if (r.done) delete b[c]; else b[c] = n; save(); draw();
  },
  extratick(v) { const x = S.extras.find(e => e.id === v); x.done = !x.done; save(); draw(); },
  clearextras() { const old = S.extras; S.extras = old.filter(x => !x.done); save(); draw(); toast("Cleared", () => { S.extras = old; }); },
  sendlist() {
    const rows = shopRows().filter(r => !r.done && !r.have), out = [];
    const ex = S.extras.filter(x => !x.done); if (ex.length) out.push("Extras", ...ex.map(x => "- " + x.text), "");
    for (const [k, t] of Object.entries(AISLES)) { const r = rows.filter(x => x.aisle === k); if (r.length) out.push(t, ...r.map(x => "- " + L.amount(x)), ""); }
    send("Shopping list\n\n" + out.join("\n").trim());
  },
  sendplan() { const p = Object.fromEntries(week().filter(d => S.plan[d]).map(d => [d, S.plan[d]])); send("Our meals for the week:", link({ t: "plan", plan: p, own: ownIn(Object.values(p).map(e => e.dish)) })); },
  sendwishes() { const w = S.wishes.map(({ id, dish, text }) => ({ id, dish, text })); send("This is what I fancy eating:", link({ t: "wishes", wishes: w, own: ownIn(w.map(x => x.dish)) })); },
  invite() { send("What do you fancy eating this week? Pick a few dishes here and send them back to me:", base()); },
  addwish() { pick(""); },
  wish(v) { const w = S.wishes.find(x => x.id === v), d = find(w.dish); d ? show({ v: "dish", id: d.id, day: "", n: people(), wish: v }) : show({ v: "wishtext", id: v }); },
  delwish(v) { const old = S.wishes; S.wishes = old.filter(w => w.id !== v); save(); close(); toast("Wish removed", () => { S.wishes = old; }); },
  newdish(v) { show({ v: "form", d: v ? find(v) : { name: view.q || "" }, day: view.day, who: view.who }); },
  fromwish(v) { const w = S.wishes.find(x => x.id === v); show({ v: "form", d: { name: w.text.slice(0, 60) }, wish: v }); },
  deldish(v) {
    if (planned(v)) return toast("This dish is still planned. Take it off the plan first.");
    const o = S.own, w = S.wishes; S.own = o.filter(d => d.id !== v); S.wishes = w.filter(x => x.dish !== v);
    for (const [d, e] of Object.entries(S.plan)) if (e.dish === v) delete S.plan[d];
    save(); close(); toast("Dish deleted", () => { S.own = o; S.wishes = w; });
  },
  accept() {
    const g = view.g; for (const d of g.own) { const i = S.own.findIndex(x => x.id === d.id); if (i < 0) S.own.push(d); else S.own[i] = d; }
    if (g.t === "wishes") { const ids = new Set(S.wishes.map(w => w.id)); S.wishes.push(...g.wishes.filter(w => !ids.has(w.id))); tab = "wishes"; if (!S.role) S.role = "cook"; }
    else { Object.assign(S.plan, g.plan); tab = "week"; from = today(); if (!S.role) S.role = "eater"; }
    save(); close(); toast(g.t === "wishes" ? "Added to your wishes" : "The week is on your phone");
  }
};
const keep = () => { const y = sheet.scrollTop; paint(); sheet.scrollTop = y; };
const FORM = {
  extra() { const v = $("#extra").value.trim(); if (!v) return; S.extras.push({ id: L.uid(), text: v, done: false }); save(); draw(); $("#extra").focus(); },
  home() { const p = L.parseLine($("#homeadd").value); if (!p) return; const k = p.k || p.name.toLowerCase(); if (k === "__proto__") return; S.pantry[k] = p.k ? ING[p.k][0] : p.name; save(); paint(); toast(`${S.pantry[k]}: ticked`); },
  wishtext() { const v = $("#wishtext").value.trim(); if (!v) return; const d = all().find(x => x.name.toLowerCase() === v.toLowerCase()); addWish(d ? { dish: d.id } : { text: v }); close(); toast("Added to the wish list"); },
  paste() { receive($("#paste").value); },
  dish() {
    const old = view.d, d = { id: old.id || "own-" + L.uid(), own: true, name: $("#fname").value.trim(), lines: $("#flines").value.split("\n").map(s => s.trim().slice(0, 80)).filter(Boolean).slice(0, 40), serves: Math.min(12, Math.max(1, Math.round(+$("#fserves").value) || people())), min: Math.min(600, Math.max(0, +$("#fmin").value || 0)), how: $("#fhow").value.trim() };
    if (!d.name) return toast("Give the dish a name first.");
    S.own = old.id ? S.own.map(x => x.id === d.id ? d : x) : [d, ...S.own];
    const w = S.wishes.find(x => x.id === view.wish); if (w) { w.dish = d.id; w.text = ""; }
    save(); const { day, who } = view;
    if (day) show({ v: "dish", id: d.id, day, n: S.plan[day]?.people || people() });
    else if (who !== undefined && !old.id) { addWish({ dish: d.id }); close(); toast("Added to the wish list"); }
    else show({ v: "dish", id: d.id, day: "", n: people() });
  }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) DO[b.dataset.a](b.dataset.v); else if (e.target === sheet) close(); });
document.addEventListener("submit", e => { e.preventDefault(); FORM[e.target.dataset.f]?.(); });
document.addEventListener("input", e => {
  const { id, value } = e.target;
  if (id === "q") { view.q = value; $("#list").innerHTML = list(); }
  if (id === "who") view.who = value;
  if (id === "words" || id === "me") { S[id] = value.trim(); save(); }
});
sheet.addEventListener("cancel", e => { e.preventDefault(); close(); });
Store.watch(() => { S = Store.load(); if (!view) draw(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && from < today()) { from = today(); if (!view) draw(); } });
const arrive = () => { if (!location.hash.startsWith("#send=")) return; const t = location.hash; history.replaceState(null, "", location.pathname + location.search); receive(t); };
{ const old = L.addDays(today(), -28), ids = new Set(); for (const d of Object.keys(S.plan)) if (d < old) delete S.plan[d]; else ids.add(L.cover(S.plan[d]));
  for (const b of Object.values(S.bought)) for (const c of Object.keys(b)) if (!ids.has(c)) delete b[c]; S.skip = S.skip.filter(d => d >= today()); }
// See ../invite.js: nothing opens before this phone has its invitation.
(window.invited ?? Promise.resolve()).then(() => { addEventListener("hashchange", arrive); draw(); arrive(); });
