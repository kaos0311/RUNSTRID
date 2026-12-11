# Card Catalogue (provisional — source of truth: `frontend/src/game/data/cards.ts`)

No card has a rarity class. Rarity emerges from each copy's developed configuration.

| Card | Group | Cost | Atk/HP | Keywords | Effect | Specializations | Saga name (L4) |
|---|---|---|---|---|---|---|---|
| Young Ragnar | Named | 4 | 3/4 | — | Rally: other allies +1 attack | Vanguard / Raider | Ragnar the Oathbearer |
| Young Lagertha | Named | 3 | 2/4 | Guard | On play: restore 2 Hearth | Vanguard / Skirmisher | Lagertha Shieldsworn |
| Young Björn | Named | 4 | 3/5 | Guard | Turn start: heal 1 self | Raider / Vanguard | Björn Ironhide |
| Young Ívarr | Named | 3 | 2/3 | — | Active Cunning Strike (2 rune, CD 2): 2 dmg weakest enemy | Marksman / Vanguard | Ívarr the Far-Seeing |
| Young Ubba | Named | 3 | 2/3 | — | Reinforce: other allies +1 health | Vanguard / Raider | Ubba Warbanner |
| Young Hvítserkr | Named | 3 | 4/2 | Swift | — | Raider / Vanguard | Hvítserkr Whitecloak |
| Young Sigurðr | Named | 2 | 2/2 | — | On play: 1 dmg weakest enemy | Skirmisher / Marksman | Sigurðr Serpent-Eye |
| Norse Shieldmaiden | General | 2 | 1/3 | Guard | — | Vanguard / Raider | Shieldmaiden of the Long Watch |
| Norse Berserker | General | 2 | 3/1 | Swift | — | Vanguard / Warden | Berserker of the Red Mist |
| Norse Spearman | General | 2 | 2/3 | — | On play: strongest enemy −1 attack | Warden / Raider | Spearwall Veteran |
| Norse Archer | General | 2 | 2/1 | Ranged | — | Vanguard / Warden | Raven-Feather Archer |
| Norse Runecaster | General | 3 | 2/3 (M1C; was 1/3) | — | Active Rune Bolt (2 rune, CD 2): 2 dmg enemy Hearth | Vanguard / Marksman | Runecaster of the Standing Stones |
| Norse Seer | General | 2 | 1/3 (M1C; was 1/2) | — | On play: draw 1 | Vanguard / Warden | Seer of the Nine Paths |
| Norse Hearthguard | General | 3 | 1/5 | Guard | — | Raider / Vanguard | Hearthguard of the Old Hall |
| Jötunn Warrior | General | 6 | 6/7 | — | — | Raider / Warden | Jötunn of the Frost Pass |
| Draugr | General | 3 | 2/2 | — | Undying: first death returns at 1 health | Raider / Vanguard | Draugr of the Barrow |

Starter collection: 7 named × 3 + 8 general × 2 + Shieldmaiden × 3 = **40 copies**.

Specializations: Vanguard (+3 HP −1 Atk; M1C, was +1/−1), Raider (+1 Atk −1 HP), Warden (Guard, −1 Atk),
Skirmisher (Swift, −1 HP), Marksman (Ranged, −1 HP).
Gods: Odin (Æsir; Ranged, −1 Atk), Thor (Æsir; +1 Atk −1 HP), Týr (Æsir; Guard, −1 Atk),
Freyja (Vanir; +3 HP −1 Atk; M1C, was +1/−1), Njörðr (Vanir; Swift, −1 HP). Options that would drop health below 1 are
unavailable for that copy. M1C: options that would drop an attacking warrior below 1 attack, or grant a
keyword the card already has, are incompatible and disclosed before selection (see `reports/m1c-compatibility.md`).

Art: original AI-generated illustrations in `frontend/public/art/` (not likenesses of any actor).
