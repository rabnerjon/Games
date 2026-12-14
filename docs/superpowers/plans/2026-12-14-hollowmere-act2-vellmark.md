# Hollowmere Act 2 (Vellmark) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Varkhul's defeat into "Act 1 Complete" and add Act 2: the city of Vellmark, the Gilded Conclave, High Magister Isolde Varn and a true ending.

**Architecture:** All Act 2 content lives in a new add-on file `vellmark.js` that adds to `window.GameData` with `Object.assign`, exactly like `mere.js`. `game.js` gets small hooks: an Act 1 Complete screen, `trueVictory()`, Isolde's `SPECIALS` entry and a `trueWins` records field. Work happens in `ashes-of-hollowmere/expansion_test/`, then is copied to the live folder.

**Tech Stack:** Plain HTML/CSS/JS, no build. Tests: a browser test page run in headless Chrome by `tools/run-tests.ps1`; engine behaviour checked by playthrough in the browser pane using injected test saves.

**Spec:** `docs/superpowers/specs/2026-12-14-hollowmere-act2-vellmark-design.md`

## Global Constraints

- No libraries, no network requests, no build step. New code only in `.js` files loaded by `<script src>` (CSP forbids inline script in `index.html`).
- All text output via `textContent`/`print`; never `innerHTML`.
- New flag names match `^[a-z0-9_]{1,40}$`. Any new save/records field is validated on load.
- Beginner-friendly comments in the style of `mere.js` (header, region map, flags list).
- Act 1 route, balance and the Drowned Mere unchanged. Old saves load.
- `expansion_test` keeps its own save keys (`ashesOfHollowmere.expansionTest.*`); the live folder keeps `ashesOfHollowmere.*`.
- Act 2 reachable only after flag `lich_dead`. No shortcut or chapter select.

## Pinned names (used across tasks)

