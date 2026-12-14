# Ashes of Hollowmere — Act 2: The Gilded Eye (Vellmark) — Design

**Date:** 2026-12-14
**Branch:** `act2-vellmark` (from up-to-date `main`)
**Status:** Ready for owner approval

## Intent and why

Defeating Varkhul, the Hollow King, currently ends the game. This expansion turns that fight
into the **end of Act 1** and adds **Act 2**: a road out of the valley to the city of
**Vellmark**, a conspiracy to unravel there, a new final boss and a true ending.

Why: players get a reason to keep playing their character after the big win, and the
owner (a student) gets a substantial, demo-able feature for a class assignment ("add one or
two features, commit, deploy from GitHub, be able to explain how each feature works").
Explainability matters: the code must stay as readable and well commented as the rest of
the game, which has beginner-friendly comments in every file.

## Story

- **Hook:** after Varkhul dies, his battered **iron crown** lies in the ash of the sanctum.
  Examining it reveals a seal that is not his: a **gilded eye**. With it is a letter (or the
  crown's inner band is engraved) making the link explicit: the **Gilded Conclave** of
  Vellmark taught Varkhul the ritual and paid for it. They sell long life to anyone rich
  enough to buy it; Varkhul was their first customer, and they have been studying his curse.
- **Villain:** **High Magister Isolde Varn**, head of the Conclave. She means to perfect the
  ritual so the city's nobles become deathless, fuelled by the deaths of the poor.
- **Payoff for the Drowned Mere:** if the player wears the **Tear of the Mere**
  (`mere_tear`), it matters in the final fight (see Boss).
- **Tone:** match the existing game: dry, playful narration ("Twenty years of rust have
  opinions"), ASCII art, puzzles with more than one solution.

## Goals

1. Killing Varkhul shows an **"Act 1 Complete"** screen instead of ending the game:
   - Records the win in the Hall of Records exactly as today (`wins`, `fewestMoves`).
   - Does **not** delete the save.
   - Buttons: **Continue to Act 2** (close the screen, keep playing the same character) and
     **Play again** (start screen, as today).
   - Text mentions the gilded eye and points east, e.g.
     ```
     ACT 1 COMPLETE — The Hollow King
     Varkhul is dust. But the iron crown bears a seal that isn't his:
     a gilded eye, the mark of Vellmark.
       [ Continue to Act 2 ]   [ Play again ]
     ```
   - The Drowned Queen line (`queen_rest`) and the stats line stay on this screen.
2. A new region of about **9–10 locations**, reachable only after `lich_dead`, via a new exit
   from the castle gatehouse (`castle_gate`) to **The King's Road**:
   ```
   Castle Gate → King's Road (bandits, wayshrine)
     → Vellmark Gate (entry puzzle)
       → Market Square (hub: shops, town crier who has heard of you)
          ├ Temple of the Dawn (priest who reads the seal; side quest)
          ├ Tanners' Row → Undercity sewers (smugglers' way into the Spire)
          └ The Gilded Spire: Archive (evidence) → Vault → Magister's Sanctum (boss)
   ```
   Exact room list may vary by one or two if the builder needs it, but these beats stay.
3. **Entry puzzle at Vellmark Gate** with at least three solutions, matching the house
   style (the castle postern has key / pick lock / Knock). Proposal: bribe the guard (gold),
   show Varkhul's crown (the guard panics and waves the "hero" through), or bypass the gate
   via the Undercity (reached from the road/outer wall). Builder may adjust.
4. **Spire access**: the Spire must be entered somehow non-trivial (e.g. the front door is
   barred; the Undercity smugglers' route or an Archive key opens it). Builder's call on the
   details as long as there is more than one way where reasonable.
5. **The Vault and the boss's key mechanic**: in combat, every few turns Isolde **pays gold
   from the Conclave vault to heal herself**. If the player has **emptied or sabotaged the
   vault first** (flag, e.g. `vault_emptied`), she tries and fails (comic line), and cannot
   heal. This mirrors Act 1, where smashing the phylactery first makes the lich killable.
   The fight must still be *winnable* without the vault trick, only much harder (unlike the
   lich, she is not immortal). Emptying the vault should also reward the player with gold.
6. **Boss: High Magister Isolde Varn** — tougher than Varkhul (he has 150 hp, dmg 10–16,
   def 8, xp 250). Suggested ~200–240 hp. Implemented as a new entry in `SPECIALS` in
   `game.js` (like `lich` and `queen`), with her gold-heal rule and one signature attack.
   **Tear of the Mere payoff:** if `S.amulet === 'mere_tear'`, it blunts her signature
   attack or breaks one of her wards, with a line of story text (Elspeth again).
7. **True ending**: defeating Isolde calls a new **true victory** function that does what
   `win()` does today: sets `S.won`, deletes the save, shows a victory screen with the
   final stats and offers **Play again**. Its text sums up both acts and reflects
   `queen_rest` if set.
8. **Hall of Records**: add a **True victories** stat (new field, e.g. `trueWins`),
   displayed on the start screen next to "Victories". The records loader must validate it
   like the other fields (whole number, in range; missing = 0). "Victories" keeps meaning
   Act 1 wins, so existing records still make sense.
9. **Quest journal**:
   - The main quest **The Hollow King** stays as is; its `doneText` can hint at Act 2.
   - A new main quest for Act 2 (e.g. **The Gilded Eye**) appears once `lich_dead` is set,
     with stages that follow the beats above, ideally `derive`d from flags like the Act 1
     quest so it can never get out of sync.
   - **One or two side quests** in the city (e.g. the Temple priest wants the Conclave's
     ledger from the Archive as proof; reward a blessing, spell or item).
10. **New content**, roughly the size of the Drowned Mere: about 5–6 new enemies sized for a
    level 8–10 character (current toughest regular enemies have 65–90 hp), the boss, 2 new
    spells, a handful of items (the iron crown, the ledger, a better weapon/armor in a city
    shop, the vault gold), 2–3 named NPCs (guard, priest, smuggler or crier), at least one
    shop in the Market Square, and ASCII art for the new rooms and enemies.
11. **Map**: the new rooms must show up correctly on the explored-area map without
    overlapping existing rooms on the same level (`x`/`y`/`z`). Either place Vellmark east
    of the castle on level 0 in free coordinates, or give the city its own `z` level with a
    name in `LEVEL_NAMES` (e.g. "Vellmark"), whichever renders cleanly.

## Non-goals

- No change to the Act 1 route, puzzles or balance, or to the Drowned Mere.
- No Act 3 tease that requires further content.
- No new UI panels beyond the Act 1 Complete screen, true victory screen and one new
  records stat.
- No framework, build step, libraries or network requests: it stays a static site.

## Anti-goals (would count as failure even if it "works")

- A player can enter Act 2 before Varkhul is dead.
- Old saves (made before this update) fail to load or lose progress.
- Killing Varkhul still wipes the save, so "Continue to Act 2" has nothing to continue.
- Act 2 content scattered through `rooms.js` / `data.js` so it can't be pointed to or removed.
- Code the owner can't explain: uncommented or clever-for-its-own-sake.
- Any regression of the security properties in `SECURITY.md` (CSP, `textContent` only, save
  validation, frame-busting).

## Constraints

- Plain HTML/CSS/JavaScript, no build. Hosted on **GitHub Pages** from the `rabnerjon/Games`
  repository; live at `https://rabnerjon.github.io/Games/ashes-of-hollowmere/`.
- Content Security Policy forbids inline scripts: new code must be in a `.js` file loaded by
  a `<script src>` tag in `index.html`.
- All text output via `textContent` (the game's `print`); never `innerHTML`.
- Save validation (`validateSave` in `game.js`) already accepts unknown rooms/flags added by
  expansions; new flags must match `^[a-z0-9_]{1,40}$`. Any new save field needs validation.
- Beginner-friendly comments, in the same style as `mere.js` (a "what this file is" header,
  a region map, a list of flags used).
- Working copy is `ashes-of-hollowmere/expansion_test/`, which is the full game with
  **different save/records keys** (`ashesOfHollowmere.expansionTest.*`) so testing never
  touches real saves. Release = copy the changed files up into `ashes-of-hollowmere/`,
  keeping the live folder's own save keys.

## Approaches considered

- **A. New add-on file `vellmark.js` plus small hooks in `game.js` — chosen.** All Act 2
  content (rooms, NPCs, enemies, items, spells, art, quests) in one file, loaded after
  `mere.js` and before `game.js`, using `Object.assign` into `window.GameData` exactly like
  `mere.js`. The only original-file changes: `game.js` (Act 1 Complete screen, true
  victory, Isolde's `SPECIALS` entry, records field), `index.html` (script tag, records
  stat), small additive tweaks to existing rooms done *from* `vellmark.js` where possible
  (the gatehouse's new east exit and the crown in the sanctum, as `mere.js` does for the
  woods and Nettle's hut). Chosen because it follows the project's proven pattern and gives
  the owner one clear file to explain.
- **B. Merge Act 2 into `rooms.js` / `data.js`.** Rejected: scatters the feature, harder to
  explain or remove.
- **C. Separate Act 2 page that imports the save.** Rejected: breaks continuity of the same
  character and adds save transfer for no benefit.

## Decided by the owner

- Varkhul's death is the end of Act 1, leading to a bigger story (not a victory lap).
- Act 2 is complete in this update: city, mystery, new final boss, true ending.
- Story as drafted above (Gilded Conclave, Isolde Varn, vault gold-heal mechanic, Tear payoff).
- Build approach A.
- No Act 2 shortcut or chapter select: Act 2 is reached only by playing through Act 1.
- No project log document for this expansion.

## Release (assistant's call)

The plan covers release too, since the assignment requires deploying from GitHub: copy the
changed files into `ashes-of-hollowmere/` (keeping its live save keys), commit on
`act2-vellmark`, then merge to `main` so GitHub Pages publishes it. Pushing and merging are
public actions, so the assistant asks the owner before each, and explains the steps so the
owner can describe them.

## Left to the builder

- Exact room ids, names, descriptions, coordinates, and enemy/item/spell stats.
- Exact puzzle mechanics within the constraints above.
- Exact quest stage wording and flag names.
- README update (new "Act 2" section) and a `SECURITY.md` note for the new records field.

## Verification

- Play through in a browser served locally (`tools/serve.ps1`): Act 1 Complete screen
  appears and keeps the save; reload continues in Act 2; region locked before `lich_dead`;
  each gate solution works; Isolde heals without the vault trick and can't with it; true
  victory screen; Hall of Records shows True victories.
- Load a save made before this update: it loads and plays.
- Check console for errors; CSP still blocks nothing legitimate.
- After release to `main`: the live GitHub Pages URL loads, is playable and includes Act 2.
