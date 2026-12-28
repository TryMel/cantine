from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.modeles.utilisateur import RoleUtilisateur


class UtilisateurPublic(BaseModel):
    id: int
    identifiant_unique: str
    nom_complet: str
    email: str
    telephone: str | None = None
    photo_url: str | None = None
    matricule_etudiant: str | None = None
    code_cantine: str | None = None
    etablissement_id: int | None = None
    universite_id: int | None = None
    id_universite: int | None = None
    id_campus: int | None = None
    code_parrainage: str | None = None
    bonus_parrainage: Decimal = Decimal("0.00")
    role: RoleUtilisateur
    est_actif: bool
    cree_le: datetime

    model_config = ConfigDict(from_attributes=True)


class UtilisateurCreation(BaseModel):
    nom_complet: str
    email: EmailStr
    mot_de_passe: str
    matricule_etudiant: str | None = None


class UtilisateurAdministration(BaseModel):
    nom_complet: str
    email: EmailStr
    mot_de_passe: str = Field(min_length=10, max_length=72)
    id_universite: int = Field(gt=0)
    id_campus: int | None = Field(default=None, gt=0)


class ModificationActivation(BaseModel):
    est_actif: bool


class ModificationProfil(BaseModel):
    nom_complet: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    telephone: str | None = Field(default=None, max_length=40)
    photo_url: str | None = Field(default=None, max_length=500)


class ProfilEtudiantLecture(BaseModel):
    photo_profil_url: str | None
    filiere: str | None
    niveau: str | None
    preferences_alimentaires: str | None
    allergies: str | None
    groupe_sanguin: str | None
    alias_recuperation: str | None
    theme_prefere: str
    notifications_actives: bool

    model_config = ConfigDict(from_attributes=True)


class ProfilCantineLecture(BaseModel):
    nom_cantine: str
    logo_url: str | None
    description_cantine: str | None
    emplacement: str | None
    horaires_service: str | None
    telephone_reversement: str | None
    notifications_commandes: bool

    model_config = ConfigDict(from_attributes=True)


class CompteLecture(BaseModel):
    id: int
    identifiant_unique: str
    nom_complet: str
    email: str
    telephone: str | None
    photo_url: str | None
    role: RoleUtilisateur
    matricule_etudiant: str | None
    code_cantine: str | None
    id_universite: int | None
    sigle_universite: str | None
    id_campus: int | None
    nom_campus: str | None
    profil_etudiant: ProfilEtudiantLecture | None
    profil_cantine: ProfilCantineLecture | None


class ProfilEtudiantModification(BaseModel):
    filiere: str | None = Field(default=None, max_length=100)
    niveau: str | None = Field(default=None, max_length=50)
    preferences_alimentaires: str | None = None
    allergies: str | None = None
    groupe_sanguin: str | None = Field(
        default=None, pattern=r"^(A[+-]|B[+-]|AB[+-]|O[+-])$"
    )
    alias_recuperation: str | None = Field(
        default=None, min_length=3, max_length=30, pattern=r"^[A-Za-z0-9._-]+$"
    )
    theme_prefere: str | None = Field(default=None, pattern=r"^(CLAIR|SOMBRE|SYSTEME)$")
    notifications_actives: bool | None = None

    model_config = ConfigDict(extra="forbid")


class ProfilCantineModification(BaseModel):
    nom_cantine: str | None = Field(default=None, min_length=2, max_length=100)
    description_cantine: str | None = None
    emplacement: str | None = Field(default=None, max_length=150)
    horaires_service: str | None = Field(default=None, max_length=100)
    telephone_reversement: str | None = Field(default=None, max_length=25)
    notifications_commandes: bool | None = None

    model_config = ConfigDict(extra="forbid")


class CompteModification(BaseModel):
    nom_complet: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    telephone: str | None = Field(default=None, max_length=25)
    profil_etudiant: ProfilEtudiantModification | None = None
    profil_cantine: ProfilCantineModification | None = None

    model_config = ConfigDict(extra="forbid")


class ChangementMotDePasse(BaseModel):
    ancien_mot_de_passe: str
    nouveau_mot_de_passe: str = Field(min_length=8, max_length=72)
