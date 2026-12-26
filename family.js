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
};

function quiz(g) {
  const n = g.players.length;
  let own = false, seen = false;
  app.innerHTML = `${bar("Family quiz")}<div class="play"><div class="pad" id="q"></div><div id="end"></div></div>`;
  // First everyone answers, one at a time, with the phone to themselves.
  const drawAsk = () => {
    const who = g.players[g.now], mine = g.asks[g.now], a = mine[g.step];
    $("#chip").textContent = `${g.step + 1} of ${mine.length}`;
    if (!seen) {
      $("#q").innerHTML = "";
      return passTo(who, `Answer ${plural(mine.length - g.step, "question")} about yourself. Don't let the others see!`, () => { seen = true; draw(); });
    }
    $("#q").innerHTML = own
      ? `<p class="note">${esc(who)}, only you can see this</p><h2>Your own question</h2><p>Write it the way you would ask it out loud.</p><input type="text" id="own" maxlength="100" placeholder="Where did I lose my shoes?" aria-label="Your question"><input type="text" id="ans" maxlength="60" placeholder="The right answer" aria-label="The right answer"><input type="text" id="w1" maxlength="60" placeholder="A wrong answer" aria-label="A wrong answer"><input type="text" id="w2" maxlength="60" placeholder="Another wrong answer" aria-label="Another wrong answer"><button class="btn" data-do="save">Save</button><button class="btn light" data-do="own">Back to the other question</button>`
      : `<p class="note">${esc(who)}, only you can see this</p><h2>${esc(toYou(ABOUT[a.q].q))}</h2><input type="text" id="ans" maxlength="60" aria-label="Your answer" placeholder="A short answer" autocomplete="off" enterkeyhint="next"><button class="btn" data-do="save">${g.step + 1 < mine.length ? "Next question" : "Done"}</button><div class="row"><button class="btn light" data-do="swap">Another question</button><button class="btn light" data-do="own">Write my own</button></div>`;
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
    const t = g.rounds[g.r], who = g.players[t.who], next = voters().find((i) => g.votes[i] == null);
    $("#chip").textContent = `${g.r + 1} of ${g.rounds.length}`;
    $("#q").innerHTML = `<p class="note">A question about ${esc(who)}</p><h2>${esc(t.q)}</h2>
      <div class="opts">${t.opts.map((o, i) => `<button data-o="${i}" class="${g.open ? o === t.right ? "right" : "dim" : ""}"${g.open ? " disabled" : ""}><span>${esc(o)}</span><small>${voters().filter((v) => g.votes[v] === i).map((v) => `<b>${esc(g.players[v])}</b>`).join("")}</small></button>`).join("")}</div>
      ${g.open ? `<p class="say">${esc(outcome(t))}</p><p>${esc(who)}, tell them the story behind it!</p><button class="btn" data-do="on">${g.r + 1 < g.rounds.length ? "Next question" : "Who won?"}</button>`
        : next == null ? `<button class="btn gold" data-do="open">Show the answer</button><button class="btn light" data-do="redo">Change the guesses</button>`
        : `<p class="say">${esc(g.players[next])}, what do you think?</p><p class="note">${esc(who)} holds the phone, reads the question out loud and taps each answer.</p>`}
      <div class="who">${g.players.map((p, i) => `<span>${esc(p)} ${g.points[i]}</span>`).join("")}</div>`;
  };
  const outcome = (t) => { const w = voters().filter((v) => t.opts[g.votes[v]] === t.right).map((v) => g.players[v]); return w.length ? w.length === n - 1 && n > 2 ? "Everyone knew that!" : `${list(w)} knew it!` : "Nobody knew that!"; };
  const draw = () => {
    if (g.done) { $("#q").innerHTML = `<div class="who">${g.players.map((p, i) => `<span>${esc(p)} ${g.points[i]}</span>`).join("")}</div>`; $("#chip").textContent = ""; return ending(g, ""); }
    g.rounds ? drawQuiz() : drawAsk();
  };
  const act = (what) => {
    const list = g.asks[g.now], a = list[g.step];
    if (what === "own") own = !own;
    else if (what === "swap") { const used = list.map((x) => x.q), left = ABOUT.map((_, i) => i).filter((i) => !used.includes(i)); a.q = left[Math.floor(Math.random() * left.length)]; }
    else if (what === "save") {
      const v = neat($("#ans").value); if (!v) return toast("Type an answer first.");
      if (own) {
        const q = neat($("#own").value, 100), wrong = [neat($("#w1").value), neat($("#w2").value)];
        if (!q || wrong.some((w) => !w)) return toast("Fill in all four lines, please.");
        if (new Set([v, ...wrong].map((x) => x.toLowerCase())).size < 3) return toast("The answers have to be different.");
        a.own = /[?!]$/.test(q) ? q : q + "?"; a.wrong = wrong;
      }
      a.a = v; own = false;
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
