"""Local profile save: versioned storage with validation, backups and recovery.

Single local profile (no login). `slot` defaults to "local"; other slots exist for isolated tests and
future multi-profile support. Combat results reported by the client are trusted ONLY for local PvE
progression — never for rankings or global rarity (see ARCHITECTURE.md).
"""
import uuid
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, HTTPException, Query, Response

from lib.db import db
from lib.save_rules import integrity_errors, ledger_errors, transition_errors
from models.save import BackupInfo, GameSave

router = APIRouter()
SLOT = Query("local", pattern=r"^[a-z0-9_-]{1,32}$")
MAX_BACKUPS = 10


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def _load(slot: str) -> GameSave | None:
    doc = await db.saves.find_one({"slot": slot}, {"_id": 0, "slot": 0})
    return GameSave(**doc) if doc else None


async def _store(slot: str, save: GameSave) -> None:
    await db.saves.replace_one({"slot": slot}, {"slot": slot, **save.model_dump()}, upsert=True)


async def _backup(slot: str, save: GameSave, reason: str) -> None:
    await db.save_backups.insert_one(
        {"id": str(uuid.uuid4()), "slot": slot, "created_at": _now(), "reason": reason, "save": save.model_dump()}
    )
    stale = await db.save_backups.find({"slot": slot}, {"_id": 0, "id": 1}).sort("created_at", -1).skip(MAX_BACKUPS).to_list(1000)
    if stale:
        await db.save_backups.delete_many({"id": {"$in": [s["id"] for s in stale]}})


async def _ledger(slot: str) -> dict[str, dict]:
    docs = await db.oath_ledger.find({"slot": slot}, {"_id": 0}).to_list(5000)
    return {d["copy_id"]: d for d in docs}


async def _record_oaths(slot: str, save: GameSave, ledger: dict[str, dict]) -> None:
    """Insert-only: fields are written once and never cleared (not even by reset)."""
    for c in save.cards:
        known = ledger.get(c.id, {})
        upd = {f: getattr(c.development, f) for f in ("affiliation", "specialization") if getattr(c.development, f) and not known.get(f)}
        if upd:
            await db.oath_ledger.update_one({"slot": slot, "copy_id": c.id}, {"$set": upd}, upsert=True)


async def _guarded_store(slot: str, save: GameSave) -> None:
    ledger = await _ledger(slot)
    _reject(ledger_errors(save, ledger))
    await _store(slot, save)
    await _record_oaths(slot, save, ledger)


def _reject(errors: list[str]) -> None:
    if errors:
        raise HTTPException(status_code=422, detail=errors)


@router.get("/save", response_model=GameSave)
async def get_save(slot: str = SLOT):
    save = await _load(slot)
    if not save:
        raise HTTPException(status_code=404, detail="No saga yet for this profile.")
    return save


@router.put("/save", response_model=GameSave)
async def put_save(body: GameSave, slot: str = SLOT):
    _reject(integrity_errors(body))
    current = await _load(slot)
    if current is None:
        if body.revision != 0:
            raise HTTPException(status_code=409, detail="No existing save; new saves start at revision 0.")
    else:
        if body.revision != current.revision:
            raise HTTPException(status_code=409, detail="Save is out of date — reload before saving.")
        _reject(transition_errors(current, body))
        await _backup(slot, current, "autosave")
    stored = body.model_copy(update={"revision": body.revision + 1, "updated_at": _now()})
    await _guarded_store(slot, stored)
    return stored


@router.post("/save/import", response_model=GameSave)
async def import_save(body: GameSave, slot: str = SLOT):
    """Replace the profile with an exported save after validation. The current save is backed up first."""
    _reject(integrity_errors(body))
    _reject(ledger_errors(body, await _ledger(slot)))
    current = await _load(slot)
    if current:
        await _backup(slot, current, "before import")
    stored = body.model_copy(update={"revision": (current.revision if current else 0) + 1, "updated_at": _now()})
    await _guarded_store(slot, stored)
    return stored


@router.get("/save/backups", response_model=List[BackupInfo])
async def list_backups(slot: str = SLOT):
    docs = await db.save_backups.find({"slot": slot}, {"_id": 0}).sort("created_at", -1).to_list(MAX_BACKUPS)
    return [
        BackupInfo(id=d["id"], revision=d["save"]["revision"], created_at=d["created_at"], card_count=len(d["save"]["cards"]), reason=d["reason"])
        for d in docs
    ]


@router.post("/save/backups/{backup_id}/restore", response_model=GameSave)
async def restore_backup(backup_id: str, slot: str = SLOT):
    doc = await db.save_backups.find_one({"id": backup_id, "slot": slot}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Backup not found.")
    restored = GameSave(**doc["save"])
    _reject(integrity_errors(restored))
    _reject(ledger_errors(restored, await _ledger(slot)))
    current = await _load(slot)
    if current:
        await _backup(slot, current, "before restore")
    stored = restored.model_copy(update={"revision": (current.revision if current else 0) + 1, "updated_at": _now()})
    await _guarded_store(slot, stored)
    return stored


@router.delete("/save", status_code=204)
async def reset_save(slot: str = SLOT):
    current = await _load(slot)
    if current:
        await _backup(slot, current, "before reset")
        await db.saves.delete_one({"slot": slot})
    return Response(status_code=204)
