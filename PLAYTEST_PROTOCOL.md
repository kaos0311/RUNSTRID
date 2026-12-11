# RÚNSTRÍÐ — Internal Human Playtest Protocol (Milestone 1C)

**Status: prepared, NOT yet conducted. No human playtest results exist.** Everything in
`MILESTONE_1C_AAR.md` is automated HUGINN certification, which uses scripted and AI opponents only.

## 1. Purpose
Check whether the M1C provisional balance *feels* fair, clear and enjoyable to people. Automated
simulations cannot judge perceived fairness, clarity or enjoyment, and they model only MÍMIR and a few
scripted policies.

## 2. Participants and setup
- 6–12 internal testers: at least a third new to card games, a third experienced, the rest in between.
- Each tester uses their own browser (separate local profile; preview sessions do not share progress).
- Build: tag the tested commit and record it. Balance profile: `m1c`, the shipped default.
- Optional imported save: `tests/fixtures/m1a-developed-save.json`, for development-decision tasks without grinding.
- One facilitator per session observes silently, records times and quotes, and answers only blocking questions.

## 3. Sessions (about 60–75 minutes each)
| # | Task | What to observe or measure |
|---|---|---|
| A | **Beginner experience**: begin a saga, read the Codex, play 1 battle vs Novice with the starter deck | Time to first card played; rules questions asked; misunderstandings (Guard, Swift, Ranged, Rune Power) |
| B | **First vs second player**: 4 battles vs Warrior, alternating who goes first (2 + 2) | Results by seat; whether testers notice and *understand* the second player's +1 opening Rune Power; perceived seat fairness (1–5) |
| C | **Defensive deck viability**: build a Guard and high-health deck; 2 battles vs Jarl | Wins and losses; battle length (turns, minutes); boredom or stalemate moments; whether testers feel defence can win |
| D | **Offensive deck viability**: build a Swift and high-attack deck; 2 battles vs Jarl | Same measures as C; whether aggression feels mandatory or optional |
| E | **Formation counterplay**: one tester fields formation-ready cards (imported developed save); note how often formations form and how the opponent responds | Do testers understand why a formation formed or broke? Do they find counterplay (removing a member)? Perceived formation strength (1–5) |
| F | **Development decision clarity**: on developed copies, choose a specialization and a god; read every option before committing | Can testers predict the resulting stats before confirming? Did the incompatibility notes (attack floor, duplicate keywords) make sense? Any regret after the permanent oath? |
| G | **Free play**: 2 battles with any deck and difficulty | Enjoyment and replayability (1–5); "Would you play another battle now?" (yes/no) |

## 4. Questionnaire (after each session; 1 = strongly disagree, 5 = strongly agree)
1. The rules were clear enough to make real decisions.
2. Going first or second did not decide the battle.
3. Defensive play is a viable way to win.
4. Offensive play is a viable way to win.
5. I understood when and why formations activated.
6. I could counter my opponent's formations.
7. Before confirming a specialization or god, I knew exactly what it would do.
8. The results felt fair; wins and losses came from decisions.
9. Battles lasted about the right time.
10. I enjoyed the session and would play again.
Free text: the most confusing moment, the most satisfying moment, and anything that felt unfair.

## 5. Recorded data (per battle)
Tester ID, experience level, seat (first or second), decks, difficulty, result, turns, minutes,
concession (yes/no), formations formed, and observer notes. Store everything in one CSV per round
(`reports/playtest/round-N.csv`). Report the raw counts. With fewer than about 30 battles per
condition, treat results as qualitative signals, not statistics.

## 6. Success signals (for founder review, not automatic pass or fail)
- Seat question (Q2) averages ≥ 3.5, and testers can explain the opening compensation.
- Neither Q3 nor Q4 averages below 3.
- Development clarity (Q7) averages ≥ 4, with no tester surprised by a permanent choice.
- Fewer than 10 % of battles feel stalemated (observer judgement), and the median battle lasts 15 minutes or less.
- Enjoyment (Q10) averages ≥ 3.5.

## 7. Reporting rules
- Report only what was observed. Never extrapolate human results from simulations, or the reverse.
- Keep automated certification and human playtest results in separate sections of any report.
