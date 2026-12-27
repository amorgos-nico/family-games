// Games about the people who play them. Everything they type stays on the phone.
// {your}, {you} and {am I}: read by the person who answers as "your", "you", "are you"; read out in the quiz as "my", "I", "am I".
const ABOUT = `What was {your} first job?|A paper round|Washing up in a café|Stacking shelves|Babysitting|Picking fruit|Shop assistant
What did {you} want to be as a child?|A pilot|A vet|A dancer|A train driver|A teacher|A footballer
What was {your} favourite subject at school?|Art|Geography|PE|History|Maths|Music
Which food do {you} really not like?|Liver|Olives|Mushrooms|Brussels sprouts|Blue cheese|Beetroot
What is {your} favourite pudding?|Apple crumble|Sticky toffee pudding|Cheesecake|Trifle|Chocolate cake|Ice cream
Where would {you} go on a dream holiday?|New Zealand|Japan|Iceland|On safari|Canada|The Caribbean
What was {your} first pet?|A goldfish|A hamster|A rabbit|A budgie|A tabby cat|No pet at all
Which song always gets {me} singing?|Dancing Queen|Sweet Caroline|Bohemian Rhapsody|Hey Jude|I'm Still Standing|Wonderwall
Which film could {you} watch again and again?|The Sound of Music|Paddington|Casablanca|Jaws|Mamma Mia!|The Great Escape
What {am I} a little afraid of?|Spiders|Heights|Snakes|Thunder|The dentist|Lifts
What is {your} perfect breakfast?|Porridge|A full English|Toast and marmalade|Fruit and yoghurt|Croissants|Just coffee
Where would {you} live, if {you} could choose anywhere?|A cottage by the sea|Italy|The middle of London|A canal boat|A farm|High in the mountains
What is {your} hidden talent?|Juggling|Whistling very loudly|Baking bread|Doing impressions|Card tricks|Never getting lost
Which sport did {you} like most when {you} were young?|Swimming|Netball|Football|Tennis|Rounders|Running
Which flavour of crisps would {you} pick?|Ready salted|Cheese and onion|Salt and vinegar|Prawn cocktail|Smoky bacon|Sweet chilli
Which famous person would {you} invite to dinner?|David Attenborough|Paul McCartney|Judi Dench|Barack Obama|Dolly Parton|Stephen Fry
What was {your} nickname as a child?|Titch|Smiley|Ginger|Bean|Chatterbox|No nickname
What was the best present {you} ever got?|A bicycle|A puppy|A watch|A doll's house|A train set|A camera
What would {you} buy first after winning the lottery?|A house by the sea|A sports car|A trip round the world|A boat|A new kitchen|A round of drinks
Which job in the house do {you} like least?|Ironing|Cleaning the oven|Hoovering|Washing up|Changing the beds|Taking the bins out
What do {you} usually order in a pub?|Fish and chips|Steak and ale pie|Scampi|A Sunday roast|Soup of the day|A burger
What would {you} still love to learn?|Painting|The piano|Pottery|Sailing|Knitting|Spanish
Where did {you} go on holiday as a child?|Cornwall|Wales|Blackpool|Scotland|France|Mostly nowhere
What do {you} like best about Christmas?|The food|The tree|Carols|Presents|Everyone together|When it's over
How do {you} like {your} eggs?|Fried|Scrambled|Poached|Soft-boiled|In an omelette|Not at all
Which superpower would {you} choose?|Flying|Being invisible|Travelling in time|Reading minds|Talking to animals|Never needing sleep
When do {you} get up on a day off?|Before six|Around seven|Around eight|Around nine|After ten|When the coffee is ready
What would {you} never throw away?|Old letters|Concert tickets|A teddy bear|School reports|A worn-out jumper|Records
What was the first concert {you} went to?|The Rolling Stones|Queen|A brass band|Abba|Elton John|Never been to one
What do {you} do when {you} can't sleep?|Read|Make tea|Count sheep|Watch television|Lie there and worry|I always sleep`.split("\n").map((l) => { const [q, ...wrong] = l.split("|"); return { q, wrong }; });
const toYou = (q) => q.replace(/\{your\}/g, "your").replace(/\{(you|me)\}/g, "you").replace(/\{am I\}/g, "are you");
const toMe = (q) => q.replace(/\{your\}/g, "my").replace(/\{you\} were/g, "I was").replace(/\{you\}/g, "I").replace(/\{me\}/g, "me").replace(/\{am I\}/g, "am I");

