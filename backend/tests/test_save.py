"""Persistence & save-validation tests. Uses an isolated slot so the real local profile is untouched."""
import copy
import uuid

import pytest

from lib.save_rules import integrity_errors, transition_errors
from models.save import GameSave

NOW = "2026-01-01T00:00:00+00:00"


def make_save(n=4):
    cards = []
    for i in range(n):
        cards.append({
            "id": str(uuid.uuid4()), "base_id": "young_ragnar" if i < 2 else "draugr", "serial": i + 1, "created_at": NOW,
            "development": {"xp": 0, "level": 1, "specialization": None, "affiliation": None, "saga_title": None},
            "record": {}, "accomplishments": [], "history": [{"at": NOW, "kind": "created", "text": "x"}],
            "cosmetic": {"frame": "iron", "backdrop": "none"},
        })
    return {
        "save_version": 1, "revision": 0,
        "profile": {"name": "Test", "created_at": NOW},
        "cards": cards,
        "decks": [{"id": "d1", "name": "Deck", "card_ids": [cards[0]["id"]], "updated_at": NOW}],
        "mimir": {}, "updated_at": NOW,
    }


def develop(card, level, xp, **dev):
    card["development"].update(level=level, xp=xp, **dev)
    card["record"].update(battles=3, played=3)
    return card


@pytest.fixture
def slot(client):
    s = f"t{uuid.uuid4().hex[:12]}"
    yield s
    client.delete("/save", params={"slot": s})


def test_rules_reject_affiliation_change_and_card_removal():
    old = make_save()
    old["cards"][0]["development"].update(level=3, xp=60, affiliation="thor")
    new = copy.deepcopy(old)
    new["cards"][0]["development"]["affiliation"] = "odin"
    errs = transition_errors(GameSave(**old), GameSave(**new))
    assert any("permanent" in e for e in errs)
    removed = copy.deepcopy(old)
    removed["cards"].pop(1)
    assert any("cannot be removed" in e for e in transition_errors(GameSave(**old), GameSave(**removed)))


def test_rules_duplicate_copies_remain_independent():
    old = make_save()
    new = copy.deepcopy(old)
    new["cards"][0]["development"].update(level=2, xp=30, specialization="raider")
    assert transition_errors(GameSave(**old), GameSave(**new)) == []
    assert new["cards"][1]["development"]["specialization"] is None


def test_integrity_rejects_bad_deck_and_duplicate_ids():
    s = make_save()
    s["decks"][0]["card_ids"].append("ghost")
    assert integrity_errors(GameSave(**s))
    d = make_save()
    d["cards"][1]["id"] = d["cards"][0]["id"]
    assert any("Duplicate" in e for e in integrity_errors(GameSave(**d)))


def test_api_save_lifecycle(client, slot):
    p = {"slot": slot}
    assert client.get("/save", params=p).status_code == 404
    r = client.put("/save", params=p, json=make_save())
    assert r.status_code == 200 and r.json()["revision"] == 1
    saved = r.json()
    assert client.get("/save", params=p).json()["cards"] == saved["cards"]

    stale = copy.deepcopy(saved)
    stale["revision"] = 0
    assert client.put("/save", params=p, json=stale).status_code == 409

    dev = copy.deepcopy(saved)
    develop(dev["cards"][0], 3, 60, affiliation="tyr")
    r2 = client.put("/save", params=p, json=dev)
    assert r2.status_code == 200 and r2.json()["revision"] == 2

    swap = r2.json()
    swap["cards"][0]["development"]["affiliation"] = "freyja"
    r3 = client.put("/save", params=p, json=swap)
    assert r3.status_code == 422 and any("permanent" in e for e in r3.json()["detail"])


def test_api_import_export_and_backup_restore(client, slot):
    p = {"slot": slot}
    first = client.put("/save", params=p, json=make_save()).json()
    exported = client.get("/save", params=p).json()

    bad = copy.deepcopy(exported)
    bad["save_version"] = 99
    assert client.post("/save/import", params=p, json=bad).status_code == 422

    other = make_save(6)
    imp = client.post("/save/import", params=p, json=other)
    assert imp.status_code == 200 and len(imp.json()["cards"]) == 6

    backups = client.get("/save/backups", params=p).json()
    assert backups and backups[0]["reason"] == "before import" and backups[0]["card_count"] == 4
    restored = client.post(f"/save/backups/{backups[0]['id']}/restore", params=p)
    assert restored.status_code == 200
    assert [c["id"] for c in restored.json()["cards"]] == [c["id"] for c in first["cards"]]
    assert client.post("/save/backups/nope/restore", params=p).status_code == 404


