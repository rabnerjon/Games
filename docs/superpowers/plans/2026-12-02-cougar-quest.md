# Cougar Quest Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Cougar Quest — a playful, walkable-campus browser game with five short class mini-games and an end screen — as a BYU UNIV 101 final artifact.

**Architecture:** Plain HTML/CSS/JS with classic `<script>` tags sharing one global namespace `window.CQ`. Pure logic (state, query evaluator, answer checkers, map data, scoring) is separated from DOM/canvas code so it can be tested in an in-browser test page. The hub is a `<canvas>`; each mini-game is an HTML overlay registered with a common interface.

**Tech Stack:** Vanilla JS (ES2017, no modules), HTML, CSS, Canvas 2D, Web Audio. No Node/Python on this machine: tests run in the browser via `tests.html`, served by a small PowerShell static server.

**Spec:** `docs/superpowers/specs/2026-12-02-byu-semester-game-design.md`

## Global Constraints

- Project folder: `Games/cougar-quest/` (repo root `Games/`). All paths below are relative to `Games/`.
- No dependencies, no CDN, no external fonts, no `fetch`, no ES modules — must run by double-clicking `index.html` (`file://`).
- Every source file attaches to `window.CQ` (`window.CQ = window.CQ || {}`); no other globals.
- Beginner-friendly comments in every file (student's Hollowmere convention).
- Sounds: Web Audio only. Art: canvas shapes/emoji only, no image files.
- Palette: BYU navy `#002E5D`, white `#FFFFFF`, gold `#FFB81C` for stars/success.
- Game ids and presenter-key order: `1 calc`, `2 cs`, `3 cyber`, `4 ah`, `5 gospel`; `0` end screen; `Esc` close; `H` help; `M` mute.
- A game is passed on completion regardless of score. Wrong answers show the right answer + one-line why.
- Buildings: **TMCB** (two doors: `calc` "Math 112", `cs` "Intro to CS"), **Kimball Tower** (`ah`, drawn tallest), **EB** (`cyber`), **JSB** (`gospel`). End screen at the **Y on Y Mountain**, reachable only when all five are passed.
- Gospel game: no comedic sounds or screen shake on wrong answers.
- Cyber game: simulation only, no network; must show the line "Only test systems you own or have permission to test."
- End screen copy (exact): Gospel → "Spiritually strengthening"; Math 112 → "Intellectually enlarging"; Cybersecurity → "Character building"; Intro to CS → "Lifelong learning"; American Heritage → "Service and citizenship"; closing line: "Seek learning, even by study and also by faith." — D&C 88:118.

## Review Focus

1. **localStorage unavailable or throwing** (`file://` in some browsers, private windows): the game must load with a fresh state and keep working. → Task 1 test `loadState survives throwing storage`.
2. **Stale progress before a live demo:** "Reset semester" must return to 0/5 and persist that. → Task 1 test `resetState clears passed and scores`.
3. **Typing digits/letters into a game input** (Python blank, login form) must not trigger presenter shortcuts (`1`–`5`, `0`, `H`, `M`); only `Esc` still works. → Task 2 test `shortcuts ignored while typing`.
4. **Closing a game mid-round** (`Esc`, or a shortcut to another game): its timers must stop and its `finish` must never fire afterward. → Task 8 test `cleanup stops the timer` (pattern every game's cleanup follows).
5. **Movement keys held when an overlay opens or the window loses focus:** the player must not keep walking afterward. → Task 3 test `clearKeys empties held keys`.

---

### Task 1: Scaffold, dev server, test harness, game state

**Files:**
- Create: `tools/serve.ps1`, `cougar-quest/main.js`, `cougar-quest/tests.html`, `cougar-quest/tests/harness.js`, `cougar-quest/tests/state.test.js`
- Modify: `ashes-of-hollowmere/expansion_test/.claude/launch.json` (add config)

**Interfaces:**
- Produces (in `main.js`):
  - `CQ.GAME_IDS = ['calc','cs','cyber','ah','gospel']`
  - `CQ.STORAGE_KEY = 'cougarQuest.v1'`
  - `CQ.createState() -> { version: 1, passed: {calc:false,…}, scores: {calc:0,…} }`
  - `CQ.loadState(storage) -> state` (fresh state on missing, throwing, bad JSON, or `version !== 1`)
  - `CQ.saveState(state, storage) -> boolean` (false if storage throws)
  - `CQ.markPassed(state, id, score) -> state` (sets passed; keeps the higher score)
  - `CQ.allPassed(state) -> boolean`, `CQ.totalScore(state) -> number`, `CQ.resetState(storage) -> state`
- Produces (in `tests/harness.js`): `test(name, fn)`, `assertEqual(actual, expected, msg)` (deep-equals via JSON), `assertTrue(cond, msg)`, `runTests()` — writes one line per test into `#results` and `"<n> passed, <m> failed"` into `#summary`.

- [ ] **Step 1: Write `tools/serve.ps1`** — `param([string]$Root, [int]$Port)`; `System.Net.HttpListener` on `http://localhost:$Port/`; serves files under `$Root` with content types for html/js/css/json/png/svg; `/` → `index.html`; 404 otherwise; rejects paths that resolve outside `$Root`.
- [ ] **Step 2: Add launch config** `"cougar-quest"`: `powershell -NoProfile -ExecutionPolicy Bypass -File <abs>\Games\tools\serve.ps1 -Root <abs>\Games\cougar-quest -Port 8767`, `"port": 8767`.
- [ ] **Step 3: Write harness + `tests.html`** (loads `tests/harness.js`, all source scripts in the same order as `index.html`, then `tests/*.test.js`, then calls `runTests()`; does **not** call `CQ.boot()`).
- [ ] **Step 4: Write failing tests in `tests/state.test.js`**

```js
test('createState starts with nothing passed', () => {
  const s = CQ.createState();
  assertEqual(CQ.allPassed(s), false); assertEqual(CQ.totalScore(s), 0);
  assertEqual(Object.keys(s.passed), ['calc','cs','cyber','ah','gospel']);
});
test('markPassed keeps the best score', () => {
  const s = CQ.createState(); CQ.markPassed(s,'calc',300); CQ.markPassed(s,'calc',100);
  assertEqual(s.scores.calc, 300); assertTrue(s.passed.calc);
});
test('allPassed after all five', () => {
  const s = CQ.createState(); CQ.GAME_IDS.forEach(id => CQ.markPassed(s,id,0));
  assertTrue(CQ.allPassed(s));
});
test('save then load round-trips', () => { /* fake storage object with getItem/setItem */ });
test('loadState survives throwing storage', () => {
  const bad = { getItem(){ throw new Error('blocked'); }, setItem(){ throw new Error('blocked'); } };
  assertEqual(CQ.loadState(bad), CQ.createState()); assertEqual(CQ.saveState(CQ.createState(), bad), false);
});
test('loadState ignores bad JSON and old versions', () => { /* '{oops' and '{"version":0}' -> fresh */ });
test('resetState clears passed and scores', () => { /* save a passed state, reset, load -> fresh */ });
```

- [ ] **Step 5:** `preview_start {name:"cougar-quest"}`, open `/tests.html`, `get_page_text`. Expected: failures (`CQ.createState is not a function`).
- [ ] **Step 6: Implement the state functions in `main.js`.**
- [ ] **Step 7:** Reload `/tests.html`. Expected: `7 passed, 0 failed`.
- [ ] **Step 8: Commit** — `git add tools/serve.ps1 cougar-quest && git commit -m "Cougar Quest: scaffold, test harness, game state"`

---

### Task 2: Shell — page, overlay manager, shortcuts, UI widgets, audio, intro card

**Files:**
- Create: `cougar-quest/index.html`, `cougar-quest/style.css`, `cougar-quest/ui.js`, `cougar-quest/audio.js`, `cougar-quest/tests/shell.test.js`
- Modify: `cougar-quest/main.js`

**Interfaces:**
- Consumes: Task 1 state functions.
- Produces:
  - `CQ.registerGame({ id, title, className, start(root, finish) })` — `start` builds the game inside `root` (an empty `<div>`) and **returns a cleanup function**; the game calls `finish({ score, max, learned })` exactly once when done.
  - `CQ.games` (map id → definition), `CQ.state` (live state), `CQ.openGame(id)`, `CQ.openEnd()` (opens the overlay and calls `CQ.end.render(root)` if `CQ.end` exists — Task 9 adds it; until then shows a placeholder), `CQ.closeOverlay()`, `CQ.isOverlayOpen() -> boolean`, `CQ.onProgress(fn)` (called after any `markPassed` / reset; hub uses it).
  - `CQ.keyToAction(key, targetTag) -> {type:'open',id} | {type:'end'} | {type:'close'} | {type:'help'} | {type:'mute'} | null`
  - `CQ.boot()` — loads state, wires keyboard, calls `CQ.hub.init(canvas)` if present, shows the intro card.
  - `CQ.ui.resultsCard(root, {title, score, max, learned}, onContinue)`, `CQ.ui.confetti()`, `CQ.ui.shake(el)`, `CQ.ui.el(tag, attrs, ...children) -> HTMLElement`
  - `CQ.audio.play(name)` for `'step'|'correct'|'wrong'|'door'|'fanfare'`; `CQ.audio.toggleMute() -> boolean`. AudioContext created lazily on first play; failures silently ignored.

- [ ] **Step 1: Failing tests in `tests/shell.test.js`**

```js
test('number keys open games in order', () => {
  assertEqual(CQ.keyToAction('1','BODY'), {type:'open', id:'calc'});
  assertEqual(CQ.keyToAction('5','BODY'), {type:'open', id:'gospel'});
  assertEqual(CQ.keyToAction('0','BODY'), {type:'end'});
});
test('shortcuts ignored while typing', () => {
  ['1','0','h','m'].forEach(k => { assertEqual(CQ.keyToAction(k,'INPUT'), null); assertEqual(CQ.keyToAction(k,'TEXTAREA'), null); });
  assertEqual(CQ.keyToAction('Escape','INPUT'), {type:'close'});
});
test('H and M are case-insensitive', () => { /* 'H','h' -> help; 'M','m' -> mute */ });
test('finish marks the game passed once and cleanup runs on close', () => {
  // register a fake game whose start() stores finish and returns a cleanup that counts calls;
  // CQ.openGame('fake'); call finish twice -> state passed, onProgress fired once; CQ.closeOverlay() -> cleanup called once
});
```

- [ ] **Step 2:** Reload `/tests.html`. Expected: the new tests fail.
- [ ] **Step 3: Implement** `keyToAction`, registry, overlay manager (one overlay `<div id="overlay">` over the canvas; opening any overlay first closes the current one and runs its cleanup; `finish` is guarded so a second call is ignored; on finish → `markPassed`, `saveState`, `audio.play('fanfare')`, `confetti()`, then `resultsCard` whose Continue closes the overlay), `boot`, `ui.js`, `audio.js`.
- [ ] **Step 4:** `index.html` (canvas `#campus`, `#overlay`, `#hud`, `#help`), `style.css` (navy/white/gold, rounded cards, bouncy hover, `.shake` keyframes). Intro card: title "Cougar Quest", subtitle "Freshman Fall at BYU", controls (WASD / arrows to walk, walk into a door to enter), buttons **Start** and **Reset semester** (`resetState` + `onProgress`). Help panel lists all shortcuts.
- [ ] **Step 5:** Reload `/tests.html`. Expected: all pass. Open `/` and check the intro card renders with no console errors (`read_console_messages`).
- [ ] **Step 6: Commit** — `"Cougar Quest: shell, overlays, presenter shortcuts, audio"`

---

### Task 3: Campus hub

**Files:**
- Create: `cougar-quest/hub.js`, `cougar-quest/tests/hub.test.js`
- Modify: `cougar-quest/index.html` (script tag)

**Interfaces:**
- Consumes: `CQ.state`, `CQ.allPassed`, `CQ.openGame`, `CQ.openEnd`, `CQ.isOverlayOpen`, `CQ.onProgress`, `CQ.audio.play`.
- Produces:
  - `CQ.hub.MAP = { cols: 30, rows: 19, tile: 32, spawn: {x,y}, buildings: [{name, x, y, w, h, color}], doors: [{id, x, y, label}], yTile: {x,y} }` — door `label`s: `"Math 112"`, `"Intro to CS"`, `"American Heritage"`, `"Cybersecurity"`, `"Jesus Christ & His Everlasting Gospel"`.
  - `CQ.hub.isBlocked(x, y, state) -> boolean` (out of bounds, building tiles, trees, the Y path while locked)
  - `CQ.hub.doorAt(x, y) -> id | null`, `CQ.hub.isYTile(x, y) -> boolean`
  - `CQ.hub.reachable(from, to, state) -> boolean` (BFS over `isBlocked`)
  - `CQ.hub.clearKeys()`, `CQ.hub.heldKeys() -> string[]`, `CQ.hub.init(canvas)`

- [ ] **Step 1: Failing tests in `tests/hub.test.js`**

```js
test('one door per game', () => { assertEqual(CQ.hub.MAP.doors.map(d=>d.id).sort(), [...CQ.GAME_IDS].sort()); });
test('TMCB has the calc and cs doors', () => { /* both doors' tiles lie on the TMCB rect's bottom edge */ });
test('every door reachable from spawn', () => {
  const s = CQ.createState();
  CQ.hub.MAP.doors.forEach(d => assertTrue(CQ.hub.reachable(CQ.hub.MAP.spawn, d, s), d.id));
});
test('Y locked until all passed', () => {
  const s = CQ.createState(); const y = CQ.hub.MAP.yTile;
  assertEqual(CQ.hub.reachable(CQ.hub.MAP.spawn, y, s), false);
  CQ.GAME_IDS.forEach(id => CQ.markPassed(s,id,0));
  assertTrue(CQ.hub.reachable(CQ.hub.MAP.spawn, y, s));
});
test('Kimball Tower drawn tallest', () => { /* its h is the max h among buildings */ });
test('clearKeys empties held keys', () => { /* dispatch keydown 'ArrowLeft' on window, clearKeys(), heldKeys() -> [] */ });
```

- [ ] **Step 2:** Reload `/tests.html`. Expected: new tests fail.
- [ ] **Step 3: Implement `hub.js`.** Tile-based movement (one tile per step at ~8 steps/sec while held, `step` sound), `requestAnimationFrame` loop, canvas scaled to fit the window while keeping aspect. Draw: grass, paths, trees, Y Mountain band across the top with a white "Y", buildings with name signs and door signs, player as a small round cougar face. Gold star above each passed door; a building glows when all its doors are passed. When `allPassed`, draw a lit gold path to the Y. Stepping onto a door → `audio.play('door')`, `clearKeys()`, `openGame(id)`, and move the player one tile back so closing doesn't reopen it. Stepping on the Y → `openEnd()`. HUD: `Classes passed: n/5 · Score: N`. No movement while `isOverlayOpen()`. Call `clearKeys()` on window `blur` and on every overlay open.
- [ ] **Step 4:** Reload `/tests.html`; all pass. On `/`, walk to every door via `computer` key presses and screenshot the map.
- [ ] **Step 5: Commit** — `"Cougar Quest: walkable campus hub"`

---

### Task 4: Derivative Dash (`calc`)

**Files:** Create `cougar-quest/games/calc.js`, `cougar-quest/tests/calc.test.js`; modify `index.html`, `tests.html` (script tags).

**Interfaces:**
- Consumes: `CQ.registerGame`, `CQ.ui.*`, `CQ.audio.play`.
- Produces: `CQ.calc.ROUNDS = [{ rule, f, choices: [string×4], answer: index, why }]`, `CQ.calc.scoreFor(correct) -> 100|0`.

Rounds (notation to be matched to `Claude Tutors/Math 112/Math 112 Key Rules Summary.pdf` — read it first):

| rule | f(x) | correct f′(x) | distractors (common mistakes) |
|---|---|---|---|
| Power Rule | x⁵ | 5x⁴ | 5x⁵ · x⁴ · x⁶/6 |
| Sum & Constant Multiple | 3x² + 4x − 7 | 6x + 4 | 6x − 3 · 3x + 4 · 6x² + 4 |
| Product Rule | x²·sin x | 2x·sin x + x²·cos x | 2x·cos x · x²·cos x · 2x·sin x − x²·cos x |
| Quotient Rule | x / (x + 1) | 1 / (x + 1)² | −1 / (x + 1)² · 1 / (x + 1) · (2x + 1) / (x + 1)² |
| Chain Rule | (3x + 1)⁴ | 12(3x + 1)³ | 4(3x + 1)³ · 12x³ · (3x + 1)³ |

- [ ] **Step 1: Failing tests** — 5 rounds; rule order exactly `['Power Rule','Sum & Constant Multiple','Product Rule','Quotient Rule','Chain Rule']`; each has 4 unique choices and `answer` in 0–3; `why` non-empty; `scoreFor(true) === 100`.
- [ ] **Step 2:** Run; fail.
- [ ] **Step 3: Implement.** Choices shuffled at display time (store correct text, not position, when shuffling). After a click: highlight right/wrong, show rule + `why`, `correct`/`wrong` sound, `shake` on wrong, Next button. Finish with `max: 500`, `learned: "A derivative is the slope of a curve at a point — and five rules get you almost anywhere."` Cleanup removes listeners.
- [ ] **Step 4:** Tests pass; play through on `/` with key `1`; screenshot.
- [ ] **Step 5: Commit** — `"Cougar Quest: Derivative Dash"`

---

### Task 5: Python Puzzles (`cs`)

**Files:** Create `cougar-quest/games/python.js`, `cougar-quest/tests/python.test.js`; modify script tags.

**Interfaces:**
- Produces: `CQ.python.PUZZLES = [{ topic, code: string (with "____"), target: string, accepted: string[], mistakes: {[normalizedAnswer]: string}, hint }]`, `CQ.python.normalize(s) -> string` (trims; removes whitespace outside quotes; converts `'` quotes to `"`), `CQ.python.check(puzzle, input) -> { ok: boolean, output: string }` (`ok` → `output = target`; known mistake → its output; otherwise `output = ''`), `CQ.python.scoreFor(missedBefore) -> 100|50`.

Puzzles:
1. **Variables & print** — `name = ____` / `print("Hello, " + name)` → `Hello, Cosmo`. Accepted `"Cosmo"`. Mistake `Cosmo` → `NameError: name 'Cosmo' is not defined`.
2. **if / else** — `score = 85` / `if score ____ 70:` / `    print("Pass!")` / `else:` / `    print("Try again")` → `Pass!`. Accepted `>=`, `>`. Mistakes `<` → `Try again`; `=` → `SyntaxError: invalid syntax`.
3. **for loop** — `for i in range(____):` / `    print(i)` → `0\n1\n2`. Accepted `3`, `0,3`. Mistakes `2` → `0\n1`; `4` → `0\n1\n2\n3`.
4. **Functions** — `def double(n):` / `    return ____` / `print(double(21))` → `42`. Accepted `n*2`, `2*n`, `n+n`. Mistake `42` → output `42` but `ok:false` with hint "That works for 21 — what about double(5)?"

- [ ] **Step 1: Failing tests** — `normalize(" 'Cosmo' ") === '"Cosmo"'`; `normalize('n * 2') === 'n*2'`; `normalize('"Hi there"') === '"Hi there"'` (keeps inner space); `check(P[0],'Cosmo')` → `{ok:false, output:"NameError: name 'Cosmo' is not defined"}`; `check(P[1],'>=').ok`; `check(P[2],'0, 3').ok`; `check(P[3],'2 * n').ok`; `check(P[3],'42').ok === false`; `check(P[2],'banana')` → `{ok:false, output:''}`.
- [ ] **Step 2:** Run; fail.
- [ ] **Step 3: Implement.** Code shown in a dark editor-style block with the blank as an `<input>`; Enter or **Run ▶** checks; fake console prints output (red for errors). After a miss show **Hint**. Finish: `max: 400`, `learned: "Python basics: variables store data, if makes decisions, loops repeat, functions reuse."`
- [ ] **Step 4:** Tests pass; play with key `2`, including typing `1` in a blank (must not switch games); screenshot.
- [ ] **Step 5: Commit** — `"Cougar Quest: Python Puzzles"`

---

### Task 6: Login Breaker (`cyber`)

**Files:** Create `cougar-quest/games/cyber.js`, `cougar-quest/tests/cyber.test.js`; modify script tags.

**Interfaces:**
- Produces:
  - `CQ.cyber.USERS = [{username:'admin', password:'Y-Mountain-2026!'}, {username:'cosmo', password:'GoCougs'}]` (admin first)
  - `CQ.cyber.buildQuery(user, pass, mode) -> string` — vulnerable: ``SELECT * FROM users WHERE username = '${user}' AND password = '${pass}';``; patched: `SELECT * FROM users WHERE username = ? AND password = ?;`
  - `CQ.cyber.evaluateLogin(user, pass, mode) -> { success: boolean, user?: string, error?: 'syntax' }`
  - `CQ.cyber.scoreFor(usedHint) -> 250|150`

Vulnerable-mode evaluator (the algorithm the tests don't determine): build the query string, take the text after `WHERE`, tokenize into string literals `'…'`, numbers, identifiers (`username`, `password`), `=`, `AND`, `OR` (case-insensitive), stopping at `--`, `#`, or `;`. Unterminated string or leftover/unknown tokens → `{success:false, error:'syntax'}`. Parse with AND binding tighter than OR: `expr := and (OR and)*`, `and := cmp (AND cmp)*`, `cmp := operand = operand`. Evaluate against each row of `USERS` in order; first matching row → `{success:true, user}`. Patched mode: exact match on both fields only.

- [ ] **Step 1: Failing tests**

```js
test('builds the vulnerable query', () => assertEqual(CQ.cyber.buildQuery('bob','pw','vulnerable'),
  "SELECT * FROM users WHERE username = 'bob' AND password = 'pw';"));
test('normal wrong password fails', () => assertEqual(CQ.cyber.evaluateLogin('admin','nope','vulnerable').success, false));
test('real password works', () => assertEqual(CQ.cyber.evaluateLogin('admin','Y-Mountain-2026!','vulnerable'), {success:true, user:'admin'}));
test('comment injection logs in as admin', () => assertEqual(CQ.cyber.evaluateLogin("admin'--",'x','vulnerable'), {success:true, user:'admin'}));
test('tautology in password field works', () => assertEqual(CQ.cyber.evaluateLogin('',"' OR '1'='1",'vulnerable').user, 'admin'));
test("tautology in username alone fails (AND binds tighter)", () => assertEqual(CQ.cyber.evaluateLogin("' OR '1'='1",'x','vulnerable').success, false));
test('numeric tautology with comment works', () => assertTrue(CQ.cyber.evaluateLogin("' OR 1=1 --",'','vulnerable').success));
test('stray quote is a syntax error', () => assertEqual(CQ.cyber.evaluateLogin("admin'",'x','vulnerable').error, 'syntax'));
test('patched blocks injection', () => assertEqual(CQ.cyber.evaluateLogin("admin'--",'x','patched').success, false));
test('patched still allows the real password', () => assertTrue(CQ.cyber.evaluateLogin('admin','Y-Mountain-2026!','patched').success));
```

- [ ] **Step 2:** Run; fail.
- [ ] **Step 3: Implement.** Screens: (a) **How a website works** diagram — Browser (HTML = structure, CSS = style, JS = behavior) → Server (runs code, builds queries) → Database (stores users) — with **Let's hack (safely)** button; (b) **Level 1** fake "BYU Bookstore — Staff Login" form with live query preview under it (user input highlighted), goal "Log in as admin without knowing the password", up to 2 hints (`Try ending the username with a quote and a comment: admin'--` is hint 2); on success, explain what happened; syntax error shows "SQL error!" with one line on why. (c) **Level 2 — Patched**: same form, preview shows `?` placeholders with values listed separately; goal "Try your trick again"; after any attempt explain "Parameterized queries treat your input as data, never as code." and show Finish. Ethics line (exact, from Global Constraints) on the Finish card. Finish: `max: 500` (two levels × 250), `learned: "SQL injection happens when user input becomes code — parameterized queries stop it."`
- [ ] **Step 4:** Tests pass; play with key `3`; screenshot both levels.
- [ ] **Step 5: Commit** — `"Cougar Quest: Login Breaker"`

---

### Task 7: Founders' Quiz (`ah`)

**Files:** Create `cougar-quest/games/heritage.js`, `cougar-quest/tests/heritage.test.js`; modify script tags.

**Interfaces:**
- Produces: `CQ.heritage.QUESTIONS = [{ q, choices: [string×4], answer, fact, source }]`, `CQ.heritage.scoreFor(correct) -> 100|0`.

- [ ] **Step 1: Research.** Read (with the Read tool's `pages` param) the short readings in `Personal Projects/Claude Tutors/AHTG/`: Mayflower Compact, Stamp Act, Madison Federalist 10, Hamilton Federalist 78, Seneca Falls Declaration, Douglass, Washington's Farewell Address; skim lectures 5, 6, 9, 14 for rule of law, incentives/virtue, markets, and the Constitution's incentives. Draft 8 questions, one topic each, answerable by a general audience; `source` names the reading or `Lecture N: title`. Every `fact` must be supported by the file it cites — record the file + page for each in a comment above the question.
- [ ] **Step 2: Failing tests** — exactly 8 questions; each has 4 unique choices, `answer` in 0–3, non-empty `fact` and `source`; all 8 `source` values distinct.
- [ ] **Step 3:** Run; fail.
- [ ] **Step 4: Implement** the data + quiz UI (one question per screen, progress dots, fact card after each answer with source in small text). Finish: `max: 800`, `learned: "America's founders designed institutions around human nature — ambition checking ambition."` (Adjust to the strongest theme actually found in the readings if this doesn't fit; keep it one sentence.)
- [ ] **Step 5:** Tests pass; play with key `4`; screenshot.
- [ ] **Step 6: Commit** — `"Cougar Quest: Founders' Quiz"`

---

### Task 8: Doctrinal Mastery Race (`gospel`)

**Files:** Create `cougar-quest/games/gospel.js`, `cougar-quest/tests/gospel.test.js`; modify script tags.

**Interfaces:**
- Produces: `CQ.gospel.ROUNDS = [{ phrase, ref, volume: 'OT'|'NT'|'BoM'|'D&C', choices: [ref×4], answer, doctrine }]`, `CQ.gospel.ROUND_MS = 10000`, `CQ.gospel.scoreFor(correct, msLeft) -> correct ? 100 + Math.round(100 * msLeft / ROUND_MS) : 0`.

- [ ] **Step 1: Research.** Get the official Doctrinal Mastery passage list from churchofjesuschrist.org (via the web-fetch agent). Pick 5 passages, at least one from each of OT, NT, BoM, D&C. For each, take the key phrase as the list gives it (short), and write a one-line doctrine. Distractor references must be other real Doctrinal Mastery references. Record the source URL in a comment at the top of `gospel.js`.
- [ ] **Step 2: Failing tests**

```js
test('five rounds covering all four volumes', () => { /* length 5; Set(volumes) has OT, NT, BoM, D&C */ });
test('choices are unique and include the ref', () => { /* choices[answer] === ref for every round */ });
test('faster is worth more', () => { assertEqual(CQ.gospel.scoreFor(true,10000),200); assertEqual(CQ.gospel.scoreFor(true,0),100); assertEqual(CQ.gospel.scoreFor(false,9000),0); });
test('cleanup stops the timer', () => {
  // start the game in a detached div with a finish spy; call the returned cleanup immediately;
  // after ROUND_MS + 500 ms (async test: test() accepts fn returning a Promise) assert finish never called
  // and the root has no running timer (no further DOM updates).
});
```
  (If the harness lacks async support, add it here: `test` awaits a returned Promise.)
- [ ] **Step 3:** Run; fail.
- [ ] **Step 4: Implement.** Phrase card, 4 reference buttons, gold timer bar draining over `ROUND_MS` (`requestAnimationFrame` or interval — both cleared in cleanup). Timeout counts as wrong. After each round: ref + phrase + doctrine. Gentle chime on correct; on wrong just reveal the answer (no `wrong` sound, no shake). Finish: `max: 1000`, `learned: "The scriptures testify of Jesus Christ — knowing where to find His words helps me find Him."`
- [ ] **Step 5:** Tests pass; play with key `5`; press `Esc` mid-round and confirm no results card appears later; screenshot.
- [ ] **Step 6: Commit** — `"Cougar Quest: Doctrinal Mastery Race"`

---

### Task 9: End screen, README, full playthrough

**Files:** Create `cougar-quest/end.js`, `cougar-quest/README.md`, `cougar-quest/tests/end.test.js`; modify script tags.

**Interfaces:**
- Consumes: `CQ.openEnd` from Task 2 (which calls `CQ.end.render(root)`), state functions.
- Produces: `CQ.end.AIMS = [{ id, className, aim }]` with the exact copy from Global Constraints, `CQ.end.render(root)`.

- [ ] **Step 1: Failing tests** — `AIMS` covers all five ids once; the aim strings equal the Global Constraints copy exactly; `render` into a detached div contains the D&C 88:118 line and the total score.
- [ ] **Step 2:** Run; fail.
- [ ] **Step 3: Implement.** Title "Semester Complete!", confetti + fanfare on open, five rows (class name + Aim, gold star for passed), total score, closing scripture line, buttons **Back to campus** and **Restart semester** (reset + close). `0` opens it even when not all passed (presenter shortcut); unpassed rows show a hollow star.
- [ ] **Step 4: README.md** — what it is, how to run (double-click `index.html`), controls, presenter shortcuts, how to run tests (`tests.html`), credits/sources (AHTG readings, Doctrinal Mastery list URL).
- [ ] **Step 5: Full verification.** All tests pass on `/tests.html`. Open `index.html` directly via `file://` in the browser pane and confirm it loads with no console errors (proves offline demo works). Fresh state → play all five games by walking → walk to the Y → end screen; time the run (target 6–8 min of real play; flag any game that drags). Resize to 1280×720 and 1920×1080; no overflow. Screenshot hub (all stars) and end screen.
- [ ] **Step 6: Commit** — `"Cougar Quest: end screen, README"`. Do **not** push or enable GitHub Pages without asking the student.
