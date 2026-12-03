// games/python.js — "Python Puzzles" (Intro to CS, in the TMCB).
// Four tiny programs, each with one blank. Fill the blank so the program prints the target output.
// We don't actually run Python: each puzzle lists the answers that work, plus the output that
// common wrong answers *would* print, so the fake console can show what Python would do.
window.CQ = window.CQ || {};

(function (CQ) {
  const py = (CQ.python = {});

  py.PUZZLES = [
    {
      topic: 'Variables & print',
      code: 'name = ____\nprint("Hello, " + name)',
      target: 'Hello, Cosmo',
      accepted: ['"Cosmo"'],
      mistakes: { 'Cosmo': "NameError: name 'Cosmo' is not defined" },
      hint: 'Text in Python (a "string") needs quotation marks around it.',
      explain: 'A variable is a labeled box for data. "Cosmo" in quotes is a string, so name holds the text Cosmo.'
    },
    {
      topic: 'if / else',
      code: 'score = 85\nif score ____ 70:\n    print("Pass!")\nelse:\n    print("Try again")',
      target: 'Pass!',
      accepted: ['>=', '>'],
      mistakes: { '<': 'Try again', '<=': 'Try again', '=': 'SyntaxError: invalid syntax', '==': 'Try again' },
      hint: 'You want the first branch to run when 85 is bigger than 70. Which comparison operator says "greater than"?',
      explain: 'if checks a condition. 85 >= 70 is True, so Python runs the first branch and skips the else.'
    },
    {
      topic: 'for loops',
      code: 'for i in range(____):\n    print(i)',
      target: '0\n1\n2',
      accepted: ['3', '0,3'],
      mistakes: { '2': '0\n1', '4': '0\n1\n2\n3', '1,3': '1\n2', '0,2': '0\n1' },
      hint: 'range(n) counts from 0 up to — but not including — n.',
      explain: 'range(3) makes 0, 1, 2. The loop runs its body once for each number.'
    },
    {
      topic: 'Functions',
      code: 'def double(n):\n    return ____\n\nprint(double(21))',
      target: '42',
      accepted: ['n*2', '2*n', 'n+n'],
      mistakes: {
        '42': { output: '42', note: 'That prints 42 — but only for 21! What would double(5) return? Use the parameter n.' },
        '21*2': { output: '42', note: 'That prints 42 — but only for 21! What would double(5) return? Use the parameter n.' },
        'n': '21',
        'n*n': '441'
      },
      hint: 'The function gets a number called n. Return n times 2.',
      explain: 'A function packages code to reuse. double(n) works for any number because it uses its parameter n.'
    }
  ];

  // Make answers comparable: trim, remove spaces outside of quotes, and treat ' like ".
  py.normalize = function (s) {
    let out = '', quote = null;
    String(s).trim().split('').forEach((ch) => {
      if (quote) {
        if (ch === quote) { out += '"'; quote = null; } else out += ch;
      } else if (ch === '"' || ch === "'") {
        out += '"'; quote = ch;
      } else if (!/\s/.test(ch)) {
        out += ch;
      }
    });
    return out;
  };

  // Check an answer. Returns { ok, output } and sometimes a { note } explaining a sneaky mistake.
  py.check = function (puzzle, input) {
    const n = py.normalize(input);
    if (puzzle.accepted.indexOf(n) !== -1) return { ok: true, output: puzzle.target };
    const m = puzzle.mistakes[n];
    if (m === undefined) return { ok: false, output: '' };
    if (typeof m === 'string') return { ok: false, output: m };
    return { ok: false, output: m.output, note: m.note };
  };

  // Full points on the first try, half points after a miss.
  py.scoreFor = function (missedBefore) { return missedBefore ? 50 : 100; };

  // Color Python keywords and strings in the code display (always as safe text, never HTML).
  function codeLine(line, el) {
    const span = el('span');
    const re = /("[^"]*"|\b(?:def|return|if|else|for|in|print|range)\b|\d+)/g;
    let last = 0, m;
    while ((m = re.exec(line))) {
      if (m.index > last) span.appendChild(document.createTextNode(line.slice(last, m.index)));
      const tok = m[0];
      const cls = tok[0] === '"' ? 'py-str' : /^\d/.test(tok) ? 'py-num' : (tok === 'print' || tok === 'range') ? 'py-fn' : 'py-kw';
      span.appendChild(el('span', { class: cls, text: tok }));
      last = m.index + tok.length;
    }
    if (last < line.length) span.appendChild(document.createTextNode(line.slice(last)));
    return span;
  }

  CQ.registerGame({
    id: 'cs',
    title: 'Python Puzzles',
    className: 'Intro to Computer Science',
    start: function (root, finish) {
      const el = CQ.ui.el;
      let i = 0, score = 0, alive = true;

      function showPuzzle() {
        if (!alive) return;
        const p = py.PUZZLES[i];
        let missed = false;
        root.innerHTML = '';

        const dots = el('div', { class: 'progress-dots' });
        py.PUZZLES.forEach((_, k) => dots.appendChild(el('span', { class: k < i ? 'done' : k === i ? 'now' : '' })));

        // The code editor, with an input box where the blank is.
        const input = el('input', { class: 'py-blank', type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Fill in the blank' });
        const editor = el('div', { class: 'py-editor' });
        p.code.split('\n').forEach((line, ln) => {
          const row = el('div', { class: 'py-line' }, el('span', { class: 'py-ln', text: String(ln + 1) }));
          const parts = line.split('____');
          row.appendChild(codeLine(parts[0], el));
          if (parts.length > 1) { row.appendChild(input); row.appendChild(codeLine(parts[1], el)); }
          editor.appendChild(row);
        });

        const consoleOut = el('pre', { class: 'py-console', text: '>>> (press Run to see the output)' });
        const message = el('div', { class: 'feedback', style: 'display:none' });
        const hintBtn = el('button', { class: 'btn btn-ghost', text: '💡 Hint', style: 'display:none', onclick: () => {
          message.className = 'feedback'; message.style.display = ''; message.textContent = '💡 ' + p.hint; input.focus();
        } });
        const runBtn = el('button', { class: 'btn btn-gold', text: 'Run ▶', onclick: run });
        // preventDefault stops this same Enter press from also "clicking" the Next button we focus.
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } });

        function run() {
          if (!input.value.trim()) { CQ.ui.shake(input); return; }
          const res = py.check(p, input.value);
          consoleOut.textContent = '>>> ' + (res.output === '' ? '(Hmm, that isn\'t quite what Python expects here — try again!)' : '\n' + res.output);
          consoleOut.className = 'py-console' + (res.ok ? ' ok' : /Error/.test(res.output) ? ' err' : '');
          if (res.ok) {
            score += py.scoreFor(missed);
            CQ.audio.play('correct');
            input.disabled = true; runBtn.disabled = true; hintBtn.style.display = 'none';
            message.className = 'feedback good'; message.style.display = ''; message.innerHTML = '';
            message.appendChild(el('div', { class: 'fb-title', text: '✔ It works! Output matches.' }));
            message.appendChild(el('div', { text: p.explain }));
            const last = i === py.PUZZLES.length - 1;
            const next = el('button', { class: 'btn btn-navy', text: last ? 'Finish ▶' : 'Next puzzle ▶', onclick: () => {
              if (last) finish({ score: score, max: 400, learned: 'Python basics: variables store data, if makes decisions, loops repeat, and functions let you reuse code.' });
              else { i++; showPuzzle(); }
            } });
            message.appendChild(el('div', { class: 'btn-row' }, next));
            next.focus();
          } else {
            missed = true;
            CQ.audio.play('wrong');
            CQ.ui.shake(editor);
            hintBtn.style.display = '';
            message.className = 'feedback bad'; message.style.display = '';
            message.textContent = res.note ? '🤔 ' + res.note : 'Not the target output yet. Change the blank and run again.';
            input.select();
          }
        }

        root.appendChild(dots);
        root.appendChild(el('div', { class: 'py-topic', text: 'Puzzle ' + (i + 1) + ' of 4 · ' + p.topic }));
        root.appendChild(el('div', { class: 'py-target' },
          el('span', { text: 'Make it print:' }), el('pre', { text: p.target })));
        root.appendChild(editor);
        root.appendChild(el('div', { class: 'btn-row' }, runBtn, hintBtn));
        root.appendChild(consoleOut);
        root.appendChild(message);
        input.focus();
      }

      showPuzzle();
      return function cleanup() { alive = false; };
    }
  });
})(window.CQ);
