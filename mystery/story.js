/* SPOILERS. If you are going to play, stop reading here.
   The whole story. Four characters, any of whom can be the murderer.
   During the blackout three guests were busy with something embarrassing.
   The fourth did their embarrassing thing BEFORE the lights went out, so has no alibi.
   Each exhibit has two versions: `during` (an alibi) and `before` (no alibi). */
"use strict";
const ROLES = [
  {
    id: "captain", name: "Captain Barnacle", short: "the Captain",
    tag: "Thirty years at the helm of the island ferry",
    look: "Wear a cap or a stripy scarf. Say “Ahoy” more often than is needed.",
    motive: "His lordship is about to replace your beloved ferry with a bridge. Thirty years of service, and he told you on a postcard.",
    gossip: "Lord Plumduff was going to scrap the ferry and build a bridge. The Captain found out by postcard.",
    boast: "At dinner you promised his lordship that his portrait would hang above your bed.",
    deed: "You carried your portrait of Lord Plumduff out to the bins and threw it away",
    where: "out in the yard, by the bins",
    shame: "After all those fine words at dinner, you would rather nobody knew.",
    trace: "Every guest was given a framed portrait of Lord Plumduff for Christmas. Three of them are still standing in the hall. The one that is missing belongs to {who}.",
    link: "the missing portrait was the Captain’s",
    place: "The bins in the yard",
    base: "In the bin lies a framed portrait of Lord Plumduff, smiling up at the potato peelings. All four guests got one for Christmas. The snow began the moment the lights went out and stopped when they came back on.",
    during: "A trail of footprints runs from the back door to the bin and back. The prints are half filled with fresh snow.",
    before: "The snow in the yard is perfectly smooth, without a single footprint. The portrait is bone dry under the lid.",
    why_during: "The footprints were half filled with snow, so somebody was out there while it was snowing: during the blackout.",
    why_before: "There were no footprints in the snow, so the portrait was thrown away before it began to fall: before the blackout.",
    confess: "“A bridge!” cries the Captain. “He wanted a BRIDGE! You cannot say Ahoy on a bridge!”"
  },
  {
    id: "doctor", name: "Doctor Thistlewood", short: "the Doctor",
    tag: "Physician, and the sworn enemy of sugar",
    look: "Wear glasses, or a scarf as a stethoscope. Look worried about everyone’s health.",
    motive: "You invented a cure for hiccups. Lord Plumduff put his own name on it and is getting a medal from the King.",
    gossip: "The famous Plumduff Hiccup Cure was really invented by the Doctor. His lordship is getting the medal.",
    boast: "At dinner you gave everybody a twenty-minute lecture on the dangers of sugar.",
    deed: "You ate an entire Christmas pudding in the pantry, on your own, with a serving spoon",
    where: "in the pantry",
    shame: "After that lecture on sugar, you would rather nobody knew.",
    trace: "When you all stood round the body, you saw three raisins and a blob of brandy butter on the sleeve of {who}.",
    link: "the raisins were on the Doctor’s sleeve",
    place: "The pantry",
    base: "A Christmas pudding for eight has been eaten to the last raisin. The serving spoon has been licked clean. The pantry has no window, so without a light you cannot see your own nose in there.",
    during: "Next to the bowl stands a candle, burnt halfway down. The wax is still soft.",
    before: "Next to the bowl stands a brand new candle. The wick is still white. It has never been lit.",
    why_during: "The candle was half burnt, so somebody sat eating by candlelight: during the blackout.",
    why_before: "The candle was never lit, so the pudding was eaten while the electric light still worked: before the blackout.",
    confess: "“Hic,” says the Doctor bitterly. “It was MY cure. Mine! Do you know how long I had to hiccup for that?”"
  },
  {
    id: "chef", name: "Chef Crumpet", short: "the Chef",
    tag: "Ruler of the kitchen, guardian of the gravy",
    look: "Wear an apron or a tea towel. Taste everything and approve of nothing.",
    motive: "Lord Plumduff was going to print your grandmother’s secret gravy recipe on the back of a cereal box.",
    gossip: "His lordship had sold the Chef’s secret gravy recipe to a cereal company.",
    boast: "At dinner you told everybody that you were once ballroom champion of Blackpool.",
    deed: "You practised the waltz in the conservatory, with a mop as your partner",
    where: "in the conservatory",
    shame: "You have never won a dancing prize. You have two left feet, and you would rather nobody knew.",
    trace: "When you all stood round the body, you saw a small green parrot feather in the hair of {who}.",
    link: "the parrot feather was in the Chef’s hair",
    place: "The conservatory",
    base: "A waltz is on the gramophone, the kind you wind up by hand. A mop in a bow tie leans against a chair. This is where Geoffrey the parrot lives. Geoffrey hates the dark. If he has company in the dark, he chatters about it all night. If he is left alone in the dark, he sulks and will not say a word until breakfast.",
    during: "Geoffrey is chattering happily: “One, two, three! One, two, OUCH! Sorry, mop!”",
    before: "Geoffrey is sitting with his face to the wall. He will not say a word, not even for a grape.",
    why_during: "Geoffrey the parrot was chattering, so he had company in the dark: during the blackout.",
    why_before: "Geoffrey the parrot was sulking, so he had been left alone in the dark. The dancing was over before the blackout.",
    confess: "“On a CEREAL box!” sobs the Chef. “Granny’s gravy! Next to a cartoon badger!”"
  },
  {
    id: "magician", name: "The Great Fandango", short: "Fandango",
    tag: "Magician. Has performed for three kings and a bus queue",
    look: "Wear something as a cape. Wave your hands before you answer.",
    motive: "Lord Plumduff was going to explain in the newspaper how you saw a person in half. Your career would be over by Tuesday.",
    gossip: "His lordship was about to tell the newspapers how Fandango’s famous sawing trick works.",
    boast: "At dinner you gave his lordship your word of honour that you would stay out of his private bathroom.",
    deed: "You took a lavender bubble bath in Lord Plumduff’s private bathroom, the one with the golden taps",
    where: "upstairs, in his lordship’s private bath",
    shame: "The door says KEEP OUT in three languages. You would rather nobody knew.",
    trace: "When you all stood round the body, you noticed that {who} had damp hair and smelled strongly of lavender.",
    link: "the damp hair and the smell of lavender were Fandango’s",
    place: "His lordship’s private bathroom",
    base: "Somebody has used the bath with the golden taps. The door says KEEP OUT in three languages. Half a bottle of lavender bubbles is gone.",
    during: "Grimsby was up in the attic, right above it. When the lights came back on, he heard a loud splash below him, and a voice saying “Oh, there’s the soap.”",
    before: "Grimsby passed the door at twenty to nine and heard the last of the water gurgling away. When the lights came back on, the bath was empty and the towel was neatly folded.",
    why_during: "Grimsby heard a splash as the lights came back on, so somebody was sitting in the bath: during the blackout.",
    why_before: "Grimsby heard the bath run empty at twenty to nine, so the bather was finished before the blackout.",
    confess: "“And for my final trick,” sighs Fandango, “I had hoped to disappear.”"
  }
];

