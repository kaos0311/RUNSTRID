"""Server copy of progression constants used for save plausibility checks.

MUST match frontend/src/game/data/{config,cards,development}.ts. A Vitest test
(src/game/__tests__/constants-sync.test.ts) parses this file and fails on any drift.
"""
LEVEL_THRESHOLDS = [0, 25, 60, 110, 180]
SPECIALIZATION_LEVEL = 2
AFFILIATION_LEVEL = 3
SAGA_TITLE_LEVEL = 4
BASE_IDS = ["young_ragnar", "young_lagertha", "young_bjorn", "young_ivarr", "young_ubba", "young_hvitserkr", "young_sigurdr", "norse_shieldmaiden", "norse_berserker", "norse_spearman", "norse_archer", "norse_runecaster", "norse_seer", "norse_hearthguard", "jotunn_warrior", "draugr"]
SPECIALIZATION_IDS = ["vanguard", "raider", "warden", "skirmisher", "marksman"]
GOD_IDS = ["odin", "thor", "tyr", "freyja", "njordr"]
ACCOMPLISHMENT_THRESHOLDS = {"first_blood": ("kills", 1), "giant_slayer": ("giant_kills", 1), "hearth_breaker": ("hearth_damage", 10), "survivor": ("survived", 1), "victor": ("wins", 5), "veteran": ("battles", 10)}
