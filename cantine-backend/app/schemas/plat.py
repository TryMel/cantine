from datetime import date, datetime, time
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, computed_field


class PlatCreation(BaseModel):
    categorie_id: int
    id_universite: int | None = Field(default=None, gt=0)
    nom: str = Field(min_length=2, max_length=150)
    description: str | None = None
    prix: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    reduction_pourcent: int = Field(default=0, ge=0, le=80)
    date_service: date
    quantite_totale: int = Field(gt=0, le=10000)
    max_par_personne: int = Field(default=1, gt=0, le=100)
    url_image: str | None = Field(default=None, max_length=500)


class PlatModification(BaseModel):
    categorie_id: int | None = None
    nom: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = None
    prix: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    reduction_pourcent: int | None = Field(default=None, ge=0, le=80)
    date_service: date | None = None
    quantite_totale: int | None = Field(default=None, gt=0, le=10000)
    quantite_restante: int | None = Field(default=None, ge=0, le=10000)
    max_par_personne: int | None = Field(default=None, gt=0, le=100)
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
    reduction_pourcent: int = 0
    date_service: date
    quantite_totale: int
    quantite_restante: int
    quantite_reservee: int = 0
    max_par_personne: int
    est_disponible: bool
    cree_le: datetime

    @computed_field
    @property
    def quantite_disponible(self) -> int:
        return max(0, self.quantite_restante - self.quantite_reservee)

    @computed_field
    @property
    def prix_final(self) -> Decimal:
        if not self.reduction_pourcent or self.reduction_pourcent <= 0:
            return self.prix
        facteur = Decimal(100 - min(80, self.reduction_pourcent)) / Decimal(100)
        return (self.prix * facteur).quantize(Decimal("1"))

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
    nom_categorie: str | None = None
    nom_cantine: str | None = None
    id_universite: int | None = None
    code_universite: str | None = None
    sigle_universite: str | None = None
    universite_id: int | None = None
    nom_universite: str | None = None
    localisation_universite: str | None = None
    heure_debut_service: time | None = None
    heure_fin_service: time | None = None
    nom: str
    description: str | None
    url_image: str | None
    prix: Decimal
    reduction_pourcent: int = 0
    prix_final: Decimal | None = None
    date_service: date
    quantite_restante: int
    est_disponible: bool
