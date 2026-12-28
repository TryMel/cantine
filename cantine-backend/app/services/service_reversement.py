from datetime import datetime, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modeles.demande_reversement import DemandeReversement
from app.modeles.portefeuille import PortefeuilleCantine
from app.modeles.utilisateur import ProfilCantine, RoleUtilisateur, Utilisateur
from app.schemas.horaire_service import DemandeReversementAction, DemandeReversementCreation
from app.services import service_notification, service_portefeuille


def _maintenant_utc() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def creer_demande(
    bdd: Session, utilisateur_id: int, donnees: DemandeReversementCreation
) -> DemandeReversement:
    utilisateur = bdd.scalar(
        select(Utilisateur)
        .where(
            Utilisateur.id == utilisateur_id,
            Utilisateur.role == RoleUtilisateur.DAME_CANTINE,
            Utilisateur.est_actif.is_(True),
        )
        .with_for_update()
    )
    if utilisateur is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Compte cantine invalide.")
    profil = bdd.scalar(
        select(ProfilCantine).where(ProfilCantine.utilisateur_id == utilisateur_id)
    )
    numero = profil.telephone_reversement.strip() if profil and profil.telephone_reversement else ""
    if not numero:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Renseignez d’abord le téléphone de reversement dans votre compte.",
        )
    portefeuille = bdd.scalar(
        select(PortefeuilleCantine)
        .where(PortefeuilleCantine.personnel_id == utilisateur_id)
        .with_for_update()
    )
    if portefeuille is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Aucun solde disponible.")
    deja_demande = bdd.scalar(
        select(func.coalesce(func.sum(DemandeReversement.montant), 0)).where(
            DemandeReversement.utilisateur_id == utilisateur_id,
            DemandeReversement.statut == "EN_ATTENTE",
        )
    ) or Decimal("0.00")
    montant = Decimal(donnees.montant)
    if montant + Decimal(deja_demande) > portefeuille.solde_valide:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Le montant demandé dépasse le solde disponible après les demandes en attente.",
        )
    demande = DemandeReversement(
        utilisateur_id=utilisateur_id,
        montant=montant,
        numero_reception=numero,
    )
    bdd.add(demande)
    service_notification.creer_notification(
        bdd,
        utilisateur_id,
        "DEMANDE_REVERSEMENT_EN_ATTENTE",
        "Reversement en attente de validation",
        f"Votre demande de {donnees.montant} FCFA est en attente de validation.",
        "/cantine/reversements",
    )
    administrateurs = list(
        bdd.scalars(
            select(Utilisateur).where(
                Utilisateur.role == RoleUtilisateur.ADMIN,
                Utilisateur.est_actif.is_(True),
            )
        )
    )
    for administrateur in administrateurs:
        service_notification.creer_notification(
            bdd,
            administrateur.id,
            "DEMANDE_REVERSEMENT",
            "Demande de reversement",
            f"{utilisateur.nom_complet} demande {donnees.montant} FCFA.",
            "/admin/transactions",
        )
    bdd.commit()
    bdd.refresh(demande)
    return demande


def lister_demandes_cantine(
    bdd: Session, utilisateur_id: int, limite: int = 50
) -> list[DemandeReversement]:
    return list(
        bdd.scalars(
            select(DemandeReversement)
            .where(DemandeReversement.utilisateur_id == utilisateur_id)
            .order_by(DemandeReversement.cree_le.desc(), DemandeReversement.id.desc())
            .limit(limite)
        )
    )


def lister_demandes_admin(
    bdd: Session, statut: str | None = None, limite: int = 100
) -> list[dict[str, object]]:
    requete = select(DemandeReversement).order_by(
        DemandeReversement.cree_le.desc(), DemandeReversement.id.desc()
    )
    if statut:
        requete = requete.where(DemandeReversement.statut == statut)
    demandes = list(bdd.scalars(requete.limit(limite)))
    resultat: list[dict[str, object]] = []
    for demande in demandes:
        utilisateur = bdd.get(Utilisateur, demande.utilisateur_id)
        profil = bdd.scalar(
            select(ProfilCantine).where(
                ProfilCantine.utilisateur_id == demande.utilisateur_id
            )
        )
        resultat.append(
            {
                "id": demande.id,
                "utilisateur_id": demande.utilisateur_id,
                "nom_cantine": profil.nom_cantine if profil else None,
                "nom_responsable": utilisateur.nom_complet if utilisateur else None,
                "montant": demande.montant,
                "numero_reception": demande.numero_reception,
                "statut": demande.statut,
                "motif": demande.motif,
                "cree_le": demande.cree_le,
                "traitee_le": demande.traitee_le,
            }
        )
    return resultat


def traiter_demande(
    bdd: Session,
    demande_id: int,
    admin_id: int,
    donnees: DemandeReversementAction,
) -> DemandeReversement:
    demande = bdd.scalar(
        select(DemandeReversement)
        .where(DemandeReversement.id == demande_id)
        .with_for_update()
    )
    if demande is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Demande de reversement introuvable.")
    if demande.statut != "EN_ATTENTE":
        raise HTTPException(status.HTTP_409_CONFLICT, "Cette demande a déjà été traitée.")

    if donnees.statut == "EFFECTUE":
        transaction = service_portefeuille.appliquer_reversement_sans_commit(
            bdd,
            demande.utilisateur_id,
            demande.montant,
            f"Reversement demandé #{demande.id}",
            admin_id,
        )
        demande.transaction_id = transaction.id
    demande.statut = donnees.statut
    demande.motif = donnees.motif
    demande.admin_id = admin_id
    demande.traitee_le = _maintenant_utc()
    service_notification.creer_notification(
        bdd,
        demande.utilisateur_id,
        "REVERSEMENT_TRAITE",
        "Demande de reversement traitée",
        (
            f"Le reversement de {demande.montant} FCFA a été marqué comme effectué."
            if donnees.statut == "EFFECTUE"
            else f"Votre demande de reversement a été refusée. {donnees.motif or ''}".strip()
        ),
        "/cantine/solde",
    )
    bdd.commit()
    bdd.refresh(demande)
    return demande
