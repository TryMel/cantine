from pydantic import BaseModel, EmailStr, Field

from app.schemas.utilisateur import UtilisateurPublic


class ConnexionRequete(BaseModel):
    email: str | None = None
    code_cantine: str | None = Field(default=None, max_length=40)
    matricule_etudiant: str | None = Field(default=None, max_length=80)
    mot_de_passe: str


class InscriptionRequete(BaseModel):
    nom_complet: str = Field(min_length=2, max_length=150)
    email: EmailStr | None = None
    telephone: str | None = Field(default=None, max_length=40)
    photo_url: str | None = Field(default=None, max_length=500)
    matricule_etudiant: str | None = Field(default=None, max_length=80)
    code_cantine: str | None = Field(default=None, max_length=40)
    code_parrainage_utilise: str | None = Field(default=None, max_length=20)
    mot_de_passe: str = Field(min_length=6, max_length=72)


class InscriptionCantineRequete(BaseModel):
    nom_etablissement: str = Field(min_length=2, max_length=180)
    code_cantine: str = Field(min_length=2, max_length=40)
    nom_complet: str = Field(min_length=2, max_length=150)
    telephone: str = Field(min_length=6, max_length=40)
    email: EmailStr | None = None
    mot_de_passe: str = Field(min_length=6, max_length=72)


class JetonsReponse(BaseModel):
    jeton_acces: str
    jeton_actualisation: str
    type_jeton: str = "bearer"
    utilisateur: UtilisateurPublic


class ActualisationRequete(BaseModel):
    jeton_actualisation: str
