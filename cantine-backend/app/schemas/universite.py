from datetime import time
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.modeles.universite import StatutUniversite, TypeEtablissement


class CampusCreation(BaseModel):
    nom_campus: str = Field(min_length=2, max_length=120)
    adresse: str | None = Field(default=None, max_length=255)
    est_actif: bool = True


class CampusPublic(BaseModel):
    id_campus: int
    nom_campus: str
    adresse: str | None
    est_actif: bool

    model_config = ConfigDict(from_attributes=True)


class UniversiteCreation(BaseModel):
    code_universite: str = Field(min_length=2, max_length=30)
    nom_complet: str = Field(min_length=2, max_length=180)
    sigle: str = Field(min_length=1, max_length=30)
    type_etablissement: TypeEtablissement = TypeEtablissement.PRIVEE
    logo_url: str | None = Field(default=None, max_length=255)
    pays: str = Field(default="Côte d'Ivoire", max_length=80)
    ville: str = Field(min_length=2, max_length=100)
    commune_quartier: str | None = Field(default=None, max_length=120)
    adresse_exacte: str | None = Field(default=None, max_length=255)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90, max_digits=10, decimal_places=8)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180, max_digits=11, decimal_places=8)
    email_contact: EmailStr | None = None
    telephone_contact: str | None = Field(default=None, max_length=30)
    site_web: str | None = Field(default=None, max_length=255)
    nom_responsable: str | None = Field(default=None, max_length=120)
    domaine_email_etudiant: str | None = Field(default=None, max_length=100)
    heure_limite_reservation_j1: time = time(20, 0)
    commission_plateforme: Decimal = Field(default=Decimal("0.00"), ge=0, le=100, decimal_places=2)
    effectif_etudiants_estime: int | None = Field(default=None, ge=0)
    statut: StatutUniversite = StatutUniversite.EN_ATTENTE
    campus: list[CampusCreation] = Field(default_factory=list)


class UniversiteModification(BaseModel):
    code_universite: str | None = Field(default=None, min_length=2, max_length=30)
    nom_complet: str | None = Field(default=None, min_length=2, max_length=180)
    sigle: str | None = Field(default=None, min_length=1, max_length=30)
    type_etablissement: TypeEtablissement | None = None
    logo_url: str | None = Field(default=None, max_length=255)
    pays: str | None = Field(default=None, max_length=80)
    ville: str | None = Field(default=None, min_length=2, max_length=100)
    commune_quartier: str | None = Field(default=None, max_length=120)
    adresse_exacte: str | None = Field(default=None, max_length=255)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90, max_digits=10, decimal_places=8)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180, max_digits=11, decimal_places=8)
    email_contact: EmailStr | None = None
    telephone_contact: str | None = Field(default=None, max_length=30)
    site_web: str | None = Field(default=None, max_length=255)
    nom_responsable: str | None = Field(default=None, max_length=120)
    domaine_email_etudiant: str | None = Field(default=None, max_length=100)
    heure_limite_reservation_j1: time | None = None
    commission_plateforme: Decimal | None = Field(default=None, ge=0, le=100, decimal_places=2)
    effectif_etudiants_estime: int | None = Field(default=None, ge=0)


class UniversiteStatutModification(BaseModel):
    statut: StatutUniversite


class UniversitePublique(BaseModel):
    id_universite: int
    code_universite: str
    sigle: str
    nom_complet: str
    ville: str
    logo_url: str | None
    heure_limite_reservation_j1: time
    campus: list[CampusPublic]


class UniversiteAdministration(BaseModel):
    id_universite: int
    code_universite: str
    nom_complet: str
    sigle: str
    type_etablissement: TypeEtablissement
    logo_url: str | None
    pays: str
    ville: str
    commune_quartier: str | None
    adresse_exacte: str | None
    latitude: Decimal | None
    longitude: Decimal | None
    email_contact: str | None
    telephone_contact: str | None
    site_web: str | None
    nom_responsable: str | None
    domaine_email_etudiant: str | None
    heure_limite_reservation_j1: time
    commission_plateforme: Decimal
    effectif_etudiants_estime: int | None
    statut: StatutUniversite
    campus: list[CampusPublic]

    model_config = ConfigDict(from_attributes=True)
