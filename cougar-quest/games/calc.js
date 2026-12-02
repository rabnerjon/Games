// games/calc.js — "Derivative Dash" (Math 112, in the TMCB).
// Five quick rounds, one derivative rule each. Pick the right f′(x) from four choices.
// The wrong choices are the mistakes students really make (like forgetting the chain rule).
// Rules and notation follow the class's "Math 112 Key Rules Summary".
window.CQ = window.CQ || {};

(function (CQ) {
  const calc = (CQ.calc = {});

  calc.ROUNDS = [
    {
      rule: 'Power Rule', f: 'x⁵', formula: '(xⁿ)′ = nxⁿ⁻¹',
      choices: ['5x⁴', '5x⁵', 'x⁴', 'x⁶ / 6'], answer: 0,
      why: 'Bring the exponent down in front, then subtract 1 from it: 5x⁵⁻¹ = 5x⁴.'
    },
    {
      rule: 'Sum & Constant Multiple', f: '3x² + 4x − 7', formula: '(cf)′ = cf′,  (f ± g)′ = f′ ± g′',
      choices: ['6x − 3', '6x + 4', '3x + 4', '6x² + 4'], answer: 1,
      why: 'Take each piece separately: (3x²)′ = 6x, (4x)′ = 4, and a constant like −7 has derivative 0.'
    },
    {
      rule: 'Product Rule', f: 'x² · sin x', formula: '(fg)′ = fg′ + gf′',
      choices: ['2x · cos x', 'x² · cos x', 'x²·cos x + 2x·sin x', 'x²·cos x − 2x·sin x'], answer: 2,
      why: 'With f = x² and g = sin x: f·g′ = x²·cos x and g·f′ = sin x·2x. Remember (fg)′ ≠ f′g′!'
    },
    {
      rule: 'Quotient Rule', f: 'x / (x + 1)', formula: '(f/g)′ = (gf′ − fg′) / g²',
      choices: ['−1 / (x + 1)²', '1 / (x + 1)', '(2x + 1) / (x + 1)²', '1 / (x + 1)²'], answer: 3,
      why: '((x + 1)·1 − x·1) / (x + 1)² = 1 / (x + 1)². Order matters: "low d-high minus high d-low."'
    },
    {
      rule: 'Chain Rule', f: '(3x + 1)⁴', formula: '[f(g(x))]′ = f′(g(x)) · g′(x)',
      choices: ['12(3x + 1)³', '4(3x + 1)³', '12x³', '(3x + 1)³'], answer: 0,
      why: 'Outside first: 4(3x + 1)³. Then multiply by the inside\'s derivative, 3. So 4 · 3 = 12(3x + 1)³.'
    }
  ];

  calc.scoreFor = function (correct) { return correct ? 100 : 0; };

  CQ.registerGame({
    id: 'calc',
    title: 'Derivative Dash',
    className: 'Math 112 · Calculus 1',
    start: function (root, finish) {
      const el = CQ.ui.el;
      let i = 0, score = 0;
      let alive = true;

      function showRound() {
        if (!alive) return;
        const r = calc.ROUNDS[i];
        root.innerHTML = '';

        const dots = el('div', { class: 'progress-dots' });
        calc.ROUNDS.forEach((_, k) => dots.appendChild(el('span', { class: k < i ? 'done' : k === i ? 'now' : '' })));

        const card = el('div', { class: 'calc-card' },
          el('div', { class: 'calc-rule', text: 'Round ' + (i + 1) + ' of 5 · ' + r.rule }),
          el('div', { class: 'calc-q' }, 'Find the derivative of  ', el('span', { class: 'math', text: 'f(x) = ' + r.f })));

        const feedback = el('div', { class: 'feedback', style: 'display:none' });
        const choiceBox = el('div', { class: 'choices' });

        // Shuffle the choices but remember which text is correct.
        const right = r.choices[r.answer];
        CQ.ui.shuffle(r.choices).forEach((text) => {
          const btn = el('button', { class: 'choice math', text: 'f′(x) = ' + text, onclick: () => pick(btn, text) });
          choiceBox.appendChild(btn);
        });

        function pick(btn, text) {
          const ok = text === right;
          score += calc.scoreFor(ok);
          Array.from(choiceBox.children).forEach((b) => {
            b.disabled = true;
            if (b.textContent === 'f′(x) = ' + right) b.classList.add('right');
          });
          if (!ok) { btn.classList.add('wrong'); CQ.ui.shake(card); }
          CQ.audio.play(ok ? 'correct' : 'wrong');

          feedback.className = 'feedback ' + (ok ? 'good' : 'bad');
          feedback.style.display = '';
          feedback.innerHTML = '';
          feedback.appendChild(el('div', { class: 'fb-title', text: ok ? '✔ Nice! That\'s the ' + r.rule + '.' : '✘ Not quite — the answer is f′(x) = ' + right }));
          feedback.appendChild(el('div', { class: 'math fb-formula', text: r.formula }));
          feedback.appendChild(el('div', { text: r.why }));

          const last = i === calc.ROUNDS.length - 1;
          const next = el('button', { class: 'btn btn-navy', text: last ? 'Finish ▶' : 'Next ▶', onclick: () => {
            if (last) finish({ score: score, max: 500, learned: 'A derivative is the slope of a curve at a point — and five rules get you almost anywhere.' });
            else { i++; showRound(); }
          } });
          feedback.appendChild(el('div', { class: 'btn-row' }, next));
          next.focus();
        }

        root.appendChild(dots);
        root.appendChild(card);
        root.appendChild(choiceBox);
        root.appendChild(feedback);
      }

      showRound();
      return function cleanup() { alive = false; };
    }
  });
})(window.CQ);
