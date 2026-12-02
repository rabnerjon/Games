# Cougar Quest — Freshman Fall at BYU

A small browser game that sums up my first semester at BYU (UNIV 101 final project).
Walk around a pixel-art campus and step into each building to take a short "final" that
teaches one real idea from each class. Pass all five, then walk up to the **Y** for the
end screen, which ties each class to an Aim of a BYU Education.

| Building | Class | Game | What it teaches |
|---|---|---|---|
| TMCB | Math 112 (Calculus 1) | Derivative Dash | Five derivative rules |
| TMCB | Intro to Computer Science | Python Puzzles | Variables, if/else, loops, functions |
| EB | Intro to Cybersecurity | Login Breaker | How websites work + SQL injection, and how to stop it |
| Kimball Tower | American Heritage | Founders' Quiz | Eight founding-era and political-thought readings |
| JSB | Jesus Christ & His Everlasting Gospel | Doctrinal Mastery Race | Finding Doctrinal Mastery passages |

## How to play

Double-click **`index.html`**. It runs offline with no installs and no internet.

- **WASD / arrow keys** to walk (tap a key to take one step)
- **Walk into a door** to start that class
- **Walk to the Y** on the mountain after passing all five classes

### Presenter shortcuts

| Key | Action |
|---|---|
| `1`–`5` | Open Calc, CS, Cyber, American Heritage, or Gospel directly |
| `0` | Open the end screen (works even before all five are passed) |
| `Esc` | Close the current game and return to campus |
| `H` | Show or hide help |
| `M` | Mute or unmute |

Progress is saved in the browser. Use **Reset semester** on the title card or **Restart semester**
on the end screen to start over.

## Tests

Open **`tests.html`** in a browser to run every test. To run them headless from the repo root
(this needs Chrome):

```powershell
powershell -NoProfile -File tools/run-tests.ps1
```

## Sources and credits

- **American Heritage:** questions come from the course readings: the Mayflower Compact,
  Federalist No. 10 and No. 78, Washington's Farewell Address, Burke's Speech to the Electors of
  Bristol, the Seneca Falls Declaration of Sentiments, Frederick Douglass's "What to the Slave Is
  the Fourth of July?", and Rawls's *A Theory of Justice*.
- **Doctrinal Mastery:** passages and key phrases come from the official list,
  [Doctrinal Mastery Passages and Key Phrases](https://www.churchofjesuschrist.org/study/manual/doctrinal-mastery-core-document-2023/doctrinal-mastery-passages-and-key-phrases?lang=eng).
- **Login Breaker** is a simulation. No real system or network is involved.
  *Only test systems you own or have permission to test.*
- Built with plain HTML, CSS, and JavaScript, with help from Claude.
