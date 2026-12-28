from collections.abc import Generator

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.bdd.session import SessionLocale
from app.modeles.utilisateur import Utilisateur
from app.noyau.securite import decoder_token_jwt
from app.schemas.utilisateur import UtilisateurPublic

oauth2 = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/connexion")


def obtenir_bdd() -> Generator[Session, None, None]:
    bdd = SessionLocale()
    try:
        yield bdd
    finally:
        bdd.close()


def obtenir_utilisateur_courant(
    jeton: str = Depends(oauth2), bdd: Session = Depends(obtenir_bdd)
) -> UtilisateurPublic:
    erreur_auth = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentification requise.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        donnees = decoder_token_jwt(jeton)
        if donnees.get("type") != "acces":
            raise ValueError("Type de jeton incorrect.")
        utilisateur_id = int(donnees["sub"])
        version_session = donnees.get("version_session")
        if type(version_session) is not int:
            raise ValueError("Version de session manquante.")
    except (ValueError, KeyError, TypeError):
        raise erreur_auth

    utilisateur = bdd.scalar(select(Utilisateur).where(Utilisateur.id == utilisateur_id))
    if utilisateur is None or not utilisateur.est_actif:
        raise erreur_auth
    if utilisateur.version_session != version_session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Cette session a été remplacée par une connexion sur un autre appareil.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return UtilisateurPublic.model_validate(utilisateur)
