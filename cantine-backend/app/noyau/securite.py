from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.noyau.configuration import configuration

_contexte_mots_de_passe = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hacher_mot_de_passe(mot_de_passe: str) -> str:
    return _contexte_mots_de_passe.hash(mot_de_passe)


def verifier_mot_de_passe(mot_de_passe: str, empreinte: str) -> bool:
    return _contexte_mots_de_passe.verify(mot_de_passe, empreinte)


def creer_token_jwt(
    sujet: str, type_token: str, duree: timedelta
) -> str:
    maintenant = datetime.now(timezone.utc)
    donnees: dict[str, Any] = {
        "sub": sujet,
        "type": type_token,
        "iat": maintenant,
        "exp": maintenant + duree,
    }
    return jwt.encode(
        donnees,
        configuration.secret_jwt.get_secret_value(),
        algorithm=configuration.algorithme_jwt,
    )


def decoder_token_jwt(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(
            token,
            configuration.secret_jwt.get_secret_value(),
            algorithms=[configuration.algorithme_jwt],
        )
    except JWTError as erreur:
        raise ValueError("Jeton invalide ou expiré.") from erreur


def creer_jetons(utilisateur_id: int) -> dict[str, str]:
    return {
        "jeton_acces": creer_token_jwt(
            str(utilisateur_id),
            "acces",
            timedelta(minutes=configuration.duree_token_acces_minutes),
        ),
        "jeton_actualisation": creer_token_jwt(
            str(utilisateur_id),
            "actualisation",
            timedelta(days=configuration.duree_token_actualisation_jours),
        ),
        "type_jeton": "bearer",
    }
