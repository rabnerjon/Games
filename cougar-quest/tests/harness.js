// harness.js — a tiny test runner that works in any browser, no installs needed.
// Each test file calls test('name', fn). A test passes if fn finishes without throwing.
// A test may return a Promise (an "async" test); the runner waits for it.
(function () {
  const tests = [];

  // Register a test to run later.
  window.test = function (name, fn) { tests.push({ name, fn }); };

  // Compare two values by turning them into JSON text (works for objects and arrays).
  window.assertEqual = function (actual, expected, msg) {
    const a = JSON.stringify(actual), e = JSON.stringify(expected);
    if (a !== e) throw new Error((msg ? msg + ': ' : '') + 'expected ' + e + ' but got ' + a);
  };

  window.assertTrue = function (cond, msg) {
    if (!cond) throw new Error((msg ? msg + ': ' : '') + 'expected something truthy but got ' + JSON.stringify(cond));
  };

  // A pretend localStorage made from a plain object, so tests never touch the real one.
  window.fakeStorage = function () {
    const data = {};
    return {
      getItem: (k) => (k in data ? data[k] : null),
      setItem: (k, v) => { data[k] = String(v); },
      removeItem: (k) => { delete data[k]; },
      data
    };
  };

  // Wait a number of milliseconds (for async tests).
  window.wait = function (ms) { return new Promise((r) => setTimeout(r, ms)); };

  // Run every test one after another and print the results on the page.
  window.runTests = async function () {
    const out = document.getElementById('results');
    let passed = 0, failed = 0;
    for (const t of tests) {
      const line = document.createElement('div');
      try {
        await t.fn();
        passed++; line.textContent = 'PASS  ' + t.name; line.className = 'pass';
      } catch (err) {
        failed++; line.textContent = 'FAIL  ' + t.name + ' — ' + (err && err.message); line.className = 'fail';
      }
      out.appendChild(line);
    }
    document.getElementById('summary').textContent = passed + ' passed, ' + failed + ' failed';
    document.title = 'done';
  };

  // If a source script crashes while loading, show it so the failure isn't silent.
  window.addEventListener('error', (e) => {
    const out = document.getElementById('results');
    if (out) { const d = document.createElement('div'); d.className = 'fail'; d.textContent = 'LOAD ERROR  ' + e.message; out.appendChild(d); }
  });
})();