const CHOICES = `A hot drink|Tea|Coffee|Hot chocolate
A day out|The seaside|The countryside|The city
Saturday night|A film on the sofa|Dinner out|Early to bed
On holiday|Lying on a beach|Museums and old ruins|A long walk
A pet|A dog|A cat|No pets, thank you
Breakfast|Something sweet|Something savoury|I'd rather skip it
Lost on the way|Ask someone|Look at the map|Just keep going
A dream car|A classic convertible|A camper van|Anything that starts
After dinner|Fruit|Chocolate|Cheese
In the bedroom at night|Window open|Window closed|An extra blanket
The best time of day|Early morning|The afternoon|Late evening
A takeaway|Fish and chips|A curry|Pizza
Music in the car|The sixties|Classical|Whatever is on the radio
Going to the airport|Hours early|Just in time|Running
You find fifty pounds|Spend it|Save it|Hand it in
A spider in the bath|Rescue it|Call for help|Have a shower tomorrow
At a party|Last to leave|First to leave|Always in the kitchen
A birthday present|A surprise|Exactly what I asked for|A day out
A good book|Crime|History|Romance
The best weather|Hot sunshine|Cold and bright|A good storm
Christmas dinner|The roast potatoes|The meat|The pudding
A flat-pack wardrobe|Read the instructions|Start straight away|Leave it to someone else
A free afternoon|A nap|The garden|The shops
Losing a game|No problem at all|One more game!|The rules were unclear`.split("\n").map((l) => { const [q, ...pick] = l.split("|"); return { q, pick }; });

const neat = (s, n = 60) => { s = String(s).replace(/\s+/g, " ").trim().replace(/\.$/, "").slice(0, n); return s && s[0].toUpperCase() + s.slice(1); };
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(" ").filter((w) => w && !["a", "an", "the", "in", "on", "at", "by", "of", "and", "my", "with", "to"].includes(w));
// A wrong answer that means the same as the right one would be unfair.
function wrongOnes(right, all, rng = Math.random) {
  const r = plain(right), alike = (w) => { const p = plain(w); return p.join(" ") === r.join(" ") || p.some((x) => x.length > 3 && r.some((y) => y.startsWith(x.replace(/s$/, "")) || x.startsWith(y.replace(/s$/, "")) && y.length > 3)); };
  const ok = all.filter((w) => !alike(w));
  return shuffle(ok.length > 1 ? ok : all.filter((w) => w.toLowerCase() !== right.toLowerCase()), rng).slice(0, 3);
}
// Picks questions this person has not had before on this phone, as long as there are any.
function freshFor(kind, all, n) {
  const old = store.get(kind, []), list = shuffle(all.map((_, i) => i), Math.random), out = [...list.filter((i) => !old.includes(i)), ...list.filter((i) => old.includes(i))].slice(0, n);
  store.set(kind, [...old.filter((i) => !out.includes(i)), ...out].slice(-Math.floor(all.length * .7)));
  return out;
}

const FAMILY = {
  park: PARK, // see park.js
  quiz: {
    title: "Family quiz", min: 2, max: 8, counts: [2, 3, 4, 5], count: 3, ask: "How many questions each?",
    what: "Everyone answers a few questions about themselves in secret. Then you find out who knows who best.",
    start(g) { g.asks = g.players.map((p) => freshFor("asked." + p, ABOUT, g.count).map((q) => ({ q }))); g.step = 0; g.points = g.players.map(() => 0); },
  },
  know: {
    title: "Know each other", min: 2, max: 2, counts: [5, 8, 12], count: 8, ask: "How many questions?",
    what: "For two. You both pick what you like, and guess what the other one picks.",
    start(g) { g.qs = freshFor("choices", CHOICES, g.count); g.mine = [[], []]; g.guess = [[], []]; g.step = 0; g.points = [0, 0]; },
  },
  baby: {
    title: "Who's the baby?", min: 2, max: 8, need: "baby",
    what: "Childhood photos from your own albums. Everyone guesses who it is. Whoever added the photos holds the phone and does not play.",
    async start(g) {
      const all = shuffle((await allPhotos()).filter((p) => p.baby), Math.random).slice(0, 12);
      if (all.length < 2) return `Add at least two childhood photos with a name first. You have ${all.length || "none"}.`;
      const names = [...new Set([...all.map((p) => p.baby), ...g.players, ...people])];
      g.rounds = all.map((p) => ({ who: g.players.indexOf(p.baby), photo: p.id, q: "Who is this?", right: p.baby, opts: shuffle([p.baby, ...shuffle(names.filter((n) => n.toLowerCase() !== p.baby.toLowerCase()), Math.random).slice(0, 3)], Math.random) }));
      g.r = 0; g.votes = {}; g.open = false; g.points = g.players.map(() => 0);
    },
  },
  where: {
    title: "Where was this?", min: 2, max: 8, need: "place",
    what: "A photo appears bit by bit. Call out where it was. The sooner you know, the more points. Whoever added the photos holds the phone and does not play.",
    async start(g) {
      const all = shuffle((await allPhotos()).filter((p) => p.place), Math.random).slice(0, 10);
      if (all.length < 2) return `Add at least two photos with a place first. You have ${all.length || "none"}.`;
      g.list = all.map((p) => ({ photo: p.id, place: p.place, year: p.year, order: shuffle(Array.from({ length: 16 }, (_, i) => i), Math.random) }));
      g.r = 0; g.shown = 1; g.out = []; g.buzz = null; g.open = false; g.points = g.players.map(() => 0);
    },
  },
  timeline: {
    title: "Timeline", min: 1, max: 6, counts: [8, 12, 16], count: 8, ask: "How many cards?", need: "year",
    what: "Put your own photos and family events in the right order, mixed with things that happened in the world.",
    async start(g) {
      const own = [...(await allPhotos()).filter((p) => p.year).map((p) => ({ photo: p.id, t: p.place || p.baby || "This photo", y: p.year })), ...store.get("events", [])];
      const world = freshFor("world", WORLD, g.count).map((i) => WORLD[i]);
      // Family first; the world fills the gaps, with a few always mixed in.
      const mix = shuffle(own, Math.random).slice(0, Math.ceil(g.count * .75));
      g.deck = shuffle([...mix, ...world.slice(0, g.count - mix.length)], Math.random);
      g.line = [g.deck.shift()]; g.last = null; g.points = g.players.map(() => 0);
    },
  },
  own: { title: "Our crossword", screen: "own" },
  mystery: { title: "Murder mystery", link: "mystery/" },
  bingo: {
    title: "Walking bingo", min: 1, max: 1, levels: ["Countryside", "Town", "Seaside"], ask: "Where are you walking?",
    what: "Tap what you see on the way. Everyone opens it on their own phone and gets a different card. The first with three in a row calls bingo!",
    start(g) { g.cards = shuffle([...SPOT.any, ...SPOT[window.SEASON], ...SPOT[["land", "town", "sea"][g.level]]], Math.random).slice(0, 9); g.got = []; g.points = [0]; },
  },
};

