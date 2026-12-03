// ui.js — small helpers for building the game's screens: elements, results cards,
// confetti, and a "shake" effect for wrong answers.
window.CQ = window.CQ || {};

(function (CQ) {
  const ui = (CQ.ui = {});

  // Build an element in one line:
  //   ui.el('button', { class: 'btn', text: 'Go', onclick: fn }, child1, 'some text')
  // Keys starting with "on" become event listeners. Text is always set safely
  // (never as HTML), so nothing typed by the player can turn into page code.
  ui.el = function (tag, attrs) {
    const node = document.createElement(tag);
    const a = attrs || {};
    Object.keys(a).forEach((key) => {
      const val = a[key];
      if (val === undefined || val === null || val === false) return;
      if (key.slice(0, 2) === 'on') node.addEventListener(key.slice(2), val);
      else if (key === 'class') node.className = val;
      else if (key === 'text') node.textContent = val;
      else node.setAttribute(key, val === true ? '' : val);
    });
    for (let i = 2; i < arguments.length; i++) {
      const child = arguments[i];
      if (child === null || child === undefined || child === false) continue;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
  };

  // How many stars (1–3) a score earns.
  ui.starsFor = function (score, max) {
    const ratio = max > 0 ? score / max : 0;
    return ratio >= 0.85 ? 3 : ratio >= 0.5 ? 2 : 1;
  };

  // The card shown when a mini-game ends.
  ui.resultsCard = function (root, info, onContinue) {
    const stars = ui.starsFor(info.score, info.max);
    const btn = ui.el('button', { class: 'btn btn-gold', text: 'Back to campus ▶', onclick: onContinue });
    root.appendChild(ui.el('div', { class: 'results' },
      ui.el('div', { class: 'results-badge', text: '🎓' }),
      ui.el('h2', { text: 'Class passed!' }),
      ui.el('div', { class: 'results-stars', text: '★'.repeat(stars) + '☆'.repeat(3 - stars) }),
      ui.el('div', { class: 'results-score', text: info.score + ' / ' + info.max + ' points' }),
      ui.el('p', { class: 'results-learned' }, ui.el('b', { text: 'What you learned: ' }), info.learned || ''),
      btn));
    btn.focus();
  };

  // A burst of falling paper confetti in BYU colors.
  ui.confetti = function () {
    const layer = ui.el('div', { class: 'confetti-layer' });
    const colors = ['#FFB81C', '#002E5D', '#FFFFFF', '#5B9BD5', '#FFD66B'];
    for (let i = 0; i < 80; i++) {
      const bit = document.createElement('i');
      bit.style.left = Math.random() * 100 + 'vw';
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = Math.random() * 0.4 + 's';
      bit.style.animationDuration = 1.6 + Math.random() * 1.2 + 's';
      bit.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
      layer.appendChild(bit);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 3200);
  };

  // Wiggle an element side to side (used for wrong answers).
  ui.shake = function (node) {
    if (!node) return;
    node.classList.remove('shake');
    void node.offsetWidth; // restart the animation if it was already playing
    node.classList.add('shake');
    setTimeout(() => node.classList.remove('shake'), 500);
  };

  // Shuffle a copy of an array (used to mix up answer choices).
  ui.shuffle = function (list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
})(window.CQ);
