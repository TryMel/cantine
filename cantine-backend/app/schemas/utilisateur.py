from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.modeles.utilisateur import RoleUtilisateur


class UtilisateurPublic(BaseModel):
    id: int
    nom_complet: str
    email: EmailStr
    telephone: str | None = None
    photo_url: str | None = None
    matricule_etudiant: str | None = None
    code_cantine: str | None = None
    etablissement_id: int | None = None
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


class ModificationActivation(BaseModel):
    est_actif: bool