const WORLD = `1912|The Titanic sinks
1928|Penicillin is discovered
1936|The BBC starts regular television
1937|Snow White, Disney's first long film
1945|The Second World War ends
1953|The coronation of Elizabeth II
1955|Disneyland opens in California
1960|Coronation Street starts
1963|The Beatles' first album
1965|The Sound of Music in the cinema
1966|England win the World Cup
1969|The first people on the moon
1971|Britain gets decimal money
1974|Abba win Eurovision
1975|Jaws in the cinema
1977|The first Star Wars film
1981|Charles and Diana get married
1985|The Live Aid concerts
1989|The Berlin Wall comes down
1990|Nelson Mandela is freed
1994|The Channel Tunnel opens
1996|Dolly the sheep is born
1997|The first Harry Potter book
1999|A total eclipse over Cornwall
2002|The first euro coins and notes
2005|The first video on YouTube
2007|The first iPhone
2010|A volcano in Iceland stops the planes
2011|William and Kate get married
2012|The Olympic Games in London`.split("\n").map((l) => { const [y, t] = l.split("|"); return { y: +y, t }; });

const spots = (s) => s.split("|").map((x) => { const i = x.indexOf(" "); return { e: x.slice(0, i), t: x.slice(i + 1) }; });
const SPOT = {
  any: spots("🐕 A dog on a lead|🐈 A cat|🚲 A bicycle|✈️ A plane in the sky|🧢 Someone in a hat|🔴 Something bright red|🐦 A bird that sings|👋 Someone says hello|🪑 A bench"),
  christmas: spots("🎄 A Christmas tree|💡 Fairy lights|⛄ A snowman, real or not|🎅 Father Christmas|🎀 A wreath on a door|🧣 A woolly scarf|⭐ A star in a window|🔴 Red berries"),
  winter: spots("🧣 A woolly scarf|🧤 A lost glove|🌳 A bare tree|💨 Your own breath|🔴 Red berries|🧊 Frost or ice|🏠 Smoke from a chimney|🌱 The first snowdrops"),
  spring: spots("🌼 Daffodils|🌸 Blossom|🐝 A bee|🐣 A nest|🐑 A lamb|🌈 A rainbow|🦋 A butterfly|🌷 Tulips"),
  summer: spots("🍦 An ice cream|🕶️ Sunglasses|🦋 A butterfly|🌻 A sunflower|🐝 A bee|🧺 A picnic|🩴 Flip-flops|🌹 A rose"),
  autumn: spots("🍂 A pile of leaves|🌰 A conker|🍄 A mushroom|🎃 A pumpkin|🕸️ A spider's web|🐿️ A squirrel|🔴 Red berries|🍁 A red leaf"),
  land: spots("🐄 A cow|🐎 A horse|🚜 A tractor|🚪 A gate|🪵 A pile of logs|🌉 A little bridge|🐑 Sheep|🥾 Muddy boots"),
  town: spots("📮 A postbox|🚌 A bus|☕ Someone with coffee|⛲ A fountain or statue|🕰️ A clock|🐦 A pigeon|🎸 Someone making music|🏗️ A crane"),
  sea: spots("🐚 A shell|⛵ A sailing boat|🦀 A crab|🕊️ A seagull|🏖️ A sandcastle|🌿 Seaweed|🍟 Chips|🎣 Someone fishing"),
};

