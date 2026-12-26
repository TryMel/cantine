from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modeles.utilisateur import RoleUtilisateur, Utilisateur


def obtenir_par_email(bdd: Session, email: str) -> Utilisateur | None:
    return bdd.scalar(select(Utilisateur).where(Utilisateur.email == email))


def creer(
    bdd: Session,
    nom_complet: str,
    email: str,
    mot_de_passe_hash: str,
    role: RoleUtilisateur,
    matricule_etudiant: str | None = None,
) -> Utilisateur:
    utilisateur = Utilisateur(
        nom_complet=nom_complet,
        email=email,
        mot_de_passe_hash=mot_de_passe_hash,
        role=role,
        matricule_etudiant=matricule_etudiant,
    )
    bdd.add(utilisateur)
    bdd.flush()
    return utilisateur
