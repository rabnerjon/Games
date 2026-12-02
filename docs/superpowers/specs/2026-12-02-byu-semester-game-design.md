# Cougar Quest — BYU First-Semester Game (Design)

*Date: 2026-12-02 · Due: week of 2026-12-07 · Project folder: `Games/cougar-quest/`*

## Intent and why

A playful browser game that is the student's **UNIV 101 final "artifact"**: a summary of their first
semester at BYU. The player walks around a cartoon BYU campus and enters five buildings, one per class
taken this semester. Each building holds a short mini-game that teaches a core concept from that class.
Finishing all five unlocks an end screen that ties each class to BYU's Aims.

It will be **demoed live in a ~10-minute class presentation**, and the student will also write a
one-page response (why this medium, personal growth, how it meets UNIV 101's outcomes, key
experiences). The game should give that paper something concrete to point at, especially the end screen.

Success: a reliable, fun, ~6–8 minute playthrough that a classmate who never took these classes can
follow, and that shows real content from each class accurately.

## Goals

- Walkable top-down campus hub, five buildings, each opening one mini-game.
- Five short mini-games (~1–2 min each), concept-accurate to the student's courses.
- End screen mapping classes to BYU's Aims, unlocked after all five.
- Presenter shortcuts so the demo can skip around if time runs short.
- Works offline by double-clicking `index.html`; also hostable on GitHub Pages for a submittable link.

## Non-goals

- Personal reflections, campus-resource or service content inside the game (UNIV 101 outcomes 2 and 3
  are covered in the paper, not the game).
- Running real Python or real SQL.
- Mobile/touch support (demo is on a laptop with a keyboard). Click support for buttons in mini-games is
  expected; walking is keyboard only.
- Accounts, backends, leaderboards.

## Anti-goals (failure even if it "works")

- Inaccurate history, math, or doctrine — this is graded and presented to a BYU class.
- Anything that behaves like a real attack tool or touches the network. The SQL injection game is a
  self-contained simulation with an explicit ethics line ("only test systems you have permission to").
- Games too long or fiddly to demo in 10 minutes.
- Flakiness in a live demo: no CDN, no external fonts/scripts, no `fetch`, no ES modules (they break on
  `file://`).

## Constraints

- Plain HTML/CSS/JS, classic `<script>` tags, no build step, no dependencies — same approach as the
  student's *Ashes of Hollowmere* game in this repo.
- Sounds generated with the Web Audio API (no audio files). Art drawn with canvas shapes/emoji, no image
  assets required.
- Beginner-friendly comments in each file (the student's Hollowmere convention).
- About one week to build, playtest, and fix.

## Approaches considered

1. **Plain HTML/JS hub with clickable menu** — safest, least game-like.
2. **Phaser engine with walkable campus** — most game-like, but adds an engine, sprite art, and an
   awkward split between the engine and the text-heavy mini-games (quiz, code input, login form).
3. **Single hosted claude.ai page** — fastest to share, hardest to maintain, not in the student's repo.

**Chosen: a hybrid of 1 and 2** — a walkable campus drawn on a plain `<canvas>` (no engine), with each
mini-game as a normal HTML overlay. The student wanted the walkable campus; this keeps it while
keeping the mini-games as ordinary HTML, which suits their text input. The student accepted shorter
mini-games to fit the presentation.

## Decided by the student

- Web browser game, playful vibe.
- Walkable campus.
- Content per class:
  - **Calculus 1 (Math 112):** basics of derivatives.
  - **Intro to CS:** Python basics as a small coding game.
  - **American Heritage:** a quiz using content from `Personal Projects/Claude Tutors/AHTG/`.
  - **Intro to Cybersecurity:** SQL injection game plus basics of web structure.
  - **Jesus Christ and His Everlasting Gospel:** Doctrinal Mastery scripture chase **race**.
- Games kept short for a ~10-minute presentation.
- Concepts are enough; personal experience goes in the separate one-page paper.

## The design

### Campus hub (`hub.js`)
- Top-down canvas map (~960×600, scales to window), grass, paths, a few trees, and Y Mountain along the
  top edge. Player is a small cougar or student character drawn with shapes; arrow keys / WASD.
- Four buildings, matching where the student's classes actually met (student's decision):
  **TMCB** → Calc *and* Intro to CS · **Kimball Tower (SWKT)** → American Heritage ·
  **EB** → Cybersecurity · **JSB** → Gospel.
  TMCB is drawn wider with **two doors**, each with its own sign ("Math 112" and "Intro to CS"). Every
  door opens one game, so there are still five doors for five games. Kimball Tower is drawn noticeably
  taller than the rest.
- A finished door gets a gold star above it; a building glows once all its doors are done. A HUD shows "Classes passed: n/5" and total score.
- Once all five are passed, a lit path to the **Y on Y Mountain** appears; walking there opens the end
  screen.
- Short intro card on first load: title, "Walk to each building to take its final", controls.

### Shared systems (`main.js`, `ui.js`, `audio.js`)
- Simple state: `{ passed: {calc, cs, ah, cyber, gospel}, scores: {...} }`. Saved to `localStorage`
  inside try/catch (game must work if storage fails). A "Reset semester" button on the intro card.
- Overlay manager: opening a game pauses the hub and shows a full-screen HTML panel; finishing a game
  returns to the hub with a celebration (confetti burst + chime).
