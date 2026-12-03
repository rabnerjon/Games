// heritage.test.js — tests for the Founders' Quiz question bank.

test('exactly 8 questions', () => assertEqual(CQ.heritage.QUESTIONS.length, 8));

test('each question has 4 unique choices and a valid answer', () => {
  CQ.heritage.QUESTIONS.forEach((q, i) => {
    assertEqual(q.choices.length, 4, 'q' + i + ' choices');
    assertEqual(new Set(q.choices).size, 4, 'q' + i + ' unique choices');
    assertTrue(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, 'q' + i + ' answer index');
    assertTrue(typeof q.q === 'string' && q.q.length > 10, 'q' + i + ' question text');
  });
});

test('each question has a fact and a source', () => {
  CQ.heritage.QUESTIONS.forEach((q, i) => {
    assertTrue(typeof q.fact === 'string' && q.fact.length > 10, 'q' + i + ' fact');
    assertTrue(typeof q.source === 'string' && q.source.length > 3, 'q' + i + ' source');
  });
});

test('all 8 sources are distinct', () =>
  assertEqual(new Set(CQ.heritage.QUESTIONS.map((q) => q.source)).size, 8));

test('heritage scoring', () => {
  assertEqual(CQ.heritage.scoreFor(true), 100);
  assertEqual(CQ.heritage.scoreFor(false), 0);
});
