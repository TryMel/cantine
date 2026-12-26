from sqlalchemy import select
from sqlalchemy.orm import Session

from app.depots import depot_utilisateur
from app.modeles.journal_audit import JournalAudit
from app.modeles.parametre import ParametreSysteme
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur
from app.noyau.exceptions import ErreurMetier
from app.noyau.securite import hacher_mot_de_passe
from app.schemas.utilisateur import UtilisateurAdministration


def creer_compte_cantine(bdd: Session, donnees: UtilisateurAdministration) -> Utilisateur:
    if depot_utilisateur.obtenir_par_email(bdd, donnees.email.lower()):
        raise ErreurMetier("Cette adresse courriel est déjà utilisée.", 409)
    utilisateur = depot_utilisateur.creer(
        bdd,
        donnees.nom_complet.strip(),
        donnees.email.lower(),
        hacher_mot_de_passe(donnees.mot_de_passe),
        RoleUtilisateur.DAME_CANTINE,
    )
    from app.modeles.portefeuille import PortefeuilleCantine

    bdd.add(PortefeuilleCantine(personnel_id=utilisateur.id))
    bdd.commit()
    bdd.refresh(utilisateur)
    return utilisateur


def lister_utilisateurs(bdd: Session, role: RoleUtilisateur | None) -> list[Utilisateur]:
    requete = select(Utilisateur).order_by(Utilisateur.cree_le.desc()).limit(200)
    if role is not None:
        requete = requete.where(Utilisateur.role == role)
    return list(bdd.scalars(requete))


def modifier_activation(bdd: Session, utilisateur_id: int, actif: bool) -> Utilisateur:
    utilisateur = bdd.get(Utilisateur, utilisateur_id)
    if utilisateur is None:
        raise ErreurMetier("Utilisateur introuvable.", 404)
    utilisateur.est_actif = actif
    bdd.add(JournalAudit(utilisateur_id=utilisateur.id, action="MODIFICATION_ACTIVATION", details=str(actif)))
    bdd.commit()
    bdd.refresh(utilisateur)
    return utilisateur


def obtenir_parametre(bdd: Session, cle: str, defaut: str) -> str:
    parametre = bdd.scalar(select(ParametreSysteme).where(ParametreSysteme.cle == cle))
    return parametre.valeur if parametre is not None else defaut


def modifier_parametre(bdd: Session, cle: str, valeur: str, utilisateur_id: int) -> ParametreSysteme:
    parametre = bdd.scalar(select(ParametreSysteme).where(ParametreSysteme.cle == cle))
    if parametre is None:
        parametre = ParametreSysteme(cle=cle, valeur=valeur)
        bdd.add(parametre)
    else:
        parametre.valeur = valeur
    bdd.add(JournalAudit(utilisateur_id=utilisateur_id, action="MODIFICATION_PARAMETRE", details=cle))
    bdd.commit()
    bdd.refresh(parametre)
    return parametre


def modifier_achats_directs(bdd: Session, actif: bool, utilisateur_id: int) -> ParametreSysteme:
    return modifier_parametre(bdd, "ACHATS_DIRECTS_ACTIFS", str(actif).lower(), utilisateur_id)