const EXTRA = [
  { key: "house", label: "What is the house called?", ph: "Plumduff Hall", def: "Plumduff Hall" },
  { key: "dish", label: "A dish your family always has at Christmas", ph: "roast turkey", def: "roast turkey" },
  { key: "lost", label: "Something that always goes missing at home", ph: "the scissors", def: "the scissors" }
];

/* What somebody reads aloud. d = the family's own details, or the defaults. */
const ACTS = [
  { title: "The Dinner", course: "Nice with the starter", minutes: 10,
    story: d => [
      `Good evening. My name is Grimsby. I am the butler, and before anybody asks: no, it was not me.`,
      `It is Boxing Day at ${d.house}. Snow is on the way. Lord Barnaby Plumduff has invited four guests to dinner. He is rich, he is loud, and he gives everybody the same Christmas present: a framed portrait of himself.`,
      `There was ${d.dish}. There were speeches, all of them his. At half past eight his lordship took a large trifle and withdrew to the library.`,
      `At nine o’clock we found him there, face down in the trifle. Quite dead. It is what he would have wanted, although he would have wanted seconds.`,
      `One of you four did it. Nobody is leaving until we know who. Also, ${d.lost} went missing again. I expect that is unrelated.`
    ],
    talk: "Take turns. Introduce yourself in character: who are you, and how did you know his lordship? Then tell the table the gossip you have heard, and see who starts to blush."
  },
  { title: "The Blackout", course: "Nice with the main course", minutes: 15,
    story: () => [
      `I have been through the evening minute by minute.`,
      `At sixteen minutes to nine I poured his lordship a glass of sherry in the library. I tasted it first, for safety. Twice. It was excellent, and as you can see I am still here.`,
      `At a quarter to nine the snowstorm knocked out the lights. For five minutes the whole house was pitch dark. I spent them in the attic at the fuse box, singing Good King Wenceslas to keep my spirits up. You all heard me. I have had complaints.`,
      `When the lights came back on, the glass was empty and his lordship was in the trifle. In that glass I found traces of Goodnight Slugs, the strongest slug killer in the county. The bottle had been standing in the hall all day, where any of you could have picked it up.`,
      `So the murderer was in the library during those five dark minutes. While you were all looking innocent, I searched the house. Here are my first two discoveries.`
    ],
    talk: "Where was everybody when the lights went out? Ask each other. And who was behind the two exhibits below?"
  },
  { title: "The Evidence", course: "Nice with dessert (perhaps not trifle)", minutes: 15,
    story: () => [
      `I have now searched the rest of the house, and I must say I expected better of you.`,
      `Here are two more discoveries. That makes four, and there are four of you. I leave the arithmetic to you.`,
      `Each of you also noticed something about one of the others. You will find it on your secret card. Now would be a good time to mention it. Unless, of course, you are the murderer.`
    ],
    talk: "Put everything together. Look closely at all four exhibits. Who did what, and when? When you are ready, it is time to vote."
  }
];

