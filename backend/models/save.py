"""Versioned save models. Mirrors frontend/src/game/types.ts (GameSave and children) exactly."""
from typing import List, Optional

from pydantic import BaseModel, Field


class CardDevelopment(BaseModel):
    xp: int = Field(ge=0)
    level: int = Field(ge=1, le=5)
    specialization: Optional[str] = None
    affiliation: Optional[str] = None
    saga_title: Optional[str] = None


class CardRecord(BaseModel):
    battles: int = Field(0, ge=0)
    wins: int = Field(0, ge=0)
    played: int = Field(0, ge=0)
    kills: int = Field(0, ge=0)
    giant_kills: int = Field(0, ge=0)
    hearth_damage: int = Field(0, ge=0)
    damage_dealt: int = Field(0, ge=0)
    survived: int = Field(0, ge=0)


class AccomplishmentRecord(BaseModel):
    id: str
    earned_at: str


class HistoryEvent(BaseModel):
    at: str
    kind: str
    text: str


class Cosmetic(BaseModel):
    frame: str = "iron"
    backdrop: str = "none"


class CardCopy(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    base_id: str = Field(min_length=1, max_length=64)
    serial: int = Field(ge=1)
    created_at: str
    development: CardDevelopment
    record: CardRecord
    accomplishments: List[AccomplishmentRecord] = []
    history: List[HistoryEvent] = []
    cosmetic: Cosmetic = Cosmetic()


class Deck(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=40)
    card_ids: List[str] = Field(default_factory=list, max_length=30)
    updated_at: str


class ProfileInfo(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    created_at: str
    battles: int = Field(0, ge=0)
    wins: int = Field(0, ge=0)
    losses: int = Field(0, ge=0)
    draws: int = Field(0, ge=0)


class MimirMemory(BaseModel):
    observed_battles: int = Field(0, ge=0)
    player_hearth_attacks: int = Field(0, ge=0)
    player_unit_attacks: int = Field(0, ge=0)


class GameSave(BaseModel):
    save_version: int
    revision: int = Field(0, ge=0)
    profile: ProfileInfo
    cards: List[CardCopy] = Field(max_length=2000)
    decks: List[Deck] = Field(default_factory=list, max_length=50)
    mimir: MimirMemory = MimirMemory()
    updated_at: str


class BackupInfo(BaseModel):
    id: str
    revision: int
    created_at: str
    card_count: int
    reason: str