// Photos are looked up when a screen is drawn, so games stay small.
let photoMap;
async function fillPhotos() {
  const el = $$("img[data-photo]"); if (!el.length) return;
  photoMap ??= allPhotos().then((a) => new Map(a.map((p) => [p.id, p.data])));
  const m = await photoMap; el.forEach((i) => { const d = m.get(+i.dataset.photo); d ? i.src = d : i.replaceWith("This photo was removed"); });
}

function quiz(g) {
  const n = g.players.length;
  let own = false, seen = false;
  app.innerHTML = `${bar(NAMES[g.kind])}<div class="play"><div class="pad" id="q"></div><div id="end"></div></div>`;
  // First everyone answers, one at a time, with the phone to themselves.
  const drawAsk = () => {
    const who = g.players[g.now], mine = g.asks[g.now], a = mine[g.step];
    $("#chip").textContent = `${g.step + 1} of ${mine.length}`;
    if (!seen) {
      $("#q").innerHTML = "";
      own = !!a.draft?.own; return passTo(who, `Answer ${plural(mine.length - g.step, "question")} about yourself. Don't let the others see!`, () => { seen = true; draw(); });
    }
    $("#q").innerHTML = own
      ? `<p class="note">${esc(who)}, only you can see this</p><h2>Your own question</h2><p>Write it the way you would ask it out loud.</p><input type="text" id="own" maxlength="100" placeholder="Where did I lose my shoes?" aria-label="Your question"><input type="text" id="ans" maxlength="60" placeholder="The right answer" aria-label="The right answer"><input type="text" id="w1" maxlength="60" placeholder="A wrong answer" aria-label="A wrong answer"><input type="text" id="w2" maxlength="60" placeholder="Another wrong answer" aria-label="Another wrong answer"><button class="btn" data-do="save">Save</button><button class="btn light" data-do="own">Back to the other question</button>`
      : `<p class="note">${esc(who)}, only you can see this</p><h2>${esc(toYou(ABOUT[a.q].q))}</h2><input type="text" id="ans" maxlength="60" aria-label="Your answer" placeholder="A short answer" autocomplete="off" enterkeyhint="next"><button class="btn" data-do="save">${g.step + 1 < mine.length ? "Next question" : "Done"}</button><div class="row"><button class="btn light" data-do="swap">Another question</button><button class="btn light" data-do="own">Write my own</button></div>`;
    // What is half typed is kept too, for when someone goes back or the phone rings.
    if (a.draft && a.draft.own === own) $$("#q input").forEach((x) => { x.value = a.draft[x.id] ?? ""; });
    $$("#q input").forEach((x) => x.oninput = () => { a.draft = { own, ...Object.fromEntries($$("#q input").map((i) => [i.id, i.value])) }; });
    $$("#q input").forEach((x) => x.onkeydown = (e) => { if (e.key === "Enter") act("save"); });
  };
  const makeRounds = () => {
    const all = g.asks.map((list, who) => shuffle(list.map((a) => ({ who, q: a.own ?? toMe(ABOUT[a.q].q), right: a.a, opts: shuffle([a.a, ...(a.wrong ?? wrongOnes(a.a, ABOUT[a.q].wrong))], Math.random) })), Math.random));
    // Round the table, so the phone keeps moving.
    g.rounds = all[0].map((_, i) => shuffle(all.map((l) => l[i]), Math.random)).flat();
    for (let i = 1; i < g.rounds.length - 1; i++) if (g.rounds[i].who === g.rounds[i - 1].who) [g.rounds[i], g.rounds[i + 1]] = [g.rounds[i + 1], g.rounds[i]];
    g.r = 0; g.votes = {}; g.open = false; g.now = 0;
  };
  const voters = () => { const o = g.players.map((_, i) => i).filter((i) => i !== g.rounds[g.r].who); return o.map((_, k) => o[(k + g.r) % o.length]); };
  const drawQuiz = () => {
    const t = g.rounds[g.r], who = g.players[t.who] ?? "", photo = t.photo != null, next = voters().find((i) => g.votes[i] == null);
    $("#chip").textContent = `${g.r + 1} of ${g.rounds.length}`;
    $("#q").innerHTML = `${photo ? `<img class="shot" alt="A childhood photo" data-photo="${t.photo}">` : `<p class="note">A question about ${esc(who)}</p>`}<h2>${esc(photo && g.open ? `It's ${t.right}!` : t.q)}</h2>
      <div class="opts">${t.opts.map((o, i) => `<button data-o="${i}" class="${g.open ? o === t.right ? "right" : "dim" : ""}"${g.open ? " disabled" : ""}><span>${esc(o)}</span><small>${voters().filter((v) => g.votes[v] === i).map((v) => `<b>${esc(g.players[v])}</b>`).join("")}</small></button>`).join("")}</div>
      ${g.open ? `<p class="say">${esc(outcome(t))}</p>${photo ? "" : `<p>${esc(who)}, tell them the story behind it!</p>`}<button class="btn" data-do="on">${g.r + 1 < g.rounds.length ? "Next question" : "Who won?"}</button>`
        : next == null ? `<button class="btn gold" data-do="open">Show the answer</button><button class="btn light" data-do="redo">Change the guesses</button>`
        : `<p class="say">${esc(g.players[next])}, what do you think?</p><p class="note">${photo ? who ? `${esc(who)} sits this one out.` : "Tap what they say." : `${esc(who)} holds the phone, reads the question out loud and taps each answer.`}</p>`}
      <div class="who">${g.players.map((p, i) => `<span>${esc(p)} ${g.points[i]}</span>`).join("")}</div>`;
    fillPhotos();
  };
  const outcome = (t) => { const w = voters().filter((v) => t.opts[g.votes[v]] === t.right).map((v) => g.players[v]); return w.length ? w.length === voters().length && w.length > 1 ? "Everyone knew that!" : `${list(w)} knew it!` : "Nobody knew that!"; };
  const draw = () => {
    if (g.done) { $("#q").innerHTML = `<div class="who">${g.players.map((p, i) => `<span>${esc(p)} ${g.points[i]}</span>`).join("")}</div>`; $("#chip").textContent = ""; return ending(g, ""); }
    g.rounds ? drawQuiz() : drawAsk();
  };
  const act = (what) => {
    const list = g.asks?.[g.now], a = list?.[g.step];
    if (what === "own") own = !own;
    else if (what === "swap") { const used = list.map((x) => x.q), left = ABOUT.map((_, i) => i).filter((i) => !used.includes(i)); delete a.draft; a.q = left[Math.floor(Math.random() * left.length)]; }
    else if (what === "save") {
      const v = neat($("#ans").value); if (!v) return toast("Type an answer first.");
      if (own) {
        const q = neat($("#own").value, 100), wrong = [neat($("#w1").value), neat($("#w2").value)];
        if (!q || wrong.some((w) => !w)) return toast("Fill in all four lines, please.");
        if (new Set([v, ...wrong].map((x) => x.toLowerCase())).size < 3) return toast("The answers have to be different.");
        a.own = /[?!]$/.test(q) ? q : q + "?"; a.wrong = wrong;
      }
      a.a = v; own = false; delete a.draft;
      if (++g.step === list.length) { g.step = 0; g.now++; seen = false; if (g.now === n) { makeRounds(); saveIfOpen(g); return passToAll(); } }
    } else if (what === "open") { const t = g.rounds[g.r]; g.open = true; for (const v of voters()) if (t.opts[g.votes[v]] === t.right) g.points[v]++; }
    else if (what === "redo") g.votes = {};
    else if (what === "on") {
      g.votes = {}; g.open = false;
      if (++g.r === g.rounds.length) { const top = Math.max(...g.points); finish(g, g.players.map((name, i) => ({ name, won: g.points[i] === top && top > 0, detail: plural(g.points[i], "right answer") })), 0); }
    }
    saveIfOpen(g); draw(); scrollTo(0, 0);
  };
  const passToAll = () => { draw(); const d = document.createElement("div"); d.className = "pass"; d.innerHTML = `<h1>Now the quiz!</h1><p>Sit together. Whoever the question is about reads it out loud, and the others guess.</p><button class="btn gold">Start the quiz</button>`; app.append(d); $("button", d).onclick = () => d.remove(); };
  $("#q").onclick = (e) => {
    const b = e.target.closest("button"); if (!b || g.done) return;
    if (b.dataset.do) return act(b.dataset.do);
    if (b.dataset.o) { const v = voters().find((i) => g.votes[i] == null); if (v == null) return; g.votes[v] = +b.dataset.o; saveIfOpen(g); draw(); }
  };
  return { draw };
}

function know(g) {
  const names = g.players;
  let seen = false;
  app.innerHTML = `${bar("Know each other")}<div class="play"><div class="pad" id="q"></div><div id="end"></div></div>`;
  const draw = () => {
    const total = g.qs.length;
    if (g.done) {
      const s = g.points[0] + g.points[1], of = total * 2;
      $("#chip").textContent = "";
      $("#q").innerHTML = `<h2>${s} out of ${of} right</h2><p>${s >= of * .8 ? "You know each other inside out." : s >= of * .5 ? "You know each other well, with a few surprises left." : "Plenty left to discover about each other!"}</p>`;
      return ending(g, "");
    }
    const c = CHOICES[g.qs[g.step]];
    $("#chip").textContent = `${g.step + 1} of ${total}`;
    if (g.now < 2) {
      const me = g.now, other = names[1 - me];
      if (!seen) { $("#q").innerHTML = ""; return passTo(names[me], `Pick what you like, and guess what ${other} picks. Don't let ${other} see!`, () => { seen = true; draw(); }); }
      const block = (key, arr) => `<div class="opts">${c.pick.map((p, i) => `<button data-k="${key}" data-o="${i}" aria-pressed="${arr[g.step] === i}"><span>${esc(p)}</span></button>`).join("")}</div>`;
      $("#q").innerHTML = `<h2>${esc(c.q)}</h2><p><b>What do you pick, ${esc(names[me])}?</b></p>${block("mine", g.mine[me])}<p><b>And what does ${esc(other)} pick?</b></p>${block("guess", g.guess[me])}<button class="btn" data-do="next">${g.step + 1 < total ? "Next" : "Done"}</button>`;
    } else {
      const line = (who) => { const pick = g.mine[who][g.step], said = g.guess[1 - who][g.step], ok = pick === said; return `<div class="reveal ${ok ? "right" : ""}"><b>${esc(names[who])}: ${esc(c.pick[pick])}</b><span>${ok ? `${esc(names[1 - who])} knew that!` : `${esc(names[1 - who])} thought: ${esc(c.pick[said])}`}</span></div>`; };
      $("#q").innerHTML = `<h2>${esc(c.q)}</h2>${line(0)}${line(1)}<button class="btn" data-do="on">${g.step + 1 < total ? "Next" : "How did we do?"}</button>`;
    }
  };
  $("#q").onclick = (e) => {
    const b = e.target.closest("button"); if (!b || g.done) return;
    const d = b.dataset, total = g.qs.length;
    if (d.k) g[d.k][g.now][g.step] = +d.o;
    else if (d.do === "next") {
      if (g.mine[g.now][g.step] == null || g.guess[g.now][g.step] == null) return toast(`Pick one for you and one for ${names[1 - g.now]}.`);
      if (++g.step === total) {
        g.step = 0; g.now++; seen = false;
        if (g.now === 2) { saveIfOpen(g); draw(); const p = document.createElement("div"); p.className = "pass"; p.innerHTML = `<h1>Now look together</h1><p>See how well you know each other.</p><button class="btn gold">Show us</button>`; app.append(p); $("button", p).onclick = () => p.remove(); return; }
      }
      scrollTo(0, 0);
    } else if (d.do === "on") {
      if (++g.step === total) {
        g.points = [0, 1].map((w) => g.qs.filter((_, i) => g.guess[w][i] === g.mine[1 - w][i]).length);
        const top = Math.max(...g.points);
        finish(g, names.map((name, i) => ({ name, won: g.points[i] === top && top > 0, detail: `Knew ${g.points[i]} of ${total} about ${names[1 - i]}` })), 0);
      }
    }
    saveIfOpen(g); draw();
  };
  return { draw };
}

