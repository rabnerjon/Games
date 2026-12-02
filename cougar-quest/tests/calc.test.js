// calc.test.js — tests for Derivative Dash's problem set.

test('calc has five rounds in rule order', () => {
  assertEqual(CQ.calc.ROUNDS.map((r) => r.rule),
    ['Power Rule', 'Sum & Constant Multiple', 'Product Rule', 'Quotient Rule', 'Chain Rule']);
});

test('each calc round has four unique choices and a valid answer', () => {
  CQ.calc.ROUNDS.forEach((r) => {
    assertEqual(r.choices.length, 4, r.rule);
    assertEqual(new Set(r.choices).size, 4, r.rule + ' unique');
    assertTrue(r.answer >= 0 && r.answer <= 3, r.rule + ' answer index');
    assertTrue(r.why && r.why.length > 10, r.rule + ' why');
    assertTrue(r.formula && r.formula.length > 3, r.rule + ' formula');
  });
});

test('calc correct answers match the planned derivatives', () => {
  assertEqual(CQ.calc.ROUNDS.map((r) => r.choices[r.answer]),
    ['5x⁴', '6x + 4', 'x²·cos x + 2x·sin x', '1 / (x + 1)²', '12(3x + 1)³']);
});

test('calc scoring', () => {
  assertEqual(CQ.calc.scoreFor(true), 100);
  assertEqual(CQ.calc.scoreFor(false), 0);
});
