from datetime import timedelta

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.depots import depot_utilisateur
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur
from app.noyau.securite import (
    creer_jetons,
    creer_token_jwt,
    decoder_token_jwt,
    hacher_mot_de_passe,
    verifier_mot_de_passe,
)
from app.noyau.configuration import configuration
from app.schemas.authentification import InscriptionRequete


def inscrire_etudiant(bdd: Session, donnees: InscriptionRequete) -> Utilisateur:
    if depot_utilisateur.obtenir_par_email(bdd, donnees.email.lower()):
        raise HTTPException(status.HTTP_409_CONFLICT, "Cette adresse courriel est déjà utilisée.")
    if donnees.matricule_etudiant:
        from sqlalchemy import select

        existe = bdd.scalar(
            select(Utilisateur.id).where(Utilisateur.matricule_etudiant == donnees.matricule_etudiant)
        )
        if existe is not None:
            raise HTTPException(status.HTTP_409_CONFLICT, "Ce matricule est déjà utilisé.")
    utilisateur = depot_utilisateur.creer(
        bdd,
        donnees.nom_complet.strip(),
        donnees.email.lower(),
        hacher_mot_de_passe(donnees.mot_de_passe),
        RoleUtilisateur.ETUDIANT,
        donnees.matricule_etudiant,
    )
    bdd.commit()
    bdd.refresh(utilisateur)
    return utilisateur


def authentifier(bdd: Session, email: str, mot_de_passe: str) -> tuple[Utilisateur, dict[str, str]]:
    utilisateur = depot_utilisateur.obtenir_par_email(bdd, email.lower())
    if (
        utilisateur is None
        or not utilisateur.est_actif
        or not verifier_mot_de_passe(mot_de_passe, utilisateur.mot_de_passe_hash)
    ):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Adresse courriel ou mot de passe incorrect.")
    return utilisateur, creer_jetons(utilisateur.id)


def actualiser_jeton(bdd: Session, jeton: str) -> dict[str, str]:
    try:
        donnees = decoder_token_jwt(jeton)
        if donnees.get("type") != "actualisation":
            raise ValueError("Type de jeton incorrect.")
        utilisateur_id = int(donnees["sub"])
    except (ValueError, KeyError, TypeError):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Jeton d'actualisation invalide.")
    utilisateur = bdd.get(Utilisateur, utilisateur_id)
    if utilisateur is None or not utilisateur.est_actif:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Compte inactif ou introuvable.")
    jeton_acces = creer_token_jwt(
        str(utilisateur.id),
        "acces",
        timedelta(minutes=configuration.duree_token_acces_minutes),
    )
    return {"jeton_acces": jeton_acces, "type_jeton": "bearer"}