function where(g) {
  app.innerHTML = `${bar("Where was this?")}<div class="play"><div class="pad" id="q"></div><div id="end"></div></div>`;
  const totals = (tap) => `<div class="who">${g.players.map((p, i) => tap ? `<button class="btn light" data-p="${i}"${g.out.includes(i) ? " disabled" : ""}>${esc(p)}</button>` : `<span>${esc(p)} ${g.points[i]}</span>`).join("")}</div>`;
  const worth = () => g.shown <= 5 ? 3 : g.shown <= 10 ? 2 : 1;
  const cover = () => { const t = g.list[g.r]; $$(".puzzle i").forEach((x, i) => x.className = g.open || t.order.indexOf(i) < g.shown ? "off" : ""); const w = $("#worth"); if (w) w.textContent = `Now worth ${plural(worth(), "point")}`; };
  const draw = () => {
    if (g.done) { $("#q").innerHTML = ""; $("#chip").textContent = ""; return ending(g, ""); }
    const t = g.list[g.r];
    $("#chip").textContent = `${g.r + 1} of ${g.list.length}`;
    $("#q").innerHTML = `<div class="puzzle"><img class="shot" alt="The photo" data-photo="${t.photo}">${"<i></i>".repeat(16)}</div>` + (g.open
      ? `<h2>${esc(t.place)}${t.year ? `, ${t.year}` : ""}</h2><button class="btn" data-do="on">${g.r + 1 < g.list.length ? "Next photo" : "Who won?"}</button>${totals()}`
      : g.buzz != null ? `<h2>${esc(g.players[g.buzz])}, where was it?</h2><p>The answer is <b>${esc(t.place)}</b>. Don't show the phone!</p><div class="row"><button class="btn" data-do="yes">Right</button><button class="btn light" data-do="no">Not right</button></div>`
      : `<p class="say" id="worth"></p><p>Who knows it? Tap the first one to call out.</p>${totals(true)}<button class="btn light" data-do="open">Nobody knows</button>`);
    cover(); fillPhotos();
  };
  const timer = setInterval(() => { if (!$("#q")) return clearInterval(timer); if (g.done || g.open || g.buzz != null || document.hidden || g.shown >= 16) return; g.shown++; cover(); }, 2500);
  $("#q").onclick = (e) => {
    const d = e.target.closest("button")?.dataset; if (!d || g.done) return;
    if (d.p) g.buzz = +d.p;
    else if (d.do === "yes") { g.points[g.buzz] += worth(); g.buzz = null; g.open = true; }
    else if (d.do === "no") { g.out.push(g.buzz); g.buzz = null; if (g.out.length === g.players.length) g.open = true; }
    else if (d.do === "open") g.open = true;
    else if (d.do === "on") {
      g.shown = 1; g.out = []; g.open = false;
      if (++g.r === g.list.length) { const top = Math.max(...g.points); finish(g, g.players.map((name, i) => ({ name, won: top > 0 && g.points[i] === top, detail: plural(g.points[i], "point") })), 0); }
    }
    saveIfOpen(g); draw();
  };
  return { draw };
}

