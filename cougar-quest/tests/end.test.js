// end.test.js — tests for the "Semester Complete" end screen.

test('AIMS covers all five classes once, with the exact copy', () => {
  const byId = {};
  CQ.end.AIMS.forEach((a) => { byId[a.id] = a.aim; });
  assertEqual(CQ.end.AIMS.length, 5);
  const expected = {
    gospel: 'Spiritually strengthening',
    calc: 'Intellectually enlarging',
    cyber: 'Character building',
    cs: 'Lifelong learning',
    ah: 'Service and citizenship'
  };
  Object.keys(expected).forEach((id) => assertEqual(byId[id], expected[id], id));
});

test('render shows the closing scripture and the total score', () => {
  const saved = CQ.state;
  CQ.state = CQ.createState();
  CQ.markPassed(CQ.state, 'calc', 500);
  CQ.markPassed(CQ.state, 'ah', 700);
  const root = document.createElement('div');
  CQ.end.render(root);
  CQ.state = saved;
  const text = root.textContent;
  assertTrue(text.indexOf('Seek learning, even by study and also by faith.') !== -1, 'scripture line');
  assertTrue(text.indexOf('D&C 88:118') !== -1, 'reference');
  assertTrue(text.indexOf('1200') !== -1, 'total score');
  assertEqual(root.querySelectorAll('.end-row').length, 5);
  assertEqual(root.querySelectorAll('.end-row.passed').length, 2);
});

test('restart semester wipes progress', () => {
  const savedState = CQ.state, savedStorage = CQ.storage;
  CQ.storage = fakeStorage();
  CQ.state = CQ.createState();
  CQ.markPassed(CQ.state, 'cs', 400);
  const root = document.createElement('div');
  CQ.end.render(root);
  Array.from(root.querySelectorAll('button')).find((b) => /Restart/.test(b.textContent)).click();
  const total = CQ.totalScore(CQ.state);
  CQ.state = savedState; CQ.storage = savedStorage;
  assertEqual(total, 0);
});
