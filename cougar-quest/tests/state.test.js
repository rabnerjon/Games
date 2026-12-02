// state.test.js — tests for saving and loading the player's semester progress.

test('createState starts with nothing passed', () => {
  const s = CQ.createState();
  assertEqual(CQ.allPassed(s), false);
  assertEqual(CQ.totalScore(s), 0);
  assertEqual(Object.keys(s.passed), ['calc', 'cs', 'cyber', 'ah', 'gospel']);
});

test('markPassed keeps the best score', () => {
  const s = CQ.createState();
  CQ.markPassed(s, 'calc', 300);
  CQ.markPassed(s, 'calc', 100);
  assertEqual(s.scores.calc, 300);
  assertTrue(s.passed.calc);
});

test('allPassed after all five', () => {
  const s = CQ.createState();
  CQ.GAME_IDS.forEach((id) => CQ.markPassed(s, id, 0));
  assertTrue(CQ.allPassed(s));
});

test('save then load round-trips', () => {
  const store = fakeStorage();
  const s = CQ.createState();
  CQ.markPassed(s, 'cyber', 450);
  assertEqual(CQ.saveState(s, store), true);
  assertEqual(CQ.loadState(store), s);
});

test('loadState survives throwing storage', () => {
  const bad = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assertEqual(CQ.loadState(bad), CQ.createState());
  assertEqual(CQ.saveState(CQ.createState(), bad), false);
});

test('loadState ignores bad JSON and old versions', () => {
  const store = fakeStorage();
  store.setItem(CQ.STORAGE_KEY, '{oops');
  assertEqual(CQ.loadState(store), CQ.createState());
  store.setItem(CQ.STORAGE_KEY, '{"version":0}');
  assertEqual(CQ.loadState(store), CQ.createState());
});

test('resetState clears passed and scores', () => {
  const store = fakeStorage();
  const s = CQ.createState();
  CQ.markPassed(s, 'gospel', 900);
  CQ.saveState(s, store);
  assertEqual(CQ.resetState(store), CQ.createState());
  assertEqual(CQ.loadState(store), CQ.createState());
});