- Every game ends with a results card: score, one-sentence "what you learned", Continue button.
- A game is "passed" when it's completed, regardless of score (no fail state blocks the demo). Wrong
  answers show the correct answer and a one-line explanation.
- **Presenter shortcuts:** `1`–`5` open each game directly, `0` opens the end screen, `Esc` closes the
  current game back to the hub. Shown in a small help panel toggled with `H`.

### 1. Calc — "Derivative Dash" (TMCB, math door)
- 5 rounds, ramping one rule each: power, sum/constant multiple, product, quotient, chain.
- Each round shows `f(x)` and four `f'(x)` choices (one right, three built from common mistakes, e.g.
  forgetting the chain-rule inner derivative). After answering: the rule name and a one-line why.
- Notation and rule names should match the student's `Math 112 Key Rules Summary.pdf`.
- Nice-to-have if time allows: a tiny graph showing the tangent line's slope at a point.

### 2. Intro to CS — "Python Puzzles" (TMCB, CS door)
- 4 puzzles, one each: variables + `print`, `if`/`else`, `for` loop with `range`, a function with `return`.
- Each puzzle shows a short Python snippet with one blank and the **target output**. The player types the
  blank; a fake console shows the output. Checking is by a list of accepted answers per puzzle
  (whitespace-normalized), not by executing Python.
- Wrong answer: show the output their answer *would* print where feasible (pre-written for common
  mistakes), otherwise a hint. Hint button after first miss.

### 3. Cybersecurity — "Login Breaker" (EB)
- **Intro (≈20 s):** a diagram — Browser (HTML/CSS/JS) → Server → Database — with one line on each.
- **Level 1:** a fake "BYU Bookstore Admin" login. As the player types, the SQL query the server would
  build is shown live:
  `SELECT * FROM users WHERE username = '<input>' AND password = '<input>';`
  A tiny simulated evaluator decides login success: injections such as `' OR '1'='1` or `admin'--` succeed;
  normal wrong passwords fail. Hints are available (the point is to learn the idea, not get stuck).
- **Level 2 — "Patched":** the same form using a parameterized query
  (`... WHERE username = ? AND password = ?`). The same trick now fails, and the game explains why
  (input is treated as data, not code).
- Closing note on ethics: only test systems you own or have permission to test.
- Everything is simulated in JS; no network, no real database.

### 4. American Heritage — "Founders' Quiz" (Kimball Tower)
- 8 multiple-choice questions, each followed by a short fact and its source (lecture number or reading).
- Questions must be written from the files in `Claude Tutors/AHTG/`, spread across the course, e.g.:
  Mayflower Compact, Stamp Act, English rule of law, markets and incentives, Federalist 10 (factions /
  extended republic), the Constitution's incentives (separation of powers, checks and balances),
  Federalist 78 (judiciary as "least dangerous"), Seneca Falls Declaration, Douglass's speech,
  Washington's Farewell Address.
- Questions are written to be answerable by an audience that hasn't taken the class (good for a
  presentation) while still being course-specific.

### 5. Gospel — "Doctrinal Mastery Race" (JSB)
- 5 rounds. Each shows a key phrase or doctrine from a Doctrinal Mastery passage, with four reference
  choices and a 10-second timer bar. Faster correct answers score more.
- After each round: the reference, the key phrase, and the doctrine it teaches in one line.
- Passages drawn from the Church's official Doctrinal Mastery list, mixing Old Testament, New Testament,
  Book of Mormon, and Doctrine and Covenants. References and key phrases must be checked against the
  official list on churchofjesuschrist.org. Key phrases kept short.
- Tone: reverent but upbeat; no comedic sound effects on wrong answers here.

### End screen — "Semester Complete" (Y Mountain)
- Confetti, total score, and the five classes each mapped to an Aim of a BYU Education:
  Gospel → spiritually strengthening · Calc → intellectually enlarging · Cybersecurity → character
  building (ethics of hacking) · Intro to CS → lifelong learning · American Heritage → service and
  citizenship.
- Closing line: "Seek learning, even by study and also by faith" — D&C 88:118.
- Buttons: "Back to campus" and "Restart semester".

### Look and feel
- Bright, rounded, playful: BYU navy and white as the base, with gold for stars and success. System font
  stack. Bouncy button hovers, small screen-shake on a wrong answer (not in the Gospel game).
- Short Web Audio blips: step, correct, wrong, door, fanfare. A mute toggle (`M`).

### Files
```
cougar-quest/
  index.html   style.css
  main.js      (state, save/load, overlay manager, shortcuts)
  audio.js     ui.js (confetti, results card, shared widgets)
  hub.js       (campus map, player, doors)
  games/calc.js  games/python.js  games/cyber.js  games/heritage.js  games/gospel.js
  README.md    (how to run, controls, presenter shortcuts)
```

## Left to the builder

- Exact map layout, character drawing, palette shades, and animation details.
- Specific Calc problems, Python snippets, quiz questions, and Doctrinal Mastery picks, within the
  constraints above (accuracy checked against the student's files / official list).
- Whether to include the Calc tangent graph (nice-to-have).
- GitHub Pages setup once the game is done (the repo has no remote configured for Pages yet; confirm with
  the student before pushing anything).

## Claude's calls to check while reading

- The name **"Cougar Quest"** and the per-game names.
- TMCB drawn with two doors (one per class) rather than one door leading to a choice screen.
- Passing a game on completion, not on score.
- Ending at the Y on Y Mountain.
