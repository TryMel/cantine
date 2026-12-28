from sqlalchemy import select
from sqlalchemy.orm import Session
from datetime import datetime
import secrets

from app.modeles.utilisateur import RoleUtilisateur, Utilisateur


def obtenir_par_email(bdd: Session, email: str) -> Utilisateur | None:
    return bdd.scalar(select(Utilisateur).where(Utilisateur.email == email))


def obtenir_par_code_cantine(bdd: Session, code_cantine: str) -> Utilisateur | None:
    return bdd.scalar(
        select(Utilisateur).where(
            Utilisateur.code_cantine == code_cantine,
            Utilisateur.role == RoleUtilisateur.DAME_CANTINE,
        )
    )


def obtenir_par_matricule(bdd: Session, matricule: str, etablissement_id: int | None = None) -> Utilisateur | None:
    requete = select(Utilisateur).where(
        Utilisateur.matricule_etudiant == matricule,
        Utilisateur.role == RoleUtilisateur.ETUDIANT,
    )
    if etablissement_id is not None:
        requete = requete.where(Utilisateur.etablissement_id == etablissement_id)
    return bdd.scalar(requete)


def obtenir_par_code_parrainage(bdd: Session, code: str) -> Utilisateur | None:
    return bdd.scalar(select(Utilisateur).where(Utilisateur.code_parrainage == code))


def creer(
    bdd: Session,
    nom_complet: str,
    email: str,
    mot_de_passe_hash: str,
    role: RoleUtilisateur,
    matricule_etudiant: str | None = None,
    telephone: str | None = None,
    photo_url: str | None = None,
    code_cantine: str | None = None,
    etablissement_id: int | None = None,
    universite_id: int | None = None,
    campus_id: int | None = None,
    code_parrainage: str | None = None,
    parraine_par_id: int | None = None,
) -> Utilisateur:
    if role == RoleUtilisateur.ETUDIANT:
        prefixe = "ETU"
    elif role == RoleUtilisateur.DAME_CANTINE:
        prefixe = "CANT"
    else:
        prefixe = "ADM"
    identifiant_unique = f"{prefixe}-{datetime.now().year}-{secrets.token_hex(4).upper()}"
    utilisateur = Utilisateur(
        identifiant_unique=identifiant_unique,
        nom_complet=nom_complet,
        email=email,
        mot_de_passe_hash=mot_de_passe_hash,
        role=role,
        matricule_etudiant=matricule_etudiant,
        telephone=telephone,
        photo_url=photo_url,
        code_cantine=code_cantine,
        etablissement_id=etablissement_id,
        universite_id=universite_id,
        campus_id=campus_id,
        code_parrainage=code_parrainage,
        parraine_par_id=parraine_par_id,
    )
    bdd.add(utilisateur)
    bdd.flush()
    return utilisateur
