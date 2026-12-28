from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.depots import depot_portefeuille
from app.modeles.journal_audit import JournalAudit
from app.modeles.portefeuille import (
    PortefeuilleCantine,
    TransactionPortefeuille,
    TypeTransaction,
)
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur


def obtenir_portefeuille(bdd: Session, personnel_id: int) -> PortefeuilleCantine:
    portefeuille = depot_portefeuille.obtenir_par_personnel(bdd, personnel_id)
    if portefeuille is None:
        portefeuille = PortefeuilleCantine(personnel_id=personnel_id)
        bdd.add(portefeuille)
        bdd.commit()
        bdd.refresh(portefeuille)
    return portefeuille


def lister_transactions(
    bdd: Session, personnel_id: int, limite: int, avant_id: int | None
) -> list[TransactionPortefeuille]:
    portefeuille = obtenir_portefeuille(bdd, personnel_id)
    return depot_portefeuille.transactions_personnel(bdd, portefeuille.id, limite, avant_id)


def appliquer_reversement_sans_commit(
    bdd: Session,
    personnel_id: int,
    montant: Decimal,
    description: str,
    admin_id: int | None = None,
) -> TransactionPortefeuille:
    utilisateur = bdd.get(Utilisateur, personnel_id)
    if utilisateur is None or utilisateur.role != RoleUtilisateur.DAME_CANTINE:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Compte de cantine introuvable.")
    portefeuille = depot_portefeuille.obtenir_par_personnel(bdd, personnel_id, verrouiller=True)
    if portefeuille is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Aucun solde disponible pour ce compte.")
    if portefeuille.solde_valide < montant:
        raise HTTPException(status.HTTP_409_CONFLICT, "Le reversement dépasse le solde validé.")
    portefeuille.solde_valide -= montant
    transaction = TransactionPortefeuille(
        portefeuille_id=portefeuille.id,
        type_transaction=TypeTransaction.REVERSEMENT,
        montant=montant,
        description=description.strip(),
    )
    bdd.add(transaction)
    if admin_id is not None:
        bdd.add(
            JournalAudit(
                utilisateur_id=admin_id,
                action="REVERSEMENT_CANTINE",
                details=f"Reversement de {montant} FCFA vers {utilisateur.nom_complet} ({description.strip()}).",
            )
        )
    bdd.flush()
    return transaction


def enregistrer_reversement(
    bdd: Session,
    personnel_id: int,
    montant: Decimal,
    description: str,
    admin_id: int | None = None,
) -> TransactionPortefeuille:
    try:
        transaction = appliquer_reversement_sans_commit(
            bdd, personnel_id, montant, description, admin_id
        )
        bdd.commit()
        bdd.refresh(transaction)
        return transaction
    except Exception:
        bdd.rollback()
        raise
