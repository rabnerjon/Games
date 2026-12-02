// cyber.test.js — tests for Login Breaker's pretend database and SQL evaluator.

const ADMIN_PW = 'Y-Mountain-2026!';

test('builds the vulnerable query', () => assertEqual(CQ.cyber.buildQuery('bob', 'pw', 'vulnerable'),
  "SELECT * FROM users WHERE username = 'bob' AND password = 'pw';"));

test('builds the patched query with placeholders', () => assertEqual(CQ.cyber.buildQuery('bob', 'pw', 'patched'),
  'SELECT * FROM users WHERE username = ? AND password = ?;'));

test('normal wrong password fails', () =>
  assertEqual(CQ.cyber.evaluateLogin('admin', 'nope', 'vulnerable').success, false));

test('real password works', () =>
  assertEqual(CQ.cyber.evaluateLogin('admin', ADMIN_PW, 'vulnerable'), { success: true, user: 'admin' }));

test('second user can log in normally', () =>
  assertEqual(CQ.cyber.evaluateLogin('cosmo', 'GoCougs', 'vulnerable'), { success: true, user: 'cosmo' }));

test('comment injection logs in as admin', () =>
  assertEqual(CQ.cyber.evaluateLogin("admin'--", 'x', 'vulnerable'), { success: true, user: 'admin' }));

test('hash comment also works', () =>
  assertEqual(CQ.cyber.evaluateLogin("admin'#", '', 'vulnerable').user, 'admin'));

test('tautology in password field works', () =>
  assertEqual(CQ.cyber.evaluateLogin('', "' OR '1'='1", 'vulnerable').user, 'admin'));

test('tautology in username alone fails (AND binds tighter)', () =>
  assertEqual(CQ.cyber.evaluateLogin("' OR '1'='1", 'x', 'vulnerable').success, false));

test('numeric tautology with comment works', () =>
  assertTrue(CQ.cyber.evaluateLogin("' OR 1=1 --", '', 'vulnerable').success));

test('keywords are case-insensitive', () =>
  assertTrue(CQ.cyber.evaluateLogin("' or 1=1 --", '', 'vulnerable').success));

test('stray quote is a syntax error', () =>
  assertEqual(CQ.cyber.evaluateLogin("admin'", 'x', 'vulnerable').error, 'syntax'));

test('unknown words are a syntax error', () =>
  assertEqual(CQ.cyber.evaluateLogin("' banana --", '', 'vulnerable').error, 'syntax'));

test('patched blocks injection', () =>
  assertEqual(CQ.cyber.evaluateLogin("admin'--", 'x', 'patched').success, false));

test('patched still allows the real password', () =>
  assertTrue(CQ.cyber.evaluateLogin('admin', ADMIN_PW, 'patched').success));

test('cyber scoring', () => {
  assertEqual(CQ.cyber.scoreFor(false), 250);
  assertEqual(CQ.cyber.scoreFor(true), 150);
});