const HINTS = [
  "Look at the time. The murderer was in the library during the blackout. So anybody who was busy elsewhere during the blackout is innocent.",
  "Go through the four exhibits one by one. Was it done during the five dark minutes, or before them? Three were done in the dark. One was not.",
  "Now find out who was behind that one exhibit. The secret cards of this round say who gave themselves away. Remember that one person at the table may be lying."
];

/* Private card. Murderer and innocents get the same colours, so nobody can tell from across the table.
   Returns [{h, t}] with plain text. who(roleIndex) gives "Captain Barnacle (Name)". */
function secretCard(g, role, act, who) {
  const r = ROLES[role], guilty = g.culprit === role, n = i => (role + i) % 4;
  if (act === 0) return [
    { h: "You are", t: `${r.name}. ${r.tag}.` },
    { h: "How to play it", t: r.look },
    guilty
      ? { h: "Your secret role", t: "You are the MURDERER. Keep a straight face, right now, while you read this. You are the only one who may lie. Get away with it and you win.", mark: "secret" }
      : { h: "Your secret role", t: "You are INNOCENT. You may dodge a question once, but you may not lie. Find the murderer and you win.", mark: "secret" },
    { h: "Your quarrel with his lordship", t: r.motive },
    { h: `Gossip about ${who(n(3))}`, t: ROLES[n(3)].gossip }
  ];
  if (act === 1) return [
    { h: "What you told everybody", t: r.boast },
    guilty
      ? { h: "What you really did", t: `${r.deed}. That was between half past eight and twenty to nine, while the lights were still on.\n\nThen everything went dark. You felt your way to the library, tipped the Goodnight Slugs into the sherry and tiptoed out again. Nobody saw you.`, mark: "secret" }
      : { h: "What you really did", t: `${r.deed}. You were ${r.where} for the whole blackout, all five minutes of it. ${r.shame}`, mark: "secret" },
    guilty
      ? { h: "What you could say", t: `Dodge first. If they keep asking, say you were ${r.where} during the blackout. That is nearly true, and nearly true is the best sort of lie.` }
      : { h: "If they ask", t: "Dodge the first time. If the same person asks again, you must tell the truth." },
    { h: "A question to ask", t: `Ask ${who(n(2))}: “Where exactly were you when the lights went out?”` }
  ];
  return [
    { h: "What you noticed", t: ROLES[n(1)].trace.replace("{who}", who(n(1))) },
    guilty
      ? { h: "Careful now", t: `Compare the exhibits with your story. One of them can prove that you were not ${r.where} during the blackout. You may keep quiet about what you noticed, twist it, or claim that you were somewhere else entirely. Just look innocent.`, mark: "secret" }
      : { h: "What to do with it", t: "Tell the others, and ask that person to explain. You know that you are innocent yourself, so the murderer is one of the other three.", mark: "secret" }
  ];
}
/* exhibits in order; the murderer's own always comes in the last act */
const exhibit = (g, i) => { const r = ROLES[g.ev[i]]; return { letter: "ABCD"[i], place: r.place, text: r.base, detail: g.ev[i] === g.culprit ? r.before : r.during }; };
if (typeof module !== "undefined") module.exports = { ROLES, EXTRA, ACTS, HINTS, secretCard, exhibit };
