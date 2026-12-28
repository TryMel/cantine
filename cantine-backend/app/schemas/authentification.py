from pydantic import AliasChoices, BaseModel, EmailStr, Field

from app.schemas.utilisateur import UtilisateurPublic


class ConnexionRequete(BaseModel):
    email: str | None = None
    code_cantine: str | None = Field(default=None, max_length=40)
    identifiant_unique: str | None = Field(default=None, max_length=80)
    matricule_etudiant: str | None = Field(default=None, max_length=80)
    mot_de_passe: str | None = None


class InscriptionRequete(BaseModel):
    nom_complet: str = Field(min_length=2, max_length=150)
    id_universite: int | None = Field(
        default=None,
        gt=0,
        validation_alias=AliasChoices("id_universite", "universite_id"),
    )
    id_campus: int | None = Field(
        default=None,
        gt=0,
        validation_alias=AliasChoices("id_campus", "campus_id"),
    )
    email: EmailStr | None = None
    telephone: str | None = Field(default=None, max_length=40)
    photo_url: str | None = Field(default=None, max_length=500)
    matricule_etudiant: str | None = Field(default=None, max_length=80)
    code_cantine: str | None = Field(default=None, max_length=40)
    code_parrainage_utilise: str | None = Field(default=None, max_length=20)
    mot_de_passe: str | None = Field(default=None, min_length=6, max_length=72)

    @property
    def universite_id(self) -> int:
        return self.id_universite

    @property
    def campus_id(self) -> int | None:
        return self.id_campus


class InscriptionCantineRequete(BaseModel):
    nom_cantine: str = Field(
        min_length=2,
        max_length=180,
        validation_alias=AliasChoices("nom_cantine", "nom_etablissement"),
    )
    id_universite: int | None = Field(
        default=None,
        gt=0,
        validation_alias=AliasChoices("id_universite", "universite_id"),
    )
    id_campus: int | None = Field(
        default=None,
        gt=0,
        validation_alias=AliasChoices("id_campus", "campus_id"),
    )
    localisation_universite: str | None = Field(default=None, max_length=300)
    code_cantine: str = Field(min_length=2, max_length=40)
    nom_complet: str = Field(min_length=2, max_length=150)
    telephone: str = Field(min_length=6, max_length=40)
    email: EmailStr | None = None
    mot_de_passe: str | None = Field(default=None, min_length=6, max_length=72)

    @property
    def nom_etablissement(self) -> str:
        return self.nom_cantine

    @property
    def universite_id(self) -> int:
        return self.id_universite

    @property
    def campus_id(self) -> int | None:
        return self.id_campus


class JetonsReponse(BaseModel):
    jeton_acces: str
    jeton_actualisation: str
    type_jeton: str = "bearer"
    utilisateur: UtilisateurPublic


class ActualisationRequete(BaseModel):
    jeton_actualisation: str
