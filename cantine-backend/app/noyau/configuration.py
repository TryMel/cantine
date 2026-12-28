from functools import lru_cache

from pydantic import EmailStr, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL
from sqlalchemy.engine import make_url


class Configuration(BaseSettings):
    environnement: str = "developpement"
    secret_jwt: SecretStr = SecretStr("cle-invalide-a-remplacer")
    algorithme_jwt: str = "HS256"
    duree_token_acces_minutes: int = 30
    duree_token_actualisation_jours: int = 7
    mysql_hote: str = "127.0.0.1"
    mysql_port: int = 3306
    mysql_utilisateur: str = "root"
    mysql_mot_de_passe: SecretStr = SecretStr("")
    mysql_base: str = "cantine"
    url_bdd_personnalisee: str | None = None
    url_frontend: str = "http://localhost:3000"
    origines_cors_extra: str = ""
    mode_paiement: str = "SIMULATION"
    djamo_env: str = "staging"
    djamo_base_url: str = "https://apibusiness-staging-civ.djamo.io"
    djamo_api_key: SecretStr = SecretStr("")
    djamo_company_id: str = ""
    djamo_webhook_secret: SecretStr = SecretStr("")
    frontend_public_url: str = "http://localhost:3000"
    backend_public_url: str = "http://localhost:8000"
    taille_max_image_mo: int = 5
    delai_expiration_reservation_minutes: int = 60
    admin_nom: str = "Administrateur"
    admin_email: EmailStr = "admin@exemple.com"
    admin_mot_de_passe: SecretStr = SecretStr("ChangerCeMotDePasse123!")
    dame_nom: str = "Dame de cantine"
    dame_email: EmailStr = "cantine@exemple.com"
    dame_mot_de_passe: SecretStr = SecretStr("ChangerCeMotDePasse123!")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @model_validator(mode="after")
    def verifier_configuration_production(self) -> "Configuration":
        if self.djamo_env not in ("staging", "production"):
            raise ValueError("DJAMO_ENV doit être staging ou production.")
        if self.environnement.lower() == "production":
            secret = self.secret_jwt.get_secret_value()
            if len(secret) < 32 or secret == "cle-invalide-a-remplacer":
                raise ValueError("SECRET_JWT doit contenir au moins 32 caractères uniques en production.")
            if not self.mysql_mot_de_passe.get_secret_value():
                raise ValueError("MYSQL_MOT_DE_PASSE doit être défini en production.")
            if (
                self.admin_mot_de_passe.get_secret_value() == "ChangerCeMotDePasse123!"
                or self.dame_mot_de_passe.get_secret_value() == "ChangerCeMotDePasse123!"
            ):
                raise ValueError("Les mots de passe initiaux doivent être remplacés en production.")
        return self

    @property
    def origines_cors(self) -> list[str]:
        candidates = [self.url_frontend, self.frontend_public_url, "http://localhost:8081", "http://localhost:19006", "http://192.168.1.65:8081", "http://192.168.1.65:3000"]
        if self.origines_cors_extra:
            candidates.extend(self.origines_cors_extra.split(","))
        nettoyees: list[str] = []
        for origine in candidates:
            propre = origine.strip().rstrip("/")
            if propre and propre not in nettoyees:
                nettoyees.append(propre)
        return nettoyees

    @property
    def mode_simulation_autorise(self) -> bool:
        return (
            self.environnement.lower() != "production"
            or self.mode_paiement.upper() == "SIMULATION"
        )

    @property
    def djamo_configure(self) -> bool:
        return bool(self.djamo_api_key.get_secret_value() and self.djamo_company_id)

    @property
    def url_bdd(self) -> URL:
        if self.url_bdd_personnalisee:
            return make_url(self.url_bdd_personnalisee)
        return URL.create(
            "mysql+pymysql",
            username=self.mysql_utilisateur,
            password=self.mysql_mot_de_passe.get_secret_value(),
            host=self.mysql_hote,
            port=self.mysql_port,
            database=self.mysql_base,
            query={"charset": "utf8mb4"},
        )


@lru_cache
def obtenir_configuration() -> Configuration:
    return Configuration()


configuration = obtenir_configuration()

