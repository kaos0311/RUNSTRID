"""Save validation: structural integrity + permanence rules between consecutive saves.

The server is the guard for persistent identity: card copies can never be deleted or re-based,
GUÐBAND affiliation and ARFR specialization are permanent once chosen, and earned progress
(XP, records, accomplishments) can never be rolled back through a normal save.
"""
from lib.game_constants import (
    ACCOMPLISHMENT_THRESHOLDS, AFFILIATION_LEVEL, BASE_IDS, GOD_IDS, LEVEL_THRESHOLDS,
    SAGA_TITLE_LEVEL, SPECIALIZATION_IDS, SPECIALIZATION_LEVEL,
)
from models.save import CardCopy, GameSave

SAVE_VERSION = 1


def integrity_errors(save: GameSave) -> list[str]:
    errors: list[str] = []
    if save.save_version != SAVE_VERSION:
        errors.append(f"Unsupported save_version {save.save_version} (expected {SAVE_VERSION}).")
    ids = [c.id for c in save.cards]
    if len(set(ids)) != len(ids):
        errors.append("Duplicate card copy ids.")
    serials = [c.serial for c in save.cards]
    if len(set(serials)) != len(serials):
        errors.append("Duplicate card serial numbers.")
    known = set(ids)
    deck_ids = [d.id for d in save.decks]
    if len(set(deck_ids)) != len(deck_ids):
        errors.append("Duplicate deck ids.")
    for d in save.decks:
        if len(set(d.card_ids)) != len(d.card_ids):
            errors.append(f"Deck '{d.name}' lists a card copy twice.")
        missing = [cid for cid in d.card_ids if cid not in known]
        if missing:
            errors.append(f"Deck '{d.name}' references unknown card copies.")
    for c in save.cards:
        errors.extend(plausibility_errors(c))
    return errors


def level_for_xp(xp: int) -> int:
    return max(i + 1 for i, t in enumerate(LEVEL_THRESHOLDS) if xp >= t)


def plausibility_errors(c: CardCopy) -> list[str]:
    """Reject impossible progression records (local-tamper resistance, not production anti-cheat)."""
    e: list[str] = []
    d, r = c.development, c.record
    tag = f"Card copy {c.id}"
    if c.base_id not in BASE_IDS:
        e.append(f"{tag}: unknown base card '{c.base_id}'.")
    if d.level != level_for_xp(d.xp):
        e.append(f"{tag}: level {d.level} does not match {d.xp} XP.")
    if d.specialization is not None and (d.specialization not in SPECIALIZATION_IDS or d.level < SPECIALIZATION_LEVEL):
        e.append(f"{tag}: invalid specialization for level {d.level}.")
    if d.affiliation is not None and (d.affiliation not in GOD_IDS or d.level < AFFILIATION_LEVEL):
        e.append(f"{tag}: invalid divine affiliation for level {d.level}.")
    if d.saga_title is not None and d.level < SAGA_TITLE_LEVEL:
        e.append(f"{tag}: saga title requires level {SAGA_TITLE_LEVEL}.")
    if r.wins > r.battles or r.survived > r.battles or r.giant_kills > r.kills or r.battles > r.played:
        e.append(f"{tag}: impossible battle record.")
    if d.xp > 0 and r.battles == 0:
        e.append(f"{tag}: XP without any recorded battle.")
    for a in c.accomplishments:
        rule = ACCOMPLISHMENT_THRESHOLDS.get(a.id)
        if rule is None or getattr(r, rule[0]) < rule[1]:
            e.append(f"{tag}: accomplishment '{a.id}' is not supported by its record.")
    if len({a.id for a in c.accomplishments}) != len(c.accomplishments):
        e.append(f"{tag}: duplicate accomplishment.")
    return e


def ledger_errors(save: GameSave, ledger: dict[str, dict]) -> list[str]:
    """Permanent oath ledger: a sworn affiliation/specialization survives reset, import and restore."""
    e: list[str] = []
    for c in save.cards:
        entry = ledger.get(c.id)
        if not entry:
            continue
        if entry.get("affiliation") and c.development.affiliation != entry["affiliation"]:
            e.append(f"Card copy {c.id}: divine affiliation is permanent ({entry['affiliation']}).")
        if entry.get("specialization") and c.development.specialization != entry["specialization"]:
            e.append(f"Card copy {c.id}: specialization is permanent ({entry['specialization']}).")
    return e


def transition_errors(old: GameSave, new: GameSave) -> list[str]:
    errors: list[str] = []
    new_cards = {c.id: c for c in new.cards}
    for oc in old.cards:
        nc = new_cards.get(oc.id)
        if nc is None:
            errors.append(f"Card copy {oc.id} cannot be removed.")
            continue
        if nc.base_id != oc.base_id or nc.serial != oc.serial:
            errors.append(f"Card copy {oc.id} identity cannot change.")
        od, nd = oc.development, nc.development
        if od.affiliation is not None and nd.affiliation != od.affiliation:
            errors.append(f"Card copy {oc.id}: divine affiliation is permanent.")
        if od.specialization is not None and nd.specialization != od.specialization:
            errors.append(f"Card copy {oc.id}: specialization is permanent.")
        if od.saga_title is not None and nd.saga_title != od.saga_title:
            errors.append(f"Card copy {oc.id}: saga title cannot be removed.")
        if nd.xp < od.xp or nd.level < od.level:
            errors.append(f"Card copy {oc.id}: development cannot decrease.")
        for field, value in oc.record.model_dump().items():
            if getattr(nc.record, field) < value:
                errors.append(f"Card copy {oc.id}: record '{field}' cannot decrease.")
        if not {a.id for a in oc.accomplishments} <= {a.id for a in nc.accomplishments}:
            errors.append(f"Card copy {oc.id}: accomplishments cannot be removed.")
        if len(nc.history) < len(oc.history):
            errors.append(f"Card copy {oc.id}: history cannot be truncated.")
    return errors
