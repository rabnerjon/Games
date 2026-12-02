// gospel.test.js — tests for the Doctrinal Mastery Race.

test('five rounds covering all four volumes', () => {
  const R = CQ.gospel.ROUNDS;
  assertEqual(R.length, 5);
  const vols = new Set(R.map((r) => r.volume));
  ['OT', 'NT', 'BoM', 'D&C'].forEach((v) => assertTrue(vols.has(v), 'has ' + v));
});

test('choices are unique and include the ref', () => {
  CQ.gospel.ROUNDS.forEach((r, i) => {
    assertEqual(r.choices.length, 4, 'round ' + i + ' choices');
    assertEqual(new Set(r.choices).size, 4, 'round ' + i + ' unique');
    assertEqual(r.choices[r.answer], r.ref, 'round ' + i + ' answer');
    assertTrue(r.phrase && r.doctrine, 'round ' + i + ' text');
  });
});

test('faster is worth more', () => {
  assertEqual(CQ.gospel.ROUND_MS, 10000);
  assertEqual(CQ.gospel.scoreFor(true, 10000), 200);
  assertEqual(CQ.gospel.scoreFor(true, 0), 100);
  assertEqual(CQ.gospel.scoreFor(true, 5000), 150);
  assertEqual(CQ.gospel.scoreFor(false, 9000), 0);
});

test('running out of time reveals the answer', async () => {
  const root = document.createElement('div');
  const cleanup = CQ.games.gospel.start(root, () => {});
  await wait(CQ.gospel.ROUND_MS + 500);
  const fb = root.querySelector('.feedback');
  assertTrue(fb && fb.style.display !== 'none', 'feedback shown after timeout');
  assertTrue(root.querySelector('.choice.right'), 'correct ref highlighted');
  cleanup();
});

test('cleanup stops the timer', async () => {
  const root = document.createElement('div');
  let finished = false;
  const cleanup = CQ.games.gospel.start(root, () => { finished = true; });
  cleanup();
  const before = root.innerHTML;
  await wait(CQ.gospel.ROUND_MS + 500);
  assertEqual(finished, false, 'finish never called');
  assertTrue(root.innerHTML === before, 'no DOM updates after cleanup');
});
