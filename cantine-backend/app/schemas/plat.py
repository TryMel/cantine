from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class PlatCreation(BaseModel):
    categorie_id: int
    nom: str = Field(min_length=2, max_length=150)
    description: str | None = None
    prix: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    date_service: date
    quantite_totale: int = Field(gt=0, le=10000)
    max_par_personne: int = Field(default=1, gt=0, le=100)
    url_image: str | None = Field(default=None, max_length=500)


class PlatModification(BaseModel):
    nom: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = None
    prix: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    quantite_restante: int | None = Field(default=None, ge=0, le=10000)
    est_disponible: bool | None = None
    url_image: str | None = Field(default=None, max_length=500)


class PlatPublic(BaseModel):
    id: int
    cree_par: int
    categorie_id: int
    nom: str
    description: str | None
    url_image: str | None
    prix: Decimal
    date_service: date
    quantite_totale: int
    quantite_restante: int
    max_par_personne: int
    est_disponible: bool
    cree_le: datetime

    model_config = ConfigDict(from_attributes=True)


class CategorieCreation(BaseModel):
    nom: str = Field(min_length=2, max_length=100)


class CategoriePublic(BaseModel):
    id: int
    nom: str

    model_config = ConfigDict(from_attributes=True)


class PlatPublicLecture(BaseModel):
    id: int
    categorie_id: int
    nom: str
    description: str | None
    url_image: str | None
    prix: Decimal
    date_service: date
    quantite_restante: int
    est_disponible: bool
