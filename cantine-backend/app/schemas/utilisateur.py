from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.modeles.utilisateur import RoleUtilisateur


class UtilisateurPublic(BaseModel):
    id: int
    nom_complet: str
    email: EmailStr
    matricule_etudiant: str | None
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
