// hub.test.js — tests for the campus map: doors, walls, and the locked Y Mountain path.

test('one door per game', () => {
  assertEqual(CQ.hub.MAP.doors.map((d) => d.id).sort(), CQ.GAME_IDS.slice().sort());
});

test('TMCB has the calc and cs doors', () => {
  const tmcb = CQ.hub.MAP.buildings.find((b) => b.name === 'TMCB');
  assertTrue(tmcb, 'TMCB exists');
  ['calc', 'cs'].forEach((id) => {
    const d = CQ.hub.MAP.doors.find((x) => x.id === id);
    assertEqual(d.y, tmcb.y + tmcb.h - 1, id + ' on bottom edge');
    assertTrue(d.x >= tmcb.x && d.x < tmcb.x + tmcb.w, id + ' within TMCB');
  });
});

test('each class is in the right building', () => {
  const where = { calc: 'TMCB', cs: 'TMCB', ah: 'Kimball Tower', cyber: 'EB', gospel: 'JSB' };
  CQ.hub.MAP.doors.forEach((d) => {
    const b = CQ.hub.MAP.buildings.find((x) => d.x >= x.x && d.x < x.x + x.w && d.y >= x.y && d.y < x.y + x.h);
    assertEqual(b && b.name, where[d.id], d.id);
  });
});

test('door labels', () => {
  const label = {};
  CQ.hub.MAP.doors.forEach((d) => { label[d.id] = d.label; });
  assertEqual(label, {
    calc: 'Math 112', cs: 'Intro to CS', ah: 'American Heritage',
    cyber: 'Cybersecurity', gospel: 'Jesus Christ & His Everlasting Gospel'
  });
});

test('walls block, doors and spawn do not', () => {
  const s = CQ.createState();
  const tmcb = CQ.hub.MAP.buildings.find((b) => b.name === 'TMCB');
  assertTrue(CQ.hub.isBlocked(tmcb.x, tmcb.y, s), 'building corner blocked');
  assertTrue(CQ.hub.isBlocked(-1, 5, s), 'off map blocked');
  assertEqual(CQ.hub.isBlocked(CQ.hub.MAP.spawn.x, CQ.hub.MAP.spawn.y, s), false, 'spawn open');
  CQ.hub.MAP.doors.forEach((d) => assertEqual(CQ.hub.isBlocked(d.x, d.y, s), false, d.id + ' door open'));
  assertEqual(CQ.hub.doorAt(CQ.hub.MAP.doors[0].x, CQ.hub.MAP.doors[0].y), CQ.hub.MAP.doors[0].id);
  assertEqual(CQ.hub.doorAt(CQ.hub.MAP.spawn.x, CQ.hub.MAP.spawn.y), null);
});

test('every door reachable from spawn', () => {
  const s = CQ.createState();
  CQ.hub.MAP.doors.forEach((d) => assertTrue(CQ.hub.reachable(CQ.hub.MAP.spawn, d, s), d.id));
});

test('Y locked until all passed', () => {
  const s = CQ.createState();
  const y = CQ.hub.MAP.yTile;
  assertTrue(CQ.hub.isYTile(y.x, y.y));
  assertEqual(CQ.hub.reachable(CQ.hub.MAP.spawn, y, s), false);
  CQ.GAME_IDS.forEach((id) => CQ.markPassed(s, id, 0));
  assertTrue(CQ.hub.reachable(CQ.hub.MAP.spawn, y, s));
});

test('Kimball Tower drawn tallest', () => {
  const bs = CQ.hub.MAP.buildings;
  const tallest = Math.max.apply(null, bs.map((b) => b.h));
  assertEqual(bs.filter((b) => b.h === tallest).map((b) => b.name), ['Kimball Tower']);
});

test('clearKeys empties held keys', () => {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
  assertEqual(CQ.hub.heldKeys(), ['ArrowLeft']);
  CQ.hub.clearKeys();
  assertEqual(CQ.hub.heldKeys(), []);
});
