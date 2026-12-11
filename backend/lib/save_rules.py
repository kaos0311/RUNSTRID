"""Save validation: structural integrity + permanence rules between consecutive saves.

The server is the guard for persistent identity: card copies can never be deleted or re-based,
GUÐBAND affiliation and ARFR specialization are permanent once chosen, and earned progress
(XP, records, accomplishments) can never be rolled back through a normal save.
"""
from models.save import GameSave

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
    return errors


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
