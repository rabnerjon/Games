// end.js — the "Semester Complete!" screen at the Y on Y Mountain.
// It ties each class to one of the Aims of a BYU Education and shows the total score.
window.CQ = window.CQ || {};

(function (CQ) {
  const end = (CQ.end = {});

  // One row per class, in presenter-key order (1–5). The aim text is exact copy from the design.
  end.AIMS = [
    { id: 'calc',   className: 'Math 112 · Calculus 1',                aim: 'Intellectually enlarging' },
    { id: 'cs',     className: 'Intro to Computer Science',            aim: 'Lifelong learning' },
    { id: 'cyber',  className: 'Intro to Cybersecurity',               aim: 'Character building' },
    { id: 'ah',     className: 'American Heritage',                    aim: 'Service and citizenship' },
    { id: 'gospel', className: 'Jesus Christ & His Everlasting Gospel', aim: 'Spiritually strengthening' }
  ];

  // Fill root with the end screen. (CQ.openEnd calls this inside an overlay panel.)
  end.render = function (root) {
    const el = CQ.ui.el;
    const state = CQ.state;

    const rows = el('div', { class: 'end-rows' });
    end.AIMS.forEach((a) => {
      const passed = !!state.passed[a.id];
      rows.appendChild(el('div', { class: 'end-row' + (passed ? ' passed' : '') },
        el('span', { class: 'end-star', text: passed ? '★' : '☆', 'aria-label': passed ? 'passed' : 'not passed yet' }),
        el('span', { class: 'end-class', text: a.className }),
        el('span', { class: 'end-aim', text: a.aim })));
    });

    const restart = el('button', { class: 'btn btn-ghost', text: 'Restart semester', onclick: () => {
      CQ.state = CQ.resetState(CQ.storage);
      CQ.fireProgress();
      CQ.closeOverlay();
    } });
    const back = el('button', { class: 'btn btn-gold', text: 'Back to campus', onclick: () => CQ.closeOverlay() });

    root.appendChild(el('div', { class: 'end' },
      el('div', { class: 'end-badge', text: '🎓' }),
      el('h1', { text: 'Semester Complete!' }),
      el('p', { class: 'end-sub', text: 'Five classes, five Aims of a BYU Education' }),
      rows,
      el('div', { class: 'end-total' }, 'Total score: ', el('b', { text: String(CQ.totalScore(state)) }), ' / 3200'),
      el('blockquote', { class: 'end-quote' },
        el('div', { text: '“Seek learning, even by study and also by faith.”' }),
        el('cite', { text: '— D&C 88:118' })),
      el('div', { class: 'btn-row' }, back, restart)));

    CQ.audio.play('fanfare');
    CQ.ui.confetti();
    back.focus();
  };
})(window.CQ);
