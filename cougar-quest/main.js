// main.js — the heart of Cougar Quest.
// Everything in the game lives on one shared object called CQ ("Cougar Quest"),
// so the different files can talk to each other without creating lots of globals.
window.CQ = window.CQ || {};

(function (CQ) {
  // ---------------------------------------------------------------------------
  // GAME STATE — which classes you've passed and your best score in each.
  // ---------------------------------------------------------------------------

  // The five mini-games, in the same order as the presenter number keys 1–5.
  CQ.GAME_IDS = ['calc', 'cs', 'cyber', 'ah', 'gospel'];

  // The name we save progress under in the browser's localStorage.
  CQ.STORAGE_KEY = 'cougarQuest.v1';

  // A brand-new semester: nothing passed, every score 0.
  CQ.createState = function () {
    const passed = {}, scores = {};
    CQ.GAME_IDS.forEach((id) => { passed[id] = false; scores[id] = 0; });
    return { version: 1, passed, scores };
  };

  // Read saved progress. If anything goes wrong (storage blocked, broken data,
  // an old save format), quietly start fresh instead of crashing the game.
  CQ.loadState = function (storage) {
    try {
      const raw = storage.getItem(CQ.STORAGE_KEY);
      if (!raw) return CQ.createState();
      const saved = JSON.parse(raw);
      if (!saved || saved.version !== 1 || !saved.passed || !saved.scores) return CQ.createState();
      // Copy only the fields we know about, so a strange save can't break things.
      const s = CQ.createState();
      CQ.GAME_IDS.forEach((id) => {
        s.passed[id] = saved.passed[id] === true;
        s.scores[id] = Number(saved.scores[id]) || 0;
      });
      return s;
    } catch (err) {
      return CQ.createState();
    }
  };

  // Save progress. Returns false (instead of crashing) if the browser blocks storage.
  CQ.saveState = function (state, storage) {
    try {
      storage.setItem(CQ.STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      return false;
    }
  };

  // Mark a class as passed. If you replay it, we keep your best score.
  CQ.markPassed = function (state, id, score) {
    state.passed[id] = true;
    state.scores[id] = Math.max(state.scores[id] || 0, score || 0);
    return state;
  };

  // True once every class has been passed.
  CQ.allPassed = function (state) {
    return CQ.GAME_IDS.every((id) => state.passed[id]);
  };

  // Add up the best score from every class.
  CQ.totalScore = function (state) {
    return CQ.GAME_IDS.reduce((sum, id) => sum + (state.scores[id] || 0), 0);
  };

  // Wipe progress (the "Reset semester" button) and save the empty state.
  CQ.resetState = function (storage) {
    const fresh = CQ.createState();
    CQ.saveState(fresh, storage);
    return fresh;
  };

  // ---------------------------------------------------------------------------
  // PRESENTER SHORTCUTS — turn a key press into an action.
  // ---------------------------------------------------------------------------

  // Returns what a key should do, or null. While the player is typing in a box
  // (an answer, a login form) only Escape works, so typing "1" never jumps games.
  CQ.keyToAction = function (key, targetTag) {
    if (key === 'Escape') return { type: 'close' };
    if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return null;
    const n = '12345'.indexOf(key);
    if (n !== -1) return { type: 'open', id: CQ.GAME_IDS[n] };
    if (key === '0') return { type: 'end' };
    if (key === 'h' || key === 'H') return { type: 'help' };
    if (key === 'm' || key === 'M') return { type: 'mute' };
    return null;
  };

  // ---------------------------------------------------------------------------
  // GAMES AND THE OVERLAY — each mini-game opens in a window on top of campus.
  // ---------------------------------------------------------------------------

  CQ.games = {};        // id -> game definition
  CQ.state = CQ.createState();
  CQ.storage = null;    // set in boot(); tests swap in a fake one

  let overlayEl = null; // the element that holds whatever panel is open
  let current = null;   // the open panel: { cleanup, finished }
  const progressListeners = [];

  // Each game file calls this once:
  //   CQ.registerGame({ id, title, className, start(root, finish) })
  // start() draws the game inside root and returns a cleanup function.
  // The game calls finish({ score, max, learned }) when the player is done.
  CQ.registerGame = function (def) { CQ.games[def.id] = def; };

  // Tell the overlay manager which element to use (the page's #overlay, or a test div).
  CQ.useOverlayElement = function (el) { overlayEl = el; current = null; };

  // Run fn whenever progress changes (a class passed, or a reset).
  CQ.onProgress = function (fn) { progressListeners.push(fn); };
  function fireProgress() { progressListeners.forEach((fn) => fn(CQ.state)); }
  CQ.fireProgress = fireProgress; // the end screen's "Restart semester" uses this too

  CQ.isOverlayOpen = function () { return current !== null; };

  // Open a panel. build(root) fills it in and may return a cleanup function.
  CQ.openPanel = function (build, extraClass) {
    CQ.closeOverlay();
    if (CQ.hub && CQ.hub.clearKeys) CQ.hub.clearKeys(); // stop the player walking
    const panel = document.createElement('div');
    panel.className = 'panel' + (extraClass ? ' ' + extraClass : '');
    overlayEl.innerHTML = '';
    overlayEl.appendChild(panel);
    overlayEl.classList.add('open');
    const token = { cleanup: null, finished: false };
    current = token;
    token.cleanup = build(panel, token) || null;
    return token;
  };

  // Close whatever is open and let it clean up (stop timers, remove listeners).
  CQ.closeOverlay = function () {
    if (!current) return;
    const token = current;
    current = null;
    if (typeof token.cleanup === 'function') {
      try { token.cleanup(); } catch (err) { console.error(err); }
    }
    if (overlayEl) { overlayEl.innerHTML = ''; overlayEl.classList.remove('open'); }
  };

  // Open a mini-game by id ('calc', 'cs', ...).
  CQ.openGame = function (id) {
    const game = CQ.games[id];
    if (!game) return;
    CQ.openPanel(function (panel, token) {
      const header = CQ.ui.el('div', { class: 'game-header' },
        CQ.ui.el('div', {},
          CQ.ui.el('div', { class: 'game-class', text: game.className }),
          CQ.ui.el('h2', { class: 'game-title', text: game.title })),
        CQ.ui.el('button', { class: 'close-btn', title: 'Back to campus (Esc)', text: '✕', onclick: () => CQ.closeOverlay() }));
      const root = CQ.ui.el('div', { class: 'game-root' });
      panel.appendChild(header);
      panel.appendChild(root);

      // finish() only counts once, and only while this game is still the open one.
      function finish(result) {
        if (token.finished || current !== token) return;
        token.finished = true;
        CQ.markPassed(CQ.state, id, result.score);
        if (CQ.storage) CQ.saveState(CQ.state, CQ.storage);
        fireProgress();
        CQ.audio.play('fanfare');
        CQ.ui.confetti();
        root.innerHTML = '';
        CQ.ui.resultsCard(root, { title: game.title, score: result.score, max: result.max, learned: result.learned },
          () => CQ.closeOverlay());
      }
      return game.start(root, finish);
    }, 'game-panel game-' + id);
  };

  // Open the "Semester Complete" end screen (end.js adds CQ.end later).
  CQ.openEnd = function () {
    CQ.openPanel(function (panel) {
      if (CQ.end && CQ.end.render) return CQ.end.render(panel);
      panel.appendChild(CQ.ui.el('h2', { text: 'Semester Complete — coming soon!' }));
    }, 'end-panel');
  };

  // The welcome card shown when the game loads.
  CQ.openIntro = function () {
    CQ.openPanel(function (panel) {
      const status = CQ.ui.el('p', { class: 'intro-status', text: '' });
      panel.appendChild(CQ.ui.el('div', { class: 'intro' },
        CQ.ui.el('div', { class: 'intro-badge', text: '🐾' }),
        CQ.ui.el('h1', { text: 'Cougar Quest' }),
        CQ.ui.el('p', { class: 'intro-sub', text: 'Freshman Fall at BYU' }),
        CQ.ui.el('p', { text: 'Walk around campus and step into each building to take its final. Pass all five classes to finish the semester!' }),
        CQ.ui.el('ul', { class: 'intro-controls' },
          CQ.ui.el('li', {}, CQ.ui.el('b', { text: 'WASD / Arrow keys' }), ' — walk'),
          CQ.ui.el('li', {}, CQ.ui.el('b', { text: 'Walk into a door' }), ' — start that class'),
          CQ.ui.el('li', {}, CQ.ui.el('b', { text: 'H' }), ' — help & shortcuts')),
        CQ.ui.el('div', { class: 'btn-row' },
          CQ.ui.el('button', { class: 'btn btn-gold', text: 'Start ▶', onclick: () => CQ.closeOverlay() }),
          CQ.ui.el('button', { class: 'btn btn-ghost', text: 'Reset semester', onclick: () => {
            CQ.state = CQ.resetState(CQ.storage);
            fireProgress();
            status.textContent = 'Semester reset — 0/5 classes passed.';
          } })),
        status));
      const start = panel.querySelector('.btn-gold');
      if (start) start.focus();
    }, 'intro-panel');
  };

  // ---------------------------------------------------------------------------
  // BOOT — start everything up (index.html calls this; the test page does not).
  // ---------------------------------------------------------------------------
  CQ.boot = function () {
    // Some browsers block localStorage (private windows, file:// pages). Fall back to memory.
    try { CQ.storage = window.localStorage; CQ.storage.getItem('test'); }
    catch (err) {
      const mem = {};
      CQ.storage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
    }
    CQ.state = CQ.loadState(CQ.storage);
    CQ.useOverlayElement(document.getElementById('overlay'));

    const help = document.getElementById('help');
    window.addEventListener('keydown', function (e) {
      const tag = e.target && e.target.tagName;
      const action = CQ.keyToAction(e.key, tag);
      if (!action) return;
      if (action.type === 'open') CQ.openGame(action.id);
      else if (action.type === 'end') CQ.openEnd();
      else if (action.type === 'close') { if (CQ.isOverlayOpen()) CQ.closeOverlay(); else help.classList.remove('open'); }
      else if (action.type === 'help') help.classList.toggle('open');
      else if (action.type === 'mute') {
        const muted = CQ.audio.toggleMute();
        document.getElementById('mute-flag').textContent = muted ? '🔇 muted' : '';
      }
      e.preventDefault();
    });

    if (CQ.hub && CQ.hub.init) CQ.hub.init(document.getElementById('campus'));
    fireProgress();
    CQ.openIntro();
  };
})(window.CQ);