function timeline(g) {
  const many = g.players.length > 1, total = g.deck.length + g.line.length - 1;
  app.innerHTML = `${bar("Timeline")}<div class="play"><div class="now" id="now"></div><div class="line" id="q"></div><div id="end"></div></div>`;
  const card = (c, year) => `${c.photo != null ? `<img alt="" data-photo="${c.photo}">` : ""}<span>${year ? `<b>${c.y}</b> ` : ""}${esc(c.t)}</span>`;
  const draw = () => {
    const c = g.deck[0], slot = (i) => c && !g.done ? `<button class="slot" data-s="${i}">${i === 0 ? "Before this" : i === g.line.length ? "After this" : "In between"}</button>` : "";
    $("#chip").textContent = g.done ? "" : plural(g.deck.length, "card") + " left";
    $("#now").hidden = !c || !!g.done;
    if (c) $("#now").innerHTML = `${g.last ? `<small role="status">${g.last.ok ? "Right!" : "Not quite."} That was ${g.line[g.last.i].y}.</small>` : ""}<p>${many ? `${esc(g.players[g.now])}, where does this go?` : "Where does this go?"}</p><div class="event">${card(c)}</div>`;
    $("#q").innerHTML = slot(0) + g.line.map((x, i) => `<div class="event${g.last?.i === i ? g.last.ok ? " right" : " late" : ""}">${card(x, true)}</div>${slot(i + 1)}`).join("");
    fillPhotos();
    if (g.done) ending(g, g.points[0] > total / 2 ? "Well done!" : "All in order now");
  };
  $("#q").onclick = (e) => {
    const b = e.target.closest("[data-s]"); if (!b || g.done) return;
    const s = +b.dataset.s, c = g.deck.shift(), ok = (s === 0 || g.line[s - 1].y <= c.y) && (s === g.line.length || g.line[s].y >= c.y);
    const at = ok ? s : g.line.filter((x) => x.y <= c.y).length;
    g.line.splice(at, 0, c); g.last = { i: at, ok };
    if (ok) g.points[g.now]++;
    g.now = (g.now + 1) % g.players.length;
    if (!g.deck.length) { const top = Math.max(...g.points); finish(g, g.players.map((name, i) => ({ name, won: many ? top > 0 && g.points[i] === top : ok, detail: many ? `${g.points[i]} right` : `${g.points[i]} of ${total} right` })), 0); }
    saveIfOpen(g); draw();
    if (g.done) toast(`${ok ? "Right!" : "Not quite."} That was ${c.y}.`);
    if (!g.done) $$(".line .event")[at]?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  return { draw };
}

function bingo(g) {
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], made = () => LINES.filter((l) => l.every((i) => g.got.includes(i)));
  app.innerHTML = `${bar("Walking bingo")}<div class="play"><p class="status" id="st"></p><div class="bingo" id="q">${g.cards.map((c, i) => `<button data-i="${i}"><i>${c.e}</i><span>${esc(c.t)}</span></button>`).join("")}</div><div class="pad" id="fin"><button class="btn light">Finish the walk</button></div><div id="end"></div></div>`;
  const draw = () => {
    const lines = made();
    $$("#q button").forEach((b, i) => { b.setAttribute("aria-pressed", g.got.includes(i)); b.className = lines.some((l) => l.includes(i)) ? "win" : ""; });
    $("#st").textContent = g.done ? "" : lines.length ? "Bingo! Can you find them all?" : "Tap what you see";
    $("#fin").hidden = !!g.done;
    if (g.done) ending(g, g.got.length === 9 ? "You found them all!" : lines.length ? "Bingo!" : "A lovely walk");
  };
  const stop = () => finish(g, [{ name: g.players[0], won: made().length > 0, detail: `Saw ${g.got.length} of 9` }], 0);
  $("#fin button").onclick = () => sure("Finish the walk?", "Finish", () => { stop(); draw(); });
  $("#q").onclick = (e) => {
    const b = e.target.closest("button"); if (!b || g.done) return;
    const i = +b.dataset.i, before = made().length;
    g.got = g.got.includes(i) ? g.got.filter((x) => x !== i) : [...g.got, i];
    if (made().length > before && !before) toast("Bingo! Call it out!");
    if (g.got.length === 9) stop();
    saveIfOpen(g); draw();
  };
  return { draw };
}

