/* Ashes of Hollowmere — ACT 2: THE GILDED EYE.
   After Varkhul falls, a road opens east from his castle to the city of
   Vellmark, where the Gilded Conclave sold him his immortality. Ten new
   places, new monsters, items, spells and people, and a new final boss:
   High Magister Isolde Varn. Loaded after mere.js and before game.js. */
'use strict';
// ============================================================================
// WHAT THIS FILE IS (a beginner's guide)
// ============================================================================
// Like mere.js, this expansion keeps ALL of its content in one file. It adds
// entries to the shared catalogue, window.GameData, using Object.assign
// (which copies every property of one object into another).
//
// game.js has a few small hooks for Act 2 (search it for "ACT 2"): the
// "Act 1 Complete" screen when Varkhul dies, Isolde's special fight rules,
// the true ending, a "True victories" record, and names for the new map
// levels (from LEVEL_NAMES_EXTRA below). Everything else lives here.
//
// Changes to original places are small and additive (bottom of this file):
//   - the castle gatehouse gets a road east, locked until Varkhul is dead
//   - Varkhul now drops his iron crown, the clue that starts Act 2
//
// HOW THE REGION FITS TOGETHER
//   Castle Gate -> King's Road -> Vellmark Gate (bribe, show the crown...)
//     King's Road down: a storm culvert into the Undercity (the sneaky way in)
//   Vellmark Gate -> Market Square (the hub: shop, the town crier)
//     Market south: Temple of the Dawn (Mother Vesna, the Ledger quest)
//     Market east:  Tanners' Row -> down into the Undercity (Pell the smuggler)
//     Market north: the Gilded Spire's foyer (a gilded guard)
//       Foyer up:   the Magister's Sanctum (the final boss)
//       Foyer down: the Archive (a warded door) -> north: the Vault
//       Undercity west: through a grate into the Archive (the back way)
//
// THE BIG IDEA: Isolde heals herself in battle by spending the Conclave's
// gold. Empty her vault first, and she can't. (Just like smashing Varkhul's
// jar before fighting him in Act 1, but here it makes the fight easier
// instead of possible.)
//
// FLAGS this file uses (true/false notes saved with the game):
//   vell_admitted, grate_open, spire_found, spire_unsealed, vault_emptied,
//   ledger_delivered, isolde_dead (set by game.js), lich_dead (from Act 1)
// ============================================================================
(function () {
  const D = window.GameData;
  // Same helpers as rooms.js and mere.js (each file keeps its own copies).
  const has = (noun, re) => re.test(noun || '');
  const a = (s) => s.replace(/^\n/, '').replace(/\n\s*$/, '');

  // ---------------------------------------------------------------- VERBS
  // 'show' - show something to someone ("show crown to guard")
  D.EXTRA_VERBS = Object.assign(D.EXTRA_VERBS || {}, {
    show: ['show', 'present', 'flash', 'brandish'],
  });

  // Names for the new map levels (game.js adds these to its own list).
  D.LEVEL_NAMES_EXTRA = { 3: 'The Gilded Spire', '-3': 'Under Vellmark' };

  // ------------------------------------------------------------------ ART
  Object.assign(D.ART, {
    vell_gate: a(String.raw`
        |>           |>           |>
       /^\    ______/^\______    /^\
      |[ ]|  |  _   _   _   |   |[ ]|
      |   |__| | | | | | |  |___|   |
      |   |  |  _________   |   |   |
      |   |  | |  (o)    |  |   |   |
      |___|__|_|_________|__|___|___|
`),
    market: a(String.raw`
      _/\_      _/\_       _/\_     _/\_
     |____|    |____|  o  |____|   |____|
      |  |  ()  |  |  /|\  |  |  []  |  |
    ~~~~~~~~~~~~~~~~~~/ \~~~~~~~~~~~~~~~~~
      :  .   :   .   :   .   :   .   :
`),
    spire: a(String.raw`
                   /\
                  /()\
                 /____\
                 |    |
                 | () |
               __|    |__
              |  |    |  |
              |__|____|__|
`),
    vault: a(String.raw`
      .--------------------------.
      |  $$$   $$$    $$$   $$$  |
      | $$$$$ $$$$$  $$$$$ $$$$$ |
      |__________________________|
`),
    magister: a(String.raw`
         *    .   (o)   .    *
             .   /   \   .
        .       | === |       .
          ______|_____|______
         /                   \
`),
    gilded_guard: a(String.raw`
           ___
          [(o)]
         __| |__
        |  |=|  |
        |__|=|__|
          || ||
`),
    noble: a(String.raw`
           _____
          / o o \
          \  ~  /
        ___)   (___
       /  { $$$ }  \
`),
    adept: a(String.raw`
            /\
           /  \
          ( oo )
          /|##|\
         / |##| \
`),
    isolde: a(String.raw`
            .-"""-.
           / (o)   \
          |  ^   ^  |
           \  ---  /
         ___)     (___
        / $  GOLD  $  \
       /_______________\
`),
  });

  // --------------------------------------------------------------- SPELLS
  // Both use spell types the engine already knows ('attack' and 'poison').
  Object.assign(D.SPELLS, {
    dawnlight: { name: 'Dawnlight', kw: ['dawnlight', 'dawn', 'sunrise'], mp: 12, type: 'attack', dmg: [14, 20], undead: 2,
      msg: 'You raise your hand and the first light of morning pours out of it, searing {e} for {d} damage!',
      desc: 'The light of a new day. Heavy damage, doubled against the undead.' },
    leaden_curse: { name: 'Leaden Curse', kw: ['leaden', 'lead', 'curse'], mp: 9, type: 'poison', turns: 4, tick: 7,
      msg: 'You strike and whisper the Conclave\'s own curse. The gold in their blood turns slowly to lead!',
      desc: 'Strike, and turn the gold in your enemy\'s blood to lead. Hurts them for 4 turns.' },
  });

  // ---------------------------------------------------------------- ITEMS
  Object.assign(D.ITEMS, {
    // Dropped by Varkhul. Its seal is the clue that starts Act 2.
    iron_crown: { name: 'battered iron crown', kw: ['crown', 'iron', 'battered', 'seal'], type: 'treasure', value: 0,
      desc: "Varkhul's crown: plain iron, dented, still faintly cold. Stamped inside the band is a seal that isn't his: a gilded eye. Under it, in tiny letters: 'PAID IN FULL — THE GILDED CONCLAVE, VELLMARK.'" },
    conclave_ledger: { name: 'Conclave ledger', kw: ['ledger', 'book', 'conclave', 'accounts'], type: 'note', value: 0,
      desc: "A heavy ledger bound in gold-stamped leather. 'read' it.",
      text: "Column after column of names, each with a price. LORD HADRIC: 900 gold, forty more years. LADY OSSIN: 1,200 gold, the treatment renewed. VARKHUL OF DUSKHOLM: one kingdom, paid in full — 'first trial; results promising; side effects (undeath, bad temper) noted.' In the margin, in a neat, cold hand: 'The poor of Tanners' Row will make up the difference. They always do. — I.V.'" },
    conclave_gold: { name: 'heap of Conclave gold', kw: ['gold', 'coins', 'heap', 'hoard', 'vault', 'treasure'], type: 'gold', amount: 150,
      desc: 'Gold coins stamped with a staring eye, heaped higher than your head. Isolde\'s war chest.' },
    vellmark_blade: { name: 'Vellmark sabre', kw: ['sabre', 'saber', 'vellmark', 'sword', 'blade'], type: 'weapon', dmg: [9, 14], value: 120,
      desc: 'A city blade: light, sharp and much too well made for the people who usually carry one.' },
    brigandine: { name: 'brigandine', kw: ['brigandine', 'armor', 'armour', 'coat'], type: 'armor', def: 8, value: 140,
      desc: 'A coat of small steel plates riveted inside velvet. Very fashionable, very hard to stab.' },
    scroll_dawnlight: { name: 'scroll of dawnlight', kw: ['scroll', 'dawnlight', 'dawn'], type: 'scroll', spell: 'dawnlight', value: 60,
      desc: "A scroll that is warm to the touch, written in gold ink. 'read' it to learn Dawnlight." },
    scroll_leaden: { name: 'scroll of leaden curse', kw: ['scroll', 'leaden', 'lead', 'curse'], type: 'scroll', spell: 'leaden_curse', value: 45,
      desc: "A Conclave scroll, heavy as a brick. 'read' it to learn the Leaden Curse." },
  });

  // -------------------------------------------------------------- ENEMIES
  // Sized for a hero who has just beaten Varkhul (about level 8-10).
  Object.assign(D.ENEMIES, {
    highwayman: { name: 'highwayman', kw: ['highwayman', 'robber', 'bandit', 'thief'], hp: 55, dmg: [6, 11], def: 3, xp: 55, gold: [10, 25], art: 'bandit', aggressive: true,
      intro: "A masked rider blocks the road. 'Your gold or your life! ...Wait. Aren't you the one who killed the Hollow King?' A pause. 'Your gold AND your life, then. You must have loads.'",
      hits: ['The highwayman slashes at you from the saddle ({d} damage).', 'The highwayman fires a pistol-crossbow at you ({d} damage).'] },
    plague_rats: { name: 'swarm of plague rats', kw: ['rats', 'rat', 'swarm', 'plague'], hp: 50, dmg: [5, 9], def: 1, xp: 45, gold: [2, 6], art: 'rat', aggressive: true, poison: 0.3,
      intro: 'The dark ahead of you squeaks, then surges. Hundreds of rats, every one of them sick and angry.',
      hits: ['The rats swarm up your legs, biting ({d} damage).', 'A rat drops on your neck from a pipe ({d} damage).'] },
    gilded_guard: { name: 'gilded guard', kw: ['guard', 'gilded', 'soldier'], hp: 75, dmg: [7, 12], def: 6, xp: 70, gold: [10, 20], art: 'gilded_guard', aggressive: true,
      intro: "A guard in gold-plated armor steps away from the stair. 'The High Magister is not receiving visitors.' He draws his sword. 'Ever again, in your case.'",
      hits: ['The gilded guard cuts at you with a gleaming sword ({d} damage).', 'The guard rams you with his golden shield ({d} damage).'],
      death: 'The gilded guard topples with a crash like a dropped cutlery drawer. The stair up is clear.' },
    clockwork_sentinel: { name: 'clockwork sentinel', kw: ['sentinel', 'clockwork', 'construct', 'automaton', 'golem'], hp: 85, dmg: [8, 13], def: 9, xp: 85, gold: [0, 0], art: 'golem', aggressive: true,
      intro: 'Something big ticks in the corner of the vault, then unfolds: a brass sentinel with a gilded eye for a face. TRESPASS, it says. TRESPASS. TRESPASS.',
      hits: ['The sentinel brings down a brass fist ({d} damage).', 'Gears whir and the sentinel swings a blade-arm at you ({d} damage).'],
      death: 'The sentinel winds down with a long, sad grinding noise and goes still. Behind it, the gold glitters.' },
    deathless_noble: { name: 'deathless noble', kw: ['noble', 'deathless', 'lord', 'lady'], hp: 65, dmg: [6, 12], def: 3, xp: 70, gold: [15, 35], art: 'noble', aggressive: true, undead: true, drain: 5,
      intro: "A noble in moth-eaten silk shuffles out from between the shelves. His skin is grey, his eyes are greedy, and he has very clearly been dead for some time. 'I PAID for this,' he moans. 'I paid for FOREVER.'",
      hits: ['The deathless noble claws at you with jewelled fingers ({d} damage).', "The noble bites you. It's a very expensive bite ({d} damage)."] },
    conclave_adept: { name: 'Conclave adept', kw: ['adept', 'conclave', 'alchemist', 'mage'], hp: 60, dmg: [7, 13], def: 2, xp: 65, gold: [10, 25], art: 'adept', aggressive: true, drain: 6,
      drops: [{ id: 'scroll_leaden', chance: 1 }],
      intro: "A young alchemist in gold-trimmed robes looks up from a ledger. 'You're not on the list.' He snaps the book shut and lightning crackles between his fingers.",
      hits: ['The adept throws a vial of something that fizzes on your skin ({d} damage).', 'The adept mutters a formula and your armor goes heavy as lead ({d} damage).'] },
    // THE FINAL BOSS. special: 'isolde' tells game.js to use her rules (see
    // SPECIALS in game.js): she heals herself with vault gold, and lashes you
    // with gilded chains every third turn.
    isolde: { name: 'High Magister Isolde Varn', proper: true, kw: ['isolde', 'varn', 'magister', 'high'], hp: 210, dmg: [10, 15], def: 7, xp: 350, gold: [60, 100], art: 'isolde', aggressive: true, special: 'isolde',
      intro: "At the top of the Spire, a woman in white and gold turns from a window overlooking the whole city. 'Ah. The one who broke my first customer.' High Magister Isolde Varn smiles like a banker. 'Varkhul was a trial. I learned everything I needed from him. Now Vellmark's best families will live forever, and it will cost them only everything the poor have.' She lifts a hand and gold coins rise around it. 'Shall we discuss your fee?'",
      hits: ['Isolde flicks a coin at you. It hits like a hammer ({d} damage).', 'A whip of molten gold lashes out from Isolde\'s hand ({d} damage).', "Isolde's ward flares and throws you against the wall ({d} damage)."],
      death: "Isolde staggers, reaches for gold that isn't coming, and looks, for the first time, afraid. 'I only wanted,' she says, 'not to end.' Then she does. Her coins drop all at once, ringing on the floor like a hundred tiny bells." },
  });

  // ---------------------------------------------------------- PUZZLE HELPERS
  // VELLMARK GATE: three ways in. Bribe the guard, show him Varkhul's crown,
  // or skip the gate entirely through the Undercity (see admit() below too).
  function admit(g, how) {
    if (g.flag('vell_admitted')) { g.print("Sergeant Brask waves you on. 'You're already in, hero. Go on.'", 'npc'); return true; }
    g.set('vell_admitted');
    g.print(how, 'npc');
    g.print('The great gate grinds open. Beyond it, Vellmark: noise, smoke, and a golden spire over everything.', 'desc');
    g.xp(25);
    return true;
  }
  function showCrown(g) {
    if (!g.has('iron_crown')) return false;
    return admit(g, "You hold up Varkhul's iron crown. Sergeant Brask goes pale, then very straight. 'That's — is that HIS? The Hollow King's?' He looks at you, then at the crown, then at his own sword, and decides on a career of not fighting you. 'Welcome to Vellmark, my lord. Lady. Sir. Please go in.'");
  }

  // THE WARDED DOOR in the Spire's foyer. Knock, a rogue's lockpicks, or
  // Varkhul's crown (the ward knows the Conclave's own seal) all open it.
  function unseal(g, how, cls) {
    if (g.flag('spire_unsealed')) { g.print('The warded door already stands open.'); return true; }
    g.set('spire_unsealed');
    g.print(how, cls || 'loot');
    g.xp(20);
    return true;
  }

  // THE GRATE between the Undercity and the archive. Pell opens it for a fee;
  // the Knock spell, a rogue's picks, or a warrior's shoulder work too.
  function openGrate(g, how, cls) {
    if (g.flag('grate_open')) { g.print('The grate is already open.'); return true; }
    g.set('grate_open');
    g.print(how, cls || 'loot');
    g.xp(15);
    return true;
  }

  // ------------------------------------------------------------------ ROOMS
  Object.assign(D.ROOMS, {
    king_road: {
      name: "The King's Road", x: 1, y: -4, z: 0, art: 'road',
      desc: "An old paved road, cracked and green with moss, running east out of the valley. For twenty years nobody has dared to use it. Halfway along stands a little wayshrine with a stone sun carved on it. A storm culvert yawns in the ditch below. The castle is west; the walls of a city rise to the east.",
      exits: { w: 'castle_gate', e: 'vell_gate', d: 'undercity' },
      encounter: { chance: 0.25, pool: ['highwayman'] },
      features: [
        { kw: ['shrine', 'wayshrine', 'sun', 'stone'], text: "A wayshrine to the Dawn. Travellers have left coins, ribbons and one boot. You could 'pray' here." },
        { kw: ['culvert', 'ditch', 'drain', 'pipe'], text: 'A big brick storm drain, running east under the road toward the city. It smells exactly how you think. It would get you into Vellmark without anyone seeing you.' },
        { kw: ['city', 'walls', 'vellmark', 'spire'], text: 'Vellmark: grey walls, a thousand chimneys, and in the middle a single spire covered in gold leaf, like a finger pointing at the sky to say "mine".' },
      ],
      on: {
        pray(g) {
          g.healFull();
          g.print('You kneel at the wayshrine. The morning sun is warm on your back, and your wounds feel like old news. (Health and mana restored.)', 'magic');
          return true;
        },
      },
    },

    vell_gate: {
      name: 'The Gate of Vellmark', x: 2, y: -4, z: 0, art: 'vell_gate',
      desc(g) {
        return 'The city gate is twice as tall as it needs to be, carved with a staring golden eye. ' +
          (g.flag('vell_admitted') ? 'It stands open now. Sergeant Brask nods at you respectfully.' : "It is shut. A sergeant with a ledger and a frown stands in front of it, collecting 'entry fees' that go straight into his own pocket.") +
          ' The King\'s Road leads back west; the city is east.';
      },
      exits: { w: 'king_road', e: 'vell_market' },
      features: [{ kw: ['eye', 'carving', 'gate'], text: "The same gilded eye that's stamped inside Varkhul's crown. Here it is ten feet tall and covered in gold leaf." }],
      canExit(g, dir) {
        if (dir === 'e' && !g.flag('vell_admitted')) return "Sergeant Brask steps in front of you. 'No papers, no entry. Unless you'd like to pay the... entry fee. Fifty gold.' He winks, badly.";
        return null;
      },
      npc: { id: 'brask', name: 'Sergeant Brask', kw: ['brask', 'sergeant', 'guard', 'soldier'],
        desc: 'A big man in a too-small uniform. His ledger is mostly doodles. His purse is very full.',
        talk: [
          "'Entry to Vellmark is fifty gold. It says so right here, in this book, which I wrote.'",
          "'Papers? Bribes? Proof you're somebody important? Any of those will do.'",
          "'The Conclave? Don't ask about the Conclave. Nobody asks about the Conclave. Except them, about you, eventually.'",
          "'There's ways in that don't go past me, I'm told. Not that I'd know. I don't go in drains.'",
        ] },
      on: {
        pay(g) {
          if (g.flag('vell_admitted')) return admit(g);
          if (!g.spend(50)) { g.print("'Fifty gold. You haven't got fifty gold. Come back when you're richer, or more important.'", 'npc'); return true; }
          return admit(g, "Brask makes your fifty gold vanish so smoothly that you're not completely sure you ever had it. 'Entry fee received! Welcome to Vellmark.' (-50 gold)");
        },
        give(g, noun, itemId) {
          if (itemId === 'iron_crown') return showCrown(g);
          return false;
        },
        show(g, noun) {
          if (has(noun, /crown/) || (!noun && g.has('iron_crown'))) {
            if (showCrown(g)) return true;
            g.print("You don't have that to show.", 'sys');
            return true;
          }
          g.print("Brask squints at it. 'Very nice. Fifty gold, please.'", 'npc');
          return true;
        },
      },
      actions: (g) => (g.flag('vell_admitted') ? [] : [{ label: 'Bribe (50g)', cmd: 'bribe', cls: 'gold' }]
        .concat(g.has('iron_crown') ? [{ label: 'Show the crown', cmd: 'show crown' }] : [])),
    },

    vell_market: {
      name: 'Vellmark Market Square', x: 3, y: -4, z: 0, art: 'market',
      desc: "A roaring market square: stalls of silk, spice, swords and suspicious pies. A town crier stands on an upturned barrel, shouting the news. Everything here is for sale, including, judging by the looks you're getting, you. You can 'list' the armorer's wares. The gate is west, a white temple south, Tanners' Row east, and north, above everything, the golden Spire.",
      exits: { w: 'vell_gate', s: 'vell_temple', e: 'tanners_row', n: 'spire_foyer' },
      // Torches, because the Undercity is pitch dark.
      shop: ['vellmark_blade', 'brigandine', 'greater_healing', 'mana_potion', 'scroll_knock', 'torch'],
      features: [
        { kw: ['stalls', 'pies', 'pie', 'silk', 'spice'], text: "A pie seller assures you that the pies contain 'meat'. He will not say which." },
        { kw: ['spire', 'gold', 'tower'], text: 'The Gilded Spire, home of the Conclave. Every window is lit. Its doors are north of the square.' },
      ],
      // Once you're inside, the gate guard doesn't care how you got here.
      onEnter(g) { g.set('vell_admitted'); },
      npc: { id: 'tobin', name: 'Tobin the crier', kw: ['tobin', 'crier', 'barrel', 'man'],
        desc: 'A small man with an enormous voice and a bell he rings at the end of every sentence. DING.',
        talk: [
          "'HEAR YE! The Hollow King of Duskholm is DEAD! Slain by a nobody from nowhere! ...Oh. Hello. DING.'",
          "'HEAR YE! The Gilded Conclave announces a NEW TREATMENT for the deserving rich! Live longer! Live forever! Prices on request! DING.'",
          "'HEAR YE! Another ten gone missing from Tanners' Row this month! Nobody important! DING.' He frowns. 'That's what they told me to say, anyway.'",
          "'HEAR YE! Mother Vesna at the Temple of the Dawn wishes it known that she is NOT a troublemaker and would like everyone to STOP ASKING HER QUESTIONS. DING.'",
        ] },
    },

    vell_temple: {
      name: 'Temple of the Dawn', x: 3, y: -3, z: 0, art: 'chapel',
      desc: "A small white temple whose windows face east. Sunlight fills it like water fills a cup. Cots line the walls, each holding someone thin and sick from Tanners' Row. Mother Vesna moves between them. You can 'pray' here. The market is north.",
      exits: { n: 'vell_market' },
      features: [{ kw: ['cots', 'sick', 'people', 'patients'], text: "The patients are pale and strangely cold. One of them mumbles about 'the gold men' who came at night and took his brother away." }],
      npc: { id: 'vesna', name: 'Mother Vesna', kw: ['vesna', 'mother', 'priestess', 'priest', 'woman'],
        desc: 'A tall, tired woman in sun-yellow robes, with ink on her fingers and steel in her eyes.',
        // The first talk starts the Ledger quest.
        onTalk(g) {
          if (g.questStage('ledger')) return false;
          g.print("Mother Vesna looks at your crown, then at you. 'So the Conclave's first customer finally died. Good.' She lowers her voice. 'People vanish from Tanners' Row, and come back here sick and cold, with less life in them than they left with. The Conclave is taking it, somehow, and selling it to the rich.'", 'npc');
          g.print("'They keep accounts of everything. There's a ledger in the archive under their Spire. Bring it to me, and I can make the whole city see what they are.'", 'npc');
          g.quest('ledger', 1);
          // Already found the ledger before meeting her? Then skip ahead.
          if (g.has('conclave_ledger')) g.quest('ledger', 2);
          return true;
        },
        talk: [
          "'The archive is under the Spire. The door's warded. There's a smuggler in the Undercity who claims to know every way in. His name is Pell. Don't lend him anything.'",
          "'Isolde Varn was a healer once, they say. Then she found out how much people will pay not to die.'",
          "'Pray if you need to. The Dawn always comes back. That's the whole point of it.'",
        ] },
      on: {
        pray(g) {
          g.healFull();
          g.print('You kneel in the sunlight. It soaks into you, warm and patient. (Health and mana restored.)', 'magic');
          return true;
        },
        give(g, noun, itemId) {
          if (itemId !== 'conclave_ledger') {
            if (itemId) { g.print("'Bless you, but give that to someone who needs it.'", 'npc'); return true; }
            return false;
          }
          g.take('conclave_ledger');
          g.set('ledger_delivered');
          g.print("Mother Vesna reads the ledger standing up, faster and faster, her mouth getting thinner. 'Every name. Every price.' She closes it. 'By sundown, every crier in this city will be reading this out. Isolde will have no friends left — only her gold.'", 'npc');
          g.print("She presses a warm scroll into your hands. 'Take the Dawn with you. It's no friend to anything that refuses to die.'", 'npc');
          g.give('scroll_dawnlight');
          g.quest('ledger', 3);
          g.xp(60);
          return true;
        },
      },
    },

    tanners_row: {
      name: "Tanners' Row", x: 4, y: -4, z: 0, art: 'village',
      desc: "The poorest street in Vellmark, all leaning houses and vats of things that used to be cows. Doors are painted with a gold X where someone has been 'collected'. A lot of doors. An iron hatch in the street leads down into the Undercity. The market is west.",
      exits: { w: 'vell_market', d: 'undercity' },
      onEnter(g) { g.set('vell_admitted'); },
      features: [
        { kw: ['doors', 'x', 'cross', 'marks'], text: "Gold paint, still fresh on some of them. Under one, someone has scratched: 'THEY SAID HE'D BE PAID.'" },
        { kw: ['hatch', 'vats', 'smell'], text: 'The smell from the vats is so strong it has its own weather.' },
      ],
    },

    undercity: {
      name: 'The Undercity', x: 4, y: -4, z: -3, art: 'dungeon', dark: true,
      stumble: 'You splash blindly through the dark and walk face-first into a pipe. Something in the water nips your ankle. (-2 health) Maybe find a light.',
      desc(g) {
        return "Old Vellmark, buried under the new one: brick tunnels, black water and the bones of streets. Pell the smuggler has a camp here on a dry ledge. A culvert runs back south to the King's Road, and a hatch leads up to Tanners' Row. To the west, " +
          (g.flag('grate_open') ? 'an iron grate hangs open on a tunnel toward the Spire\'s foundations.' : 'an iron grate blocks a tunnel toward the Spire\'s foundations.');
      },
      exits: { u: 'tanners_row', s: 'king_road', w: 'spire_archive' },
      encounter: { chance: 0.3, pool: ['plague_rats'] },
      features: [{ kw: ['grate', 'bars', 'tunnel'], text: "A rusted iron grate, padlocked. Beyond it, the tunnel climbs toward cellars full of shelves. Pell is watching you look at it." }],
      canExit(g, dir) {
        if (dir === 'w' && !g.flag('grate_open')) return "The grate is locked. Pell clears his throat meaningfully.";
        return null;
      },
      npc: { id: 'pell', name: 'Pell', kw: ['pell', 'smuggler', 'man'],
        desc: 'A cheerful, filthy man in about four coats. He has a key on a string round his neck, and makes sure you notice it.',
        talk: [
          "'Welcome to the real Vellmark! Mind the rats. Don't mind the other rats, they work for me.'",
          "'That grate goes straight into the Conclave's archive. I've got the key. Twenty-five gold and it's open, no questions asked. Say 'pay'.'",
          "'The vault's beyond the archive. Isolde pays for everything out of it. Spells, guards, her own skin. Without that gold she's just a woman in a nice dress.'",
          "'Came in through the culvert, did you? Clever. That's my door. I'll add it to your bill.'",
        ] },
      on: {
        pay(g) {
          if (g.flag('grate_open')) { g.print("'Already open, friend. I don't charge twice. Usually.'", 'npc'); return true; }
          if (!g.spend(25)) { g.print("'Twenty-five gold. I'm a smuggler, not a charity.'", 'npc'); return true; }
          return openGrate(g, "Pell bites your coins, pockets them, and unlocks the grate with a flourish. 'Pleasure doing business. If anyone asks, you came in through the roof.' (-25 gold)", 'npc');
        },
        picklock(g) {
          if (g.cls() === 'rogue' && g.has('lockpicks')) return openGrate(g, "You pick Pell's padlock while he watches. 'Oi! That's my living, that is,' he says, sounding mostly impressed.");
          g.print('This is a good padlock. You would need lockpicks, and the training to go with them.');
          return true;
        },
        knock(g) { openGrate(g, 'The padlock springs open at your spell and drops into the water. Pell looks at the ripples sadly.', 'magic'); },
        push(g, noun) {
          if (noun && !has(noun, /grate|bars/)) return false;
          if (g.flag('grate_open')) { g.print('The grate is already open.'); return true; }
          if (g.cls() === 'warrior') return openGrate(g, 'You grip the bars and heave. The rusted hinges give up before you do. Pell applauds slowly.');
          g.print('You rattle the grate. It rattles back, smugly. Maybe Pell would open it.');
          return true;
        },
      },
      actions: (g) => (g.flag('grate_open') ? [] : [{ label: 'Pay Pell (25g)', cmd: 'pay', cls: 'gold' }]),
    },

    spire_foyer: {
      name: 'The Gilded Spire', x: 3, y: -5, z: 0, art: 'spire',
      desc(g) {
        return 'The foyer of the Conclave\'s Spire is floored in gold and lit by chandeliers the size of carts. A staircase spirals up toward the High Magister\'s chambers. ' +
          (g.flag('spire_unsealed') ? 'A door to the archive stands open, with stairs going down.' : 'A heavy door marked with the gilded eye leads down to the archive; it shimmers with a ward.') +
          ' The market is south.';
      },
      exits: { s: 'vell_market', u: 'magister_sanctum', d: 'spire_archive' },
      enemy: 'gilded_guard',
      onEnter(g) { g.set('spire_found'); },
      features: [{ kw: ['door', 'ward', 'eye', 'archive'], text: "The ward is the Conclave's own magic, keyed to the gilded eye. Something with the Conclave's seal on it might convince it. So might a spell for locks, or very skilled fingers." }],
      canExit(g, dir) {
        if (dir === 'd' && !g.flag('spire_unsealed')) return 'The ward on the archive door hums and pushes you back. It is waiting for something with the Conclave\'s seal.';
        return null;
      },
      on: {
        show(g, noun) {
          if (!has(noun, /crown/) && noun) return false;
          if (!g.has('iron_crown')) { g.print("You don't have that to show."); return true; }
          return unseal(g, "You press Varkhul's crown against the door. The gilded eye stamped inside the band blinks, and so does the one on the door. The ward decides you must be a paying customer and lets you through.", 'magic');
        },
        use(g, noun, itemId) {
          if (itemId !== 'iron_crown') return false;
          return D.ROOMS.spire_foyer.on.show(g, 'crown');
        },
        give(g, noun, itemId) {
          if (itemId !== 'iron_crown') return false;
          return D.ROOMS.spire_foyer.on.show(g, 'crown');
        },
        picklock(g) {
          if (g.cls() === 'rogue' && g.has('lockpicks')) return unseal(g, 'You slide a pick in under the ward, where its magic is thinnest, and tease the lock open. The ward never notices. Wards are like that: all show.');
          g.print('The lock is wrapped in a ward. You would need lockpicks and real skill.');
          return true;
        },
        knock(g) { unseal(g, 'Your spell meets the ward head-on. There is a sound like a slammed book, and the archive door swings open.', 'magic'); },
      },
      actions: (g) => (g.flag('spire_unsealed') || !g.has('iron_crown') ? [] : [{ label: 'Show the crown', cmd: 'show crown', cls: 'magic' }]),
    },

    spire_archive: {
      name: "The Conclave's Archive", x: 3, y: -4, z: -3, art: 'library',
      desc: "Under the Spire, in cellars older than the city, the Conclave keeps its records: shelf after shelf of ledgers, contracts and jars with names on them. Some of the jars glow. Stairs lead up to the foyer, a tunnel east to the Undercity, and a heavy round door stands north.",
      exits: { u: 'spire_foyer', e: 'undercity', n: 'spire_vault' },
      enemy: 'conclave_adept', items: ['conclave_ledger'],
      encounter: { chance: 0.2, pool: ['deathless_noble'] },
      // The warded door opens freely from this side, so getting in here unseals
      // it. Coming in the back way still counts as finding the Spire (journal).
      onEnter(g) { g.set('spire_unsealed'); g.set('spire_found'); },
      // Pell's grate is padlocked on the Undercity side, so it blocks you from here too.
      canExit(g, dir) {
        if (dir === 'e' && !g.flag('grate_open')) return "The tunnel east ends at an iron grate, padlocked from the other side. Through the bars you can see a smuggler's camp, and a smuggler, waving.";
        return null;
      },
      features: [
        { kw: ['jars', 'jar', 'names', 'glow'], text: "Each jar holds a faint, flickering light, labelled with a name and a street: 'TOMAS, TANNERS' ROW.' 'EDDA, TANNERS' ROW.' Years of life, bottled and waiting for a buyer." },
        { kw: ['shelves', 'ledgers', 'contracts'], text: "Contracts for immortality, signed by half the nobility of Vellmark. One, very old, is signed in a cramped, furious hand: VARKHUL." },
        { kw: ['door', 'round', 'vault'], text: 'A round steel door with a gilded eye at its center. It is not locked. Isolde never imagined she would need to lock it from anyone.' },
      ],
      on: {
        take(g, noun) {
          // Taking the ledger moves the side quest on (if you've met Mother Vesna).
          if (has(noun, /ledger|book|accounts|all|everything/) && g.roomHas('conclave_ledger') && g.questStage('ledger') === 1) g.quest('ledger', 2);
          return false; // let the normal "take" do the rest
        },
        break(g, noun) {
          if (!has(noun, /jar|jars/)) return false;
          g.print('You smash a glowing jar. The light inside drifts up through the ceiling, toward Tanners\' Row, like a moth looking for home. You smash the rest. It takes a while. It is worth it.', 'magic');
          g.xp(10);
          return true;
        },
      },
    },

    spire_vault: {
      name: 'The Conclave Vault', x: 3, y: -5, z: -3, art: 'vault',
      desc(g) {
        return g.flag('vault_emptied')
          ? 'The vault is empty: just bare stone, a few dropped coins, and the dent where a sentinel stood. Isolde is going to be furious. The archive is south.'
          : "The Conclave's vault: a round stone room where gold is heaped like grain. This is what pays for Isolde's magic, her guards and her endless life. The archive is south.";
      },
      exits: { s: 'spire_archive' },
      enemy: 'clockwork_sentinel', items: ['conclave_gold'],
      on: {
        // Taking the gold empties the vault, so Isolde can't heal from it.
        take(g, noun) {
          if (g.roomHas('conclave_gold') && has(noun, /gold|coins|heap|hoard|treasure|all|everything|vault/)) {
            g.set('vault_emptied');
            g.print("You shovel the Conclave's gold into every pocket, pouch and boot you own. Somewhere far above, someone is going to have a very bad day.", 'loot');
            g.xp(30);
          }
          return false; // let the normal "take" move the gold into your purse
        },
      },
    },

    magister_sanctum: {
      name: "The Magister's Sanctum", x: 3, y: -5, z: 3, art: 'magister',
      desc(g) {
        if (g.flag('isolde_dead')) return 'The top of the Spire is quiet. Coins lie scattered across the floor, and through the great window the sun is coming up over Vellmark. The stair leads down.';
        return 'The top of the Spire: a round white room, open to the sky on one side, with all of Vellmark spread out below like goods in a shop window. Gold coins hang in the air, turning slowly. The stair leads down.';
      },
      exits: { d: 'spire_foyer' },
      enemy: 'isolde',
    },
  });

  // ------------------------------------------------------------- QUESTS
  Object.assign(D.QUESTS, {
    // The Act 2 main quest. Like "The Hollow King", it works out its stage
    // from flags, so it can never get out of step with what you've done.
    // Stage 0 means "not started", so it stays hidden until Varkhul is dead.
    gilded: {
      name: 'The Gilded Eye',
      derive(flag) {
        if (!flag('lich_dead')) return 0;
        if (flag('isolde_dead')) return 5;
        if (flag('vault_emptied')) return 4;
        if (flag('spire_found')) return 3;
        if (flag('vell_admitted')) return 2;
        return 1;
      },
      stages: {
        1: "Varkhul's crown bears a seal: a gilded eye, the mark of the Gilded Conclave of Vellmark. Follow the King's Road east from the castle gatehouse to the city.",
        2: "You are inside Vellmark. The Conclave's Gilded Spire stands north of the market square. Mother Vesna at the Temple of the Dawn may know more.",
        3: "High Magister Isolde Varn waits at the top of the Spire. She pays for her power from the Conclave vault, below the archive. Empty it first, if you can.",
        4: 'The vault is empty. Climb the Spire and face Isolde.',
      },
      done: 5,
      doneText: 'Isolde Varn is dead, and the Gilded Conclave with her.',
    },
    ledger: {
      name: "Vesna's Proof",
      stages: {
        1: "Mother Vesna wants the Conclave's ledger from the archive under the Spire, as proof of what they are doing.",
        2: 'You have the ledger. Give it to Mother Vesna at the Temple of the Dawn.',
      },
      done: 3,
      doneText: "Every crier in Vellmark is reading out the Conclave's accounts.",
    },
  });

  // ------------------------------------------------ CHANGES TO OLD PLACES
  // The castle gatehouse gets a road east, which only opens once Varkhul is dead.
  const gate = D.ROOMS.castle_gate;
  gate.exits.e = 'king_road';
  const gateDesc = gate.desc;
  gate.desc = (g) => gateDesc(g) + (g.flag('lich_dead')
    ? " With the curse lifted, the grave-mist to the east has burned away, revealing an old road that leads east out of the valley."
    : ' To the east, a wall of cold grave-mist hides whatever lies that way.');
  const gateCanExit = gate.canExit;
  gate.canExit = (g, dir) => {
    if (dir === 'e' && !g.flag('lich_dead')) return 'You step into the grave-mist to the east and find yourself, somehow, walking back out of it. The Hollow King\'s curse will not let you leave the valley while he lives.';
    return gateCanExit(g, dir);
  };

  // Varkhul drops his crown when he dies for good. (It goes into your pack,
  // so this works for saves made before Act 2 existed, too.)
  const lich = D.ENEMIES.lich;
  lich.drops = (lich.drops || []).concat([{ id: 'iron_crown', chance: 1 }]);

  // The sanctum's after-battle description mentioned the crown lying in the
  // ash; now you've picked it up instead.
  const sanctum = D.ROOMS.sanctum;
  const sanctumDesc = sanctum.desc;
  sanctum.desc = (g) => sanctumDesc(g).replace('and a battered iron crown lies in a pile of ash', 'and a pile of ash marks the spot where the Hollow King fell');
})();
