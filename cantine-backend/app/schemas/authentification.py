from pydantic import BaseModel, EmailStr, Field

from app.schemas.utilisateur import UtilisateurPublic


class ConnexionRequete(BaseModel):
    email: EmailStr
    mot_de_passe: str


class InscriptionRequete(BaseModel):
    nom_complet: str = Field(min_length=2, max_length=150)
    email: EmailStr
    matricule_etudiant: str | None = Field(default=None, max_length=80)
    mot_de_passe: str = Field(min_length=10, max_length=72)


class JetonsReponse(BaseModel):
    jeton_acces: str
    jeton_actualisation: str
    type_jeton: str = "bearer"
    utilisateur: UtilisateurPublic


class ActualisationRequete(BaseModel):
    jeton_actualisation: str
