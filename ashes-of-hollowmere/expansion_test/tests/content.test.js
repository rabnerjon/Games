// content.test.js — checks the game's CONTENT (rooms, items, monsters...) for
// mistakes a player would trip over: an exit that leads nowhere, an item that
// doesn't exist, two rooms drawn on the same map square. It also checks the
// Act 2 rules that must never break (e.g. Act 2 stays locked until Varkhul dies).
(function () {
  const D = window.GameData;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // A pretend "g" toolbox (like the one game.js gives rooms), with the flags we choose.
  function fakeG(flags, items) {
    return {
      flag: (f) => (flags || []).includes(f), has: (id) => (items || []).includes(id),
      cls: () => 'warrior', print() {}, set() {}, xp() {},
    };
  }

  test('every exit points to a real room', () => {
    for (const [id, r] of Object.entries(D.ROOMS)) {
      for (const [dir, ex] of Object.entries(r.exits || {})) {
        // An exit is a room id, or { to: id, flag: name } for one that appears later.
        const to = typeof ex === 'string' ? ex : ex.to;
        assertTrue(own(D.ROOMS, to), id + ' exit ' + dir + ' -> ' + to);
      }
    }
  });

  test('no two rooms share map coordinates', () => {
    const seen = {};
    for (const [id, r] of Object.entries(D.ROOMS)) {
      const key = r.x + ',' + r.y + ',' + r.z;
      assertTrue(!seen[key], id + ' and ' + seen[key] + ' both at ' + key);
      seen[key] = id;
    }
  });

  test('every room item, enemy, shop item and art key exists', () => {
    for (const [id, r] of Object.entries(D.ROOMS)) {
      for (const it of r.items || []) assertTrue(own(D.ITEMS, it), id + ' item ' + it);
      for (const it of r.shop || []) assertTrue(own(D.ITEMS, it), id + ' shop ' + it);
      if (r.enemy) assertTrue(own(D.ENEMIES, r.enemy), id + ' enemy ' + r.enemy);
      for (const e of (r.encounter && r.encounter.pool) || []) assertTrue(own(D.ENEMIES, e), id + ' encounter ' + e);
      if (r.art) assertTrue(own(D.ART, r.art), id + ' art ' + r.art);
    }
  });

  test('every enemy art and drop exists', () => {
    for (const [id, e] of Object.entries(D.ENEMIES)) {
      if (e.art) assertTrue(own(D.ART, e.art), id + ' art ' + e.art);
      for (const d of e.drops || []) assertTrue(own(D.ITEMS, d.id), id + ' drop ' + d.id);
    }
  });

  test('every spell named by a scroll exists', () => {
    for (const [id, it] of Object.entries(D.ITEMS)) {
      if (it.type === 'scroll') assertTrue(own(D.SPELLS, it.spell), id + ' teaches ' + it.spell);
    }
  });

  // ------------------------------------------------------------ ACT 2
  const ACT2 = {
    king_road: [1, -4, 0], vell_gate: [2, -4, 0], vell_market: [3, -4, 0], vell_temple: [3, -3, 0],
    tanners_row: [4, -4, 0], spire_foyer: [3, -5, 0], undercity: [4, -4, -3], spire_archive: [3, -4, -3],
    spire_vault: [3, -5, -3], magister_sanctum: [3, -5, 3],
  };

  test('Act 2 rooms exist with pinned coordinates', () => {
    for (const [id, xyz] of Object.entries(ACT2)) {
      assertTrue(own(D.ROOMS, id), 'room ' + id);
      const r = D.ROOMS[id];
      assertEqual([r.x, r.y, r.z], xyz, id + ' coordinates');
    }
  });

  test('castle gate east is blocked until lich_dead', () => {
    const gate = D.ROOMS.castle_gate;
    assertEqual(gate.exits.e, 'king_road', 'east exit');
    assertTrue(typeof gate.canExit(fakeG([]), 'e') === 'string', 'blocked before');
    assertEqual(gate.canExit(fakeG(['lich_dead']), 'e'), null, 'open after');
    // The original postern rule still works.
    assertTrue(typeof gate.canExit(fakeG([]), 'n') === 'string', 'postern still locked');
  });

  test('Vellmark gate east is blocked until admitted', () => {
    const vg = D.ROOMS.vell_gate;
    assertTrue(typeof vg.canExit(fakeG(['lich_dead']), 'e') === 'string', 'blocked before');
    assertEqual(vg.canExit(fakeG(['vell_admitted']), 'e'), null, 'open after');
  });

  // A drop (not an item on the floor) so saves from before Act 2 still get it.
  test('Varkhul drops the iron crown', () => {
    assertTrue(own(D.ITEMS, 'iron_crown'), 'item');
    assertTrue(D.ENEMIES.lich.drops.some((d) => d.id === 'iron_crown' && d.chance === 1), 'always dropped');
    assertTrue(/eye/i.test(D.ITEMS.iron_crown.desc), 'describes the gilded eye');
  });

  test('isolde is the boss', () => {
    const e = D.ENEMIES.isolde;
    assertEqual(e.special, 'isolde', 'special');
    assertTrue(e.hp >= 200, 'hp >= 200');
    assertEqual(D.ROOMS.magister_sanctum.enemy, 'isolde', 'lives in the sanctum');
  });

  test('market has a shop and two new spells exist', () => {
    assertTrue((D.ROOMS.vell_market.shop || []).length >= 3, 'market shop');
    // The original game has 9 spells and the Drowned Mere adds 3; Act 2 adds 2.
    assertTrue(Object.keys(D.SPELLS).length >= 14, 'spell count');
  });

  test('gilded quest derives stages from flags', () => {
    const q = D.QUESTS.gilded;
    const f = (list) => (x) => list.includes(x);
    assertEqual(q.derive(f([])), 0, 'hidden before Act 1 ends');
    assertEqual(q.derive(f(['lich_dead'])), 1, 'starts after the lich');
    assertEqual(q.derive(f(['lich_dead', 'isolde_dead'])), q.done, 'done after Isolde');
    for (let s = 1; s < q.done; s++) assertTrue(typeof q.stages[s] === 'string', 'stage text ' + s);
  });

  test('ledger side quest has every stage', () => {
    const q = D.QUESTS.ledger;
    for (let s = 1; s < q.done; s++) assertTrue(typeof q.stages[s] === 'string', 'stage ' + s);
    assertTrue(typeof q.doneText === 'string', 'done text');
  });

  test('the Undercity grate is locked from both sides', () => {
    const arch = D.ROOMS.spire_archive;
    assertTrue(typeof arch.canExit(fakeG([]), 'e') === 'string', 'archive -> undercity blocked before');
    assertEqual(arch.canExit(fakeG(['grate_open']), 'e'), null, 'open after');
    assertEqual(arch.canExit(fakeG([]), 'u'), null, 'stairs up always fine');
  });

  test('Vesna moves the ledger quest on if you already carry the ledger', () => {
    const calls = [];
    const g = Object.assign(fakeG([], ['conclave_ledger']), {
      questStage: () => 0, quest: (id, st) => calls.push(id + ':' + st),
    });
    D.ROOMS.vell_temple.npc.onTalk(g);
    assertEqual(calls, ['ledger:1', 'ledger:2']);
  });

  test('new map levels are named', () => {
    assertEqual(D.LEVEL_NAMES_EXTRA[3], 'The Gilded Spire');
    assertEqual(D.LEVEL_NAMES_EXTRA['-3'], 'Under Vellmark');
  });
})();
