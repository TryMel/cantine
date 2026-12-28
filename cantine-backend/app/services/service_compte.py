from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modeles.etablissement import Etablissement
from app.modeles.universite import CampusUniversitaire, Universite
from app.modeles.utilisateur import (
    ProfilCantine,
    ProfilEtudiant,
    RoleUtilisateur,
    ThemeEtudiant,
    Utilisateur,
)
from app.noyau.securite import hacher_mot_de_passe, verifier_mot_de_passe
from app.schemas.utilisateur import (
    ChangementMotDePasse,
    CompteLecture,
    CompteModification,
)
from app.services.service_auth import _verifier_telephone_unique


def _compte_lecture(bdd: Session, utilisateur: Utilisateur) -> CompteLecture:
    universite = (
        bdd.get(Universite, utilisateur.universite_id)
        if utilisateur.universite_id is not None
        else None
    )
    campus = (
        bdd.get(CampusUniversitaire, utilisateur.campus_id)
        if utilisateur.campus_id is not None
        else None
    )
    profil_etudiant = utilisateur.profil_etudiant
    profil_cantine = utilisateur.profil_cantine
    return CompteLecture(
        id=utilisateur.id,
        identifiant_unique=utilisateur.identifiant_unique,
        nom_complet=utilisateur.nom_complet,
        email=utilisateur.email,
        telephone=utilisateur.telephone,
        photo_url=utilisateur.photo_url,
        role=utilisateur.role,
        matricule_etudiant=utilisateur.matricule_etudiant,
        code_cantine=utilisateur.code_cantine,
        id_universite=utilisateur.universite_id,
        sigle_universite=universite.sigle if universite else None,
        id_campus=utilisateur.campus_id,
        nom_campus=campus.nom_campus if campus else None,
        profil_etudiant=profil_etudiant,
        profil_cantine=profil_cantine,
    )


def obtenir_mon_compte(bdd: Session, utilisateur_id: int) -> CompteLecture:
    utilisateur = bdd.get(Utilisateur, utilisateur_id)
    if utilisateur is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Compte introuvable.")
    return _compte_lecture(bdd, utilisateur)


