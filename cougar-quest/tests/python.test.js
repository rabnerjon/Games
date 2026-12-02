// python.test.js — tests for Python Puzzles' answer checking.

test('normalize trims, drops spaces outside quotes, and uses double quotes', () => {
  assertEqual(CQ.python.normalize(" 'Cosmo' "), '"Cosmo"');
  assertEqual(CQ.python.normalize('n * 2'), 'n*2');
  assertEqual(CQ.python.normalize('"Hi there"'), '"Hi there"');
  assertEqual(CQ.python.normalize('0, 3'), '0,3');
});

test('four puzzles, one per topic', () => {
  assertEqual(CQ.python.PUZZLES.map((p) => p.topic), ['Variables & print', 'if / else', 'for loops', 'Functions']);
  CQ.python.PUZZLES.forEach((p) => {
    assertTrue(p.code.indexOf('____') !== -1, p.topic + ' has a blank');
    assertTrue(p.hint && p.hint.length > 5, p.topic + ' hint');
  });
});

test('puzzle 1: variables', () => {
  const P = CQ.python.PUZZLES;
  assertEqual(CQ.python.check(P[0], '"Cosmo"'), { ok: true, output: 'Hello, Cosmo' });
  assertEqual(CQ.python.check(P[0], "'Cosmo'").ok, true);
  assertEqual(CQ.python.check(P[0], 'Cosmo'), { ok: false, output: "NameError: name 'Cosmo' is not defined" });
});

test('puzzle 2: if / else', () => {
  const P = CQ.python.PUZZLES;
  assertTrue(CQ.python.check(P[1], '>=').ok);
  assertTrue(CQ.python.check(P[1], '>').ok);
  assertEqual(CQ.python.check(P[1], '<'), { ok: false, output: 'Try again' });
  assertEqual(CQ.python.check(P[1], '='), { ok: false, output: 'SyntaxError: invalid syntax' });
});

test('puzzle 3: for loops', () => {
  const P = CQ.python.PUZZLES;
  assertEqual(CQ.python.check(P[2], '3'), { ok: true, output: '0\n1\n2' });
  assertTrue(CQ.python.check(P[2], '0, 3').ok);
  assertEqual(CQ.python.check(P[2], '2'), { ok: false, output: '0\n1' });
  assertEqual(CQ.python.check(P[2], 'banana'), { ok: false, output: '' });
});

test('puzzle 4: functions', () => {
  const P = CQ.python.PUZZLES;
  assertTrue(CQ.python.check(P[3], '2 * n').ok);
  assertTrue(CQ.python.check(P[3], 'n+n').ok);
  const hardcoded = CQ.python.check(P[3], '42');
  assertEqual(hardcoded.ok, false);
  assertEqual(hardcoded.output, '42');
  assertTrue(/double\(5\)/.test(hardcoded.note || ''), 'explains why 42 is a trap');
});

test('python scoring', () => {
  assertEqual(CQ.python.scoreFor(false), 100);
  assertEqual(CQ.python.scoreFor(true), 50);
});
