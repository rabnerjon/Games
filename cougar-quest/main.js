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
})(window.CQ);