def modifier_mon_compte(
    bdd: Session, utilisateur_id: int, donnees: CompteModification
) -> CompteLecture:
    utilisateur = bdd.get(Utilisateur, utilisateur_id)
    if utilisateur is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Compte introuvable.")
    valeurs = donnees.model_dump(exclude_unset=True)
    if not valeurs:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Aucune information à modifier.")
    if "profil_etudiant" in valeurs and utilisateur.role != RoleUtilisateur.ETUDIANT:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Ce profil est réservé aux étudiants.")
    if "profil_cantine" in valeurs and utilisateur.role != RoleUtilisateur.DAME_CANTINE:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Ce profil est réservé aux cantines.")

    if "nom_complet" in valeurs:
        utilisateur.nom_complet = valeurs["nom_complet"].strip()
    if "email" in valeurs:
        email = str(valeurs["email"]).strip().lower()
        existe = bdd.scalar(
            select(Utilisateur.id).where(
                func.lower(Utilisateur.email) == email,
                Utilisateur.id != utilisateur.id,
            )
        )
        if existe is not None:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "Cette adresse email est déjà associée à un compte.",
            )
        utilisateur.email = email
    if "telephone" in valeurs:
        try:
            utilisateur.telephone = _verifier_telephone_unique(
                bdd, valeurs["telephone"], utilisateur.id
            )
        except HTTPException as erreur:
            if erreur.status_code == status.HTTP_409_CONFLICT:
                raise HTTPException(
                    status.HTTP_409_CONFLICT, "Ce numéro de téléphone est déjà utilisé."
                ) from erreur
            raise

    if "profil_etudiant" in valeurs:
        profil = utilisateur.profil_etudiant
        if profil is None:
            profil = ProfilEtudiant(utilisateur_id=utilisateur.id)
            bdd.add(profil)
        champs = valeurs["profil_etudiant"] or {}
        if champs.get("alias_recuperation") is not None:
            alias = champs["alias_recuperation"].strip().upper()
            doublon_alias = bdd.scalar(
                select(ProfilEtudiant.id_profil_etudiant).where(
                    ProfilEtudiant.alias_recuperation == alias,
                    ProfilEtudiant.utilisateur_id != utilisateur.id,
                )
            )
            if doublon_alias is not None:
                raise HTTPException(
                    status.HTTP_409_CONFLICT,
                    "Cet alias de récupération est déjà utilisé.",
                )
            champs["alias_recuperation"] = alias
        if "theme_prefere" in champs and champs["theme_prefere"] is not None:
            champs["theme_prefere"] = ThemeEtudiant(champs["theme_prefere"])
        for nom, valeur in champs.items():
            setattr(profil, nom, valeur)

    if "profil_cantine" in valeurs:
        profil = utilisateur.profil_cantine
        if profil is None:
            raise HTTPException(status.HTTP_409_CONFLICT, "Profil de cantine introuvable.")
        champs = valeurs["profil_cantine"] or {}
        if "nom_cantine" in champs and champs["nom_cantine"] is not None:
            nom = champs["nom_cantine"].strip()
            doublon = bdd.scalar(
                select(ProfilCantine.id_profil_cantine).where(
                    func.lower(ProfilCantine.nom_cantine) == nom.lower(),
                    ProfilCantine.id_profil_cantine != profil.id_profil_cantine,
                )
            )
            if doublon is not None:
                raise HTTPException(status.HTTP_409_CONFLICT, "Ce nom de cantine est déjà pris.")
            champs["nom_cantine"] = nom
            etablissement = bdd.get(Etablissement, utilisateur.etablissement_id)
            if etablissement is not None:
                etablissement.nom = nom
        if "telephone_reversement" in champs and champs["telephone_reversement"]:
            champs["telephone_reversement"] = _verifier_telephone_unique(
                bdd, champs["telephone_reversement"], utilisateur.id
            )
        for nom, valeur in champs.items():
            setattr(profil, nom, valeur)

    bdd.commit()
    bdd.refresh(utilisateur)
    return _compte_lecture(bdd, utilisateur)


def changer_mot_de_passe(
    bdd: Session, utilisateur_id: int, donnees: ChangementMotDePasse
) -> None:
    utilisateur = bdd.get(Utilisateur, utilisateur_id)
    if utilisateur is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Compte introuvable.")
    if utilisateur.role == RoleUtilisateur.ETUDIANT:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Les étudiants se connectent uniquement avec leur matricule.",
        )
    if utilisateur.role == RoleUtilisateur.DAME_CANTINE:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Les cantines se connectent uniquement avec leur matricule cantine.",
        )
    if not verifier_mot_de_passe(donnees.ancien_mot_de_passe, utilisateur.mot_de_passe_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "L'ancien mot de passe est incorrect.")
    utilisateur.mot_de_passe_hash = hacher_mot_de_passe(donnees.nouveau_mot_de_passe)
    bdd.commit()


def enregistrer_photo_compte(
    bdd: Session, utilisateur_id: int, url_photo: str
) -> CompteLecture:
    utilisateur = bdd.get(Utilisateur, utilisateur_id)
    if utilisateur is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Compte introuvable.")
    utilisateur.photo_url = url_photo
    if utilisateur.role == RoleUtilisateur.ETUDIANT:
        profil = utilisateur.profil_etudiant
        if profil is None:
            profil = ProfilEtudiant(utilisateur_id=utilisateur.id)
            bdd.add(profil)
        profil.photo_profil_url = url_photo
    elif utilisateur.role == RoleUtilisateur.DAME_CANTINE:
        profil = utilisateur.profil_cantine
        if profil is None:
            raise HTTPException(status.HTTP_409_CONFLICT, "Profil de cantine introuvable.")
        profil.logo_url = url_photo
    bdd.commit()
    bdd.refresh(utilisateur)
    return _compte_lecture(bdd, utilisateur)