def test_plausibility_rejects_impossible_progress():
    cases = [
        lambda c: c["development"].update(level=5, xp=0),                       # level/XP mismatch
        lambda c: develop(c, 1, 0, affiliation="thor"),                          # oath below level 3
        lambda c: develop(c, 2, 25, specialization="dragonlord"),                # unknown specialization
        lambda c: develop(c, 3, 60, saga_title="Ragnar the Oathbearer"),         # title below level 4
        lambda c: c["accomplishments"].append({"id": "victor", "earned_at": NOW}),  # unsupported award
        lambda c: c["record"].update(wins=4, battles=1, played=1),               # wins > battles
        lambda c: c["development"].update(level=2, xp=30),                       # XP without battles
        lambda c: c.update(base_id="odin_allfather"),                            # unknown card
    ]
    for mutate in cases:
        s = make_save()
        mutate(s["cards"][0])
        assert integrity_errors(GameSave(**s)), mutate
    ok = make_save()
    develop(ok["cards"][0], 3, 60, specialization="raider", affiliation="thor")
    ok["cards"][0]["record"].update(kills=1)
    ok["cards"][0]["accomplishments"].append({"id": "first_blood", "earned_at": NOW})
    assert integrity_errors(GameSave(**ok)) == []


def test_oath_survives_import_restore_and_reset(client, slot):
    p = {"slot": slot}
    first = client.put("/save", params=p, json=make_save()).json()           # rev 1, no oath
    sworn = copy.deepcopy(first)
    develop(sworn["cards"][0], 3, 60, affiliation="thor")
    sworn = client.put("/save", params=p, json=sworn).json()
    assert sworn["cards"][0]["development"]["affiliation"] == "thor"

    tampered = copy.deepcopy(sworn)
    tampered["cards"][0]["development"]["affiliation"] = "freyja"
    r = client.post("/save/import", params=p, json=tampered)
    assert r.status_code == 422 and any("permanent" in e for e in r.json()["detail"])

    pre_oath = [b for b in client.get("/save/backups", params=p).json() if b["revision"] == 1][0]
    r = client.post(f"/save/backups/{pre_oath['id']}/restore", params=p)
    assert r.status_code == 422, "restoring a pre-oath backup must not erase a sworn affiliation"

    assert client.delete("/save", params=p).status_code == 204
    assert client.post("/save/import", params=p, json=tampered).status_code == 422
    assert client.post("/save/import", params=p, json=sworn).status_code == 200


def test_profiles_are_isolated_by_slot(client, slot):
    other = slot + "b"
    try:
        client.put("/save", params={"slot": slot}, json=make_save(4))
        client.put("/save", params={"slot": other}, json=make_save(6))
        assert len(client.get("/save", params={"slot": slot}).json()["cards"]) == 4
        assert len(client.get("/save", params={"slot": other}).json()["cards"]) == 6
        assert client.get("/save", params={"slot": "BAD SLOT!"}).status_code == 422
    finally:
        client.delete("/save", params={"slot": other})


def test_m1c_balance_keeps_earlier_saves_compatible(client, slot):
    """M1C changed balance values only (save_version unchanged). A save holding copies developed under
    M1A rules (e.g. Vanguard at old values, an affiliation now flagged incompatible) still validates,
    stores and reloads unchanged, and its affiliations stay permanent."""
    save = make_save()
    develop(save["cards"][0], 3, 60, specialization="vanguard", affiliation="freyja")
    develop(save["cards"][2], 3, 60, specialization=None, affiliation="tyr")
    assert integrity_errors(GameSave.model_validate(save)) == []
    r = client.put("/save", params={"slot": slot}, json=save)
    assert r.status_code == 200, r.text
    got = client.get("/save", params={"slot": slot}).json()
    assert got["save_version"] == 1
    assert [c["development"] for c in got["cards"]] == [c["development"] for c in save["cards"]]
    changed = copy.deepcopy(got)
    changed["cards"][0]["development"]["affiliation"] = "thor"
    assert client.put("/save", params={"slot": slot}, json=changed).status_code == 422
