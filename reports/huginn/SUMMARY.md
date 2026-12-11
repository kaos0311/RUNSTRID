# HUGINN Milestone 1A — actual simulation results

Generated 2026-12-11T14:46:06.116Z from 15 batch files.

**Planned 100000 · completed 100000 · invalid states 0 · unhandled exceptions 0 · action-cap (loop) hits 0 · turn-limit draws 111 · illegal attempts correctly rejected 77799 · CPU time 5361 s (15 parallel processes)**

| Batch | Scenario | Games | A win | B win | Draw | 1st-player win | Turns avg / med / max | Rune use | Net Hearth dmg A / B | Invalid | Exc | ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A1 | Novice (A) vs Warrior (B), base mirror | 5000/5000 | 37.4% | 62.6% | 0.0% | 74.6% | 16.7 / 17 / 34 | 78.3% | 20.2 / 15.8 | 0 | 0 | 270205 |
| A2 | Warrior (A) vs Jarl (B), base mirror | 5000/5000 | 45.5% | 54.5% | 0.0% | 74.7% | 19.8 / 19 / 50 | 73.7% | 16.4 / 15.3 | 0 | 0 | 315401 |
| A3 | Novice (A) vs Jarl (B), base mirror | 5000/5000 | 31.7% | 68.3% | 0.0% | 72.2% | 18.1 / 18 / 36 | 76.4% | 20.4 / 14.1 | 0 | 0 | 290212 |
| B1 | Base deck mirror, Jarl vs Jarl | 10000/10000 | 50.8% | 49.2% | 0.0% | 72.9% | 21.0 / 21 / 54 | 71.1% | 15.2 / 15.5 | 0 | 0 | 438520 |
| B2 | Starter Warband (L1) vs base deck, Warrior vs Warrior | 10000/10000 | 66.3% | 33.8% | 0.0% | 75.2% | 17.7 / 17 / 43 | 76.4% | 12.8 / 19.8 | 0 | 0 | 407307 |
| D1 | All-Vanguard L3 (Freyja) vs undeveloped base, Jarl | 5000/5000 | 0.1% | 99.9% | 0.0% | 50.1% | 18.4 / 18 / 36 | 70.2% | 26.0 / 2.3 | 0 | 0 | 292093 |
| D2 | All-Raider L3 (Thor) vs undeveloped base, Jarl | 5000/5000 | 59.6% | 40.4% | 0.0% | 73.6% | 19.8 / 19 / 54 | 71.8% | 11.9 / 16.9 | 0 | 0 | 293398 |
| D3 | Random legal development vs undeveloped base, Jarl | 5000/5000 | 31.4% | 68.6% | 0.0% | 67.0% | 21.8 / 22 / 52 | 69.6% | 19.3 / 11.1 | 0 | 0 | 337705 |
| F1 | Trinity-ready warband: formations ON (A) vs OFF (B), identical decks | 5000/5000 | 71.3% | 26.4% | 2.2% | 63.5% | 39.7 / 38 / 60 | 43.0% | 7.5 / 19.1 | 0 | 0 | 457681 |
| F2 | Duality-ready warband (L2): formations ON (A) vs OFF (B), identical decks | 5000/5000 | 55.3% | 44.7% | 0.0% | 76.8% | 19.8 / 19 / 56 | 69.0% | 13.6 / 16.0 | 0 | 0 | 291684 |
| F3 | Trinity-ready warband, formations ON vs base deck | 5000/5000 | 9.6% | 90.4% | 0.0% | 58.0% | 23.7 / 23 / 58 | 60.7% | 23.7 / 5.3 | 0 | 0 | 366903 |
| F4 | Trinity-ready warband, formations OFF vs base deck | 5000/5000 | 4.5% | 95.5% | 0.0% | 53.6% | 23.3 / 23 / 58 | 60.9% | 24.9 / 3.8 | 0 | 0 | 357895 |
| P1 | Base mirror, Warrior vs Warrior, first player swapped per seed | 10000/10000 | 50.4% | 49.6% | 0.0% | 76.8% | 18.1 / 17 / 38 | 77.3% | 16.5 / 16.7 | 0 | 0 | 417301 |
| P2 | Base mirror, Novice vs Novice, first player swapped per seed | 10000/10000 | 49.3% | 50.7% | 0.0% | 73.8% | 14.7 / 15 / 27 | 74.2% | 19.9 / 19.6 | 0 | 0 | 376313 |
| S1 | Random decks/development/agents incl. chaos agent with illegal attempts | 10000/10000 | 50.6% | 49.4% | 0.0% | 58.0% | 22.3 / 19 / 59 | 60.3% | 15.6 / 15.9 | 0 | 0 | 448242 |

## Card deployment & contribution (batches B1, B2, P1, P2, A1–A3; undeveloped cards)

Deployment rate = share of side-games in which the card was deployed at least once. Win-when-deployed is correlational, not causal.

| Card | Deployment rate | Avg copies deployed | Win rate when deployed |
|---|---|---|---|
| Young Björn | 66.1% | 1.34 | 54.3% |
| Young Hvítserkr | 66.0% | 1.29 | 53.8% |
| Young Lagertha | 60.6% | 1.33 | 53.6% |
| Young Ragnar | 70.1% | 1.31 | 53.3% |
| Jötunn Warrior | 38.8% | 1.00 | 51.1% |
| Norse Spearman | 54.7% | 1.26 | 49.9% |
| Young Sigurðr | 55.1% | 1.29 | 49.7% |
| Young Ubba | 65.0% | 1.29 | 49.7% |
| Norse Hearthguard | 54.6% | 1.30 | 49.0% |
| Young Ívarr | 64.1% | 1.30 | 48.8% |
| Norse Berserker | 55.5% | 1.25 | 48.4% |
| Norse Archer | 56.2% | 1.24 | 48.4% |
| Draugr | 36.8% | 1.00 | 47.3% |
| Norse Shieldmaiden | 53.9% | 1.30 | 47.2% |
| Norse Runecaster | 57.0% | 1.28 | 44.3% |
| Norse Seer | 49.9% | 1.26 | 44.0% |

## Formation activation & effectiveness

| Batch | Formation | Side-games active | Win rate when active |
|---|---|---|---|
| F1 | United by Oath | 2328 | 69.6% |
| F1 | The Iron Bloodline | 2851 | 90.8% |
| F1 | The Raven's Gambit | 443 | 86.2% |
| F1 | Brothers in Arms | 1302 | 69.7% |
| F1 | Strength and Cunning | 3743 | 77.8% |
| F1 | Brotherhood of Steel | 1333 | 90.8% |
| F2 | Strength and Cunning | 1761 | 77.6% |
| F2 | Brothers in Arms | 1822 | 69.1% |
| F2 | United by Oath | 2033 | 73.7% |
| F3 | Strength and Cunning | 1705 | 17.4% |
| F3 | Brotherhood of Steel | 356 | 34.8% |
| F3 | Brothers in Arms | 1097 | 9.9% |
| F3 | United by Oath | 1505 | 16.5% |
| F3 | The Iron Bloodline | 563 | 35.3% |
| F3 | The Raven's Gambit | 186 | 41.4% |
| S1 | United by Oath | 1436 | 67.6% |
| S1 | Brothers in Arms | 1435 | 58.8% |
| S1 | Strength and Cunning | 1503 | 65.3% |
| S1 | Brotherhood of Steel | 20 | 90.0% |
| S1 | The Raven's Gambit | 36 | 77.8% |
| S1 | The Iron Bloodline | 28 | 92.9% |

## Invalid-state / exception samples

None recorded.