/* A crossword from your own words and clues, to play here or to send to someone. */
const cleanWord = (w) => String(w ?? "").normalize("NFD").replace(/[^A-Za-z]/g, "").toUpperCase();
const cleanOwn = (list) => (Array.isArray(list) ? list : []).slice(0, 14).map((e) => ({ word: cleanWord(e?.[0]), clue: neat(e?.[1] ?? "", 80), hint: "" })).filter((e, i, a) => e.word.length > 2 && e.word.length < 12 && e.clue && a.findIndex((x) => x.word === e.word) === i).map((e) => ({ ...e, hint: `${e.clue}. It starts with ${e.word[0]}` }));
const ownPack = () => ({ id: "own", title: "Our crossword", own: true, entries: cleanOwn(store.get("clues", [])) });
function ownScreen() {
  let list = store.get("clues", []), editing = null;
  app.innerHTML = `${bar("Our crossword")}<div class="pad"><p>Make a crossword about your own family. Type an answer and a clue. Then play it here together, or send it to someone.</p>
    <input type="text" id="word" maxlength="20" placeholder="Answer, such as BISCUIT" aria-label="Answer" autocomplete="off" autocorrect="off" spellcheck="false"><input type="text" id="clue2" maxlength="80" placeholder="Clue: the dog that ate the cake" aria-label="Clue" enterkeyhint="done"><button class="btn gold" id="addword">Add</button>
    <div class="recent" id="words"></div><p class="note" id="fit"></p><button class="btn" id="playown">Play on this phone</button><button class="btn light" id="sendown">Send it to someone</button></div>`;
  const entries = () => cleanOwn(list), ready = () => entries().length > 4 && makePuzzle(entries(), dice(1)).words.length > 4;
  const draw = () => {
    $("#words").innerHTML = list.map((e, i) => `<div class="entry"><button data-edit="${i}"><b>${esc(e[0])}</b> ${esc(e[1])}</button><button class="x" data-del="${i}" aria-label="Remove ${esc(e[0])}">×</button></div>`).join("");
    const n = entries().length, fit = n > 1 ? makePuzzle(entries(), dice(1)).words.length : n;
    $("#fit").textContent = n < 5 ? `Add at least ${plural(5 - n, "more word").replace("words", "words")} to make a puzzle.` : fit < 5 ? "These words share too few letters. Add a few more." : fit < n ? `${fit} of your ${n} words fit together. Words with more common letters help.` : `All ${n} words fit together.`;
    $("#playown").disabled = $("#sendown").disabled = !ready();
    $("#addword").textContent = editing == null ? "Add" : "Save";
  };
  const add = () => {
    const w = cleanWord($("#word").value), c = neat($("#clue2").value, 80);
    if (w.length < 3 || w.length > 11) return toast("The answer needs 3 to 11 letters.");
    if (!c) return toast("Type a clue as well.");
    if (list.some((e, i) => e[0] === w && i !== editing)) return toast("You already have that word.");
    if (editing == null && list.length >= 14) return toast("Fourteen words is the most that fits.");
    if (editing == null) list = [...list, [w, c]]; else list[editing] = [w, c];
    editing = null; store.set("clues", list); $("#word").value = $("#clue2").value = ""; draw(); $("#word").focus();
  };
  $("#addword").onclick = add;
  $("#word").onkeydown = (e) => { if (e.key === "Enter") $("#clue2").focus(); };
  $("#clue2").onkeydown = (e) => { if (e.key === "Enter") add(); };
  $("#words").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.edit) { editing = +b.dataset.edit; $("#word").value = list[editing][0]; $("#clue2").value = list[editing][1]; draw(); $("#clue2").focus(); scrollTo(0, 0); }
    else sure("Remove this word?", "Remove it", () => { list = list.filter((_, i) => i !== +b.dataset.del); editing = null; store.set("clues", list); draw(); });
  };
  $("#playown").onclick = () => go("setup", { kind: "crossword", pack: "own" });
  $("#sendown").onclick = () => sendLink("I made a crossword for you!", makeLink({ kind: "crossword", id: Math.random().toString(36).slice(2), seed: newSeed(), players: [me], score: 0, pack: "own", gift: true }));
  draw();
}