| Thing | Name |
|---|---|
| New file | `expansion_test/vellmark.js`, loaded after `mere.js`, before `game.js` |
| Rooms (id → x,y,z) | `king_road` (1,-4,0), `vell_gate` (2,-4,0), `vell_market` (3,-4,0), `vell_temple` (3,-3,0), `tanners_row` (4,-4,0), `spire_foyer` (3,-5,0), `undercity` (4,-4,-3), `spire_archive` (3,-4,-3), `spire_vault` (3,-5,-3), `magister_sanctum` (3,-5,3) |
| Links | `castle_gate` e→`king_road` (blocked until `lich_dead`); road e↔gate e↔market; market s↔temple, e↔tanners, n↔foyer; tanners d↔undercity; undercity w↔archive (smugglers' grate); foyer d↔archive (warded door); archive n↔vault; foyer u↔sanctum |
| `LEVEL_NAMES` additions | `3: 'The Gilded Spire'`, `'-3': 'Under Vellmark'` |
| Item | `iron_crown` (placed in `sanctum` by vellmark.js; shows the gilded-eye seal), `conclave_ledger` (in archive) |
| Boss enemy id / special | `isolde`, `special: 'isolde'` in `magister_sanctum` |
| Flags | `vell_admitted`, `spire_unsealed`, `vault_emptied`, `ledger_delivered`, `isolde_dead` |
| Quests | `gilded` (main, Act 2, `derive`d from flags; hidden until `lich_dead`), `ledger` (side, staged) |
| game.js functions | `actOneComplete()` (replaces call to `win()` in `SPECIALS.lich.defeated`), `trueVictory()` |
| Records field | `trueWins` (int ≥0, default 0), shown in `index.html` as `#rec-truewins` labelled "True victories" |

## Review Focus

1. Reloading the page after "Continue to Act 2" — the save must still exist and load at the sanctum with `lich_dead` set (Task 3 playthrough step).
2. Typing commands while the Act 1 Complete modal is open, or after choosing Continue — the game must not say "The game is over" (`S.won` must stay false) (Task 3).
3. Trying to walk east from the gatehouse before Varkhul dies — blocked with a message (Task 1 test + Task 3 playthrough).
4. An old save (no Act 2 rooms or flags) — loads, Act 2 rooms get fresh items/enemies (Task 3 playthrough).
5. Fleeing from Isolde and returning — she must not keep a stale "mended"/turn state that breaks the gold-heal rule (Task 3).

---

### Task 1: Content test page and runner

**Files:**
- Create: `ashes-of-hollowmere/expansion_test/tests.html`, `ashes-of-hollowmere/expansion_test/tests/content.test.js`
- Modify: `tools/run-tests.ps1` (add optional `-Page` param, default stays `cougar-quest\tests.html`)

**Interfaces:**
- Produces: `tests.html` loading `../../cougar-quest/tests/harness.js`, then `data.js, rooms.js, systems.js, mere.js, vellmark.js` (no `game.js`), then `tests/content.test.js`, then `runTests()`.

- [ ] **Step 1: Write the tests** in `content.test.js`:
  - `every exit points to a real room` — for all rooms, each `exits` value is a key of `D.ROOMS`.
  - `no two rooms share map coordinates` — `x,y,z` unique.
  - `every room item, enemy, shop item and art key exists` in `D.ITEMS` / `D.ENEMIES` / `D.ART`.
  - `every enemy art and drop exists`; `every spell named by an item or NPC exists`.
  - `Act 2 rooms exist with pinned coordinates` — the 10 ids/coords from the table.
  - `castle gate east is blocked until lich_dead` — `D.ROOMS.castle_gate.canExit(g,'e')` returns a string with `g.flag = () => false`, and `null` with `g.flag = (f) => f === 'lich_dead'` (stub `g` with `flag`, `has`, `cls`).
  - `isolde is the boss` — `D.ENEMIES.isolde.special === 'isolde'`, `hp >= 200`, `D.ROOMS.magister_sanctum.enemy === 'isolde'`.
  - `gilded quest derives stages` — `D.QUESTS.gilded.derive(f=>false)` is 0/hidden value chosen by implementer; with `lich_dead` → 1; with `isolde_dead` → `done`.
- [ ] **Step 2: Run** `powershell -NoProfile -File tools/run-tests.ps1 -Page "ashes-of-hollowmere\expansion_test\tests.html"`. Expected: generic integrity tests PASS, Act 2 tests FAIL (vellmark.js missing → LOAD ERROR is acceptable at this point).
- [ ] **Step 3: Commit** test page, test file and runner change.

### Task 2: `vellmark.js` — the region

**Files:**
- Create: `ashes-of-hollowmere/expansion_test/vellmark.js`
- Modify: `ashes-of-hollowmere/expansion_test/index.html` (script tag after `mere.js`)

**Interfaces:**
- Consumes: room/NPC/hook conventions from `rooms.js`/`mere.js` (`g.print`, `g.flag`, `g.set`, `g.has`, `g.cls`, `g.xp`, `g.gold?` — check the `g` API in `game.js` before use; add to it only if a needed call is missing, and note it for Task 3).
- Produces: everything in the Pinned names table except the game.js functions.

- [ ] **Step 1: Write the file**, following `mere.js` layout: header comment with region map + flags list; `EXTRA_VERBS` if needed (e.g. `bribe`, `show`); `ART` for each new room and enemy; `ITEMS` (`iron_crown`, `conclave_ledger`, a city weapon and armor, a vault item or gold handling); `SPELLS` (2 new, one from the temple quest reward); `ENEMIES` (5–6 regular enemies, 60–110 hp, for a level 8–10 hero, plus `isolde`, ~220 hp, xp ≥300); `ROOMS` (10, pinned coordinates, a `shop` in `vell_market` with the city weapon/armor and potions, descriptions in the game's dry tone, `encounter` pools on road/undercity); `QUESTS.gilded` and `QUESTS.ledger`; `LEVEL_NAMES` additions exposed as `D.LEVEL_NAMES_EXTRA = {3:…, '-3':…}` for game.js to merge.
- [ ] **Step 2: Additive edits to existing rooms from vellmark.js:** `castle_gate.exits.e = 'king_road'`; wrap `castle_gate.canExit` so `e` is blocked with a message until `lich_dead`; push `iron_crown` into `sanctum.items`; wrap sanctum `desc` for the post-fight crown line if needed.
- [ ] **Step 3: Puzzles** — Vellmark Gate (blocks `e` until `vell_admitted`): `bribe`/`give gold` (50 gold), `show crown` (needs `iron_crown`), or arrive from the undercity side. Undercity reachable from `king_road` via a culvert as well as from `tanners_row`, so sneaking in works. Foyer `d` blocked until `spire_unsealed` (Knock, rogue pick lock, or show the Conclave seal from the ledger); archive also reachable via undercity grate. Vault: `take gold`/`empty` sets `vault_emptied`, gives ~150 gold. Temple priest: `give ledger` → `ledger_delivered`, teaches a spell.
- [ ] **Step 4: Run tests** (command from Task 1). Expected: all PASS.
- [ ] **Step 5: Commit.**

### Task 3: game.js hooks, records, Isolde

**Files:**
- Modify: `ashes-of-hollowmere/expansion_test/game.js`, `ashes-of-hollowmere/expansion_test/index.html`

**Interfaces:**
- Consumes: `D.ENEMIES.isolde`, flags `vault_emptied`, `isolde_dead`, `D.LEVEL_NAMES_EXTRA`.
- Produces: `actOneComplete()`, `trueVictory()`, `SPECIALS.isolde`, records `trueWins`.

- [ ] **Step 1: `actOneComplete()`** — records the win (`wins`, `fewestMoves`) like `win()` today, does **not** set `S.won` or delete the save, autosaves, shows modal titled `Act 1 Complete` with the gilded-eye text, the `queen_rest` line, the stats line, and buttons `Continue to Act 2` (hide modal) and `Play again`. `SPECIALS.lich.defeated` calls it and returns false so autosave runs.
- [ ] **Step 2: `trueVictory()`** — rename today's `win()` body into it with Act 2 ending text; increments `trueWins`; deletes save; `Play again` only. `SPECIALS.isolde.defeated` sets `isolde_dead` and calls it.
- [ ] **Step 3: `SPECIALS.isolde`** — `attack()`: every 3rd turn a signature attack (e.g. "Gilded Chains", ignores armor, 12–18); if `S.amulet === 'mere_tear'`, halve it with an Elspeth line. Every 4th turn, if hurt below 75%: when `!S.flags.vault_emptied`, heal 30 and print the gold line; otherwise print the empty-vault comic line. Use per-fight state on `C` (reset on each new fight) so fleeing doesn't break it.
- [ ] **Step 4: Records** — add `trueWins` to the default object, the loader's validated int list, and the display (`#rec-truewins`); add the stat row in `index.html`.
- [ ] **Step 5: `LEVEL_NAMES`** — merge `D.LEVEL_NAMES_EXTRA` if present.
- [ ] **Step 6: Run content tests.** Expected: all PASS.
- [ ] **Step 7: Playthrough check** in the browser pane, serving `ashes-of-hollowmere` with `tools/serve.ps1`, opening `/expansion_test/`. Inject test saves into `localStorage['ashesOfHollowmere.expansionTest.save.v1']` (built from a fresh game's save, edited) and reload, then type commands:
  1. At `sanctum`, `phylactery_destroyed` set, level 9 → `attack` until win → modal title "Act 1 Complete"; Continue; type `look` (no "game is over"); reload → save loads in sanctum; `take crown`, `examine crown` mentions gilded eye; journal shows The Gilded Eye.
  2. Fresh save at `castle_gate`, no `lich_dead` → `e` is blocked.
  3. Walk road→gate; each gate solution in turn admits you.
  4. At `magister_sanctum` without `vault_emptied` → see heal line; with it → see empty-vault line; flee and return once; win → "True Victory" modal; start screen shows True victories 1.
  5. Load a save copied from before this change (v1, no Act 2 keys) → loads.
  Console shows no errors.
- [ ] **Step 8: Commit.**

### Task 4: Docs

**Files:** Modify `ashes-of-hollowmere/expansion_test/README.md`, `ashes-of-hollowmere/expansion_test/SECURITY.md`

- [ ] **Step 1:** README: "Act 2: The Gilded Eye" section (what's new, counts), add `vellmark.js` to Files table, update feature counts.
- [ ] **Step 2:** SECURITY.md: dated update noting the `trueWins` records field is validated like the others; no new attack surface.
- [ ] **Step 3: Commit.**

### Task 5: Release

**Files:** Copy `vellmark.js`, `game.js`, `index.html`, `README.md`, `SECURITY.md` from `expansion_test/` to `ashes-of-hollowmere/`; restore live save keys in the copied `game.js`.

- [ ] **Step 1:** Copy; in live `game.js` set `SAVE_KEY = 'ashesOfHollowmere.save.v1'`, `RECORDS_KEY = 'ashesOfHollowmere.records.v1'` and drop the "EXPANSION TEST COPY" comment. Verify `diff` of the two `game.js` files is only those lines.
- [ ] **Step 2:** Serve and load `/ashes-of-hollowmere/`: game starts, no console errors, start screen shows True victories.
- [ ] **Step 3: Commit** "Ashes of Hollowmere: release Act 2".
- [ ] **Step 4:** Ask the owner, then push `act2-vellmark` and merge to `main` (PR or fast-forward, owner's choice).
- [ ] **Step 5:** Check `https://rabnerjon.github.io/Games/ashes-of-hollowmere/` loads, is interactive and lists `vellmark.js` in network requests.
