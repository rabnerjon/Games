// shell.test.js — tests for presenter shortcuts and the overlay (game window) manager.

test('number keys open games in order', () => {
  assertEqual(CQ.keyToAction('1', 'BODY'), { type: 'open', id: 'calc' });
  assertEqual(CQ.keyToAction('2', 'BODY'), { type: 'open', id: 'cs' });
  assertEqual(CQ.keyToAction('3', 'BODY'), { type: 'open', id: 'cyber' });
  assertEqual(CQ.keyToAction('4', 'BODY'), { type: 'open', id: 'ah' });
  assertEqual(CQ.keyToAction('5', 'BODY'), { type: 'open', id: 'gospel' });
  assertEqual(CQ.keyToAction('0', 'BODY'), { type: 'end' });
  assertEqual(CQ.keyToAction('x', 'BODY'), null);
});

test('shortcuts ignored while typing', () => {
  ['1', '0', 'h', 'm'].forEach((k) => {
    assertEqual(CQ.keyToAction(k, 'INPUT'), null, k + ' in INPUT');
    assertEqual(CQ.keyToAction(k, 'TEXTAREA'), null, k + ' in TEXTAREA');
  });
  assertEqual(CQ.keyToAction('Escape', 'INPUT'), { type: 'close' });
});

test('H and M are case-insensitive', () => {
  assertEqual(CQ.keyToAction('H', 'BODY'), { type: 'help' });
  assertEqual(CQ.keyToAction('h', 'BODY'), { type: 'help' });
  assertEqual(CQ.keyToAction('M', 'BODY'), { type: 'mute' });
  assertEqual(CQ.keyToAction('m', 'BODY'), { type: 'mute' });
});

test('finish marks the game passed once and cleanup runs on close', () => {
  // Use a throwaway overlay element so the test doesn't need the real page.
  const host = document.createElement('div');
  CQ.useOverlayElement(host);
  CQ.state = CQ.createState();
  CQ.storage = fakeStorage();

  let finishFn = null, cleanups = 0, progress = 0;
  CQ.onProgress(() => { progress++; });
  CQ.registerGame({
    id: 'calc', title: 'Fake', className: 'Fake 101',
    start(root, finish) { finishFn = finish; return () => { cleanups++; }; }
  });

  CQ.openGame('calc');
  assertTrue(CQ.isOverlayOpen(), 'overlay open');
  finishFn({ score: 300, max: 500, learned: 'x' });
  finishFn({ score: 500, max: 500, learned: 'x' }); // second call must be ignored
  assertTrue(CQ.state.passed.calc, 'passed');
  assertEqual(CQ.state.scores.calc, 300);
  assertEqual(progress, 1, 'onProgress fired once');
  assertEqual(JSON.parse(CQ.storage.getItem(CQ.STORAGE_KEY)).passed.calc, true, 'saved');

  CQ.closeOverlay();
  assertEqual(cleanups, 1, 'cleanup ran once');
  assertEqual(CQ.isOverlayOpen(), false);
  CQ.closeOverlay(); // closing twice is harmless
  assertEqual(cleanups, 1);
});

test('opening another game runs the first one\'s cleanup', () => {
  const host = document.createElement('div');
  CQ.useOverlayElement(host);
  let a = 0;
  CQ.registerGame({ id: 'cs', title: 'A', className: 'A', start() { return () => { a++; }; } });
  CQ.registerGame({ id: 'cyber', title: 'B', className: 'B', start() { return () => {}; } });
  CQ.openGame('cs');
  CQ.openGame('cyber');
  assertEqual(a, 1);
  CQ.closeOverlay();
});
