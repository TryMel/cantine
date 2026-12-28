from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.commande import Commande
from app.modeles.paiement import OperateurPaiement, Paiement
from app.modeles.utilisateur import RoleUtilisateur
from app.noyau.permissions import exiger_role
from app.schemas.commande import CommandeCreation
from app.schemas.paiement import (
    PaiementInitialisation,
    PaiementPublic,
    PaiementStaging,
    PaiementStatutPublic,
)
from app.schemas.utilisateur import UtilisateurPublic
from app.services import service_commande
from app.services.service_djamo import simuler_paiement_staging
from app.services.service_paiement import (
    actualiser_statut_djamo,
    traiter_evenement_djamo,
)

routeur = APIRouter(prefix="/paiements", tags=["Paiements"])


@routeur.post("/initier", response_model=PaiementInitialisation, status_code=201)
async def initier(
    donnees: CommandeCreation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ETUDIANT)),
):
    _, paiement = await service_commande.creer_commande_djamo(
        bdd,
        utilisateur.id,
        donnees.type_commande,
        [(article.plat_id, article.quantite) for article in donnees.articles],
        est_cadeau=donnees.est_cadeau,
        alias_destinataire=donnees.alias_destinataire,
        destinataire_nom=donnees.destinataire_nom,
        destinataire_contact=donnees.destinataire_contact,
        message_cadeau=donnees.message_cadeau,
        utiliser_bonus=donnees.utiliser_bonus,
    )
    return paiement


@routeur.get("/mes-paiements", response_model=list[PaiementPublic])
def mes_paiements(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ETUDIANT)),
):
    return list(
        bdd.scalars(
            select(Paiement)
            .where(Paiement.etudiant_id == utilisateur.id)
            .order_by(Paiement.cree_le.desc())
            .limit(100)
        )
    )


@routeur.get("/simulation/{reference}")
def verifier_simulation(
    reference: str,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ETUDIANT)),
):
    paiement = bdd.scalar(
        select(Paiement).where(
            Paiement.reference_operateur == reference,
            Paiement.etudiant_id == utilisateur.id,
        )
    )
    if paiement is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Paiement introuvable.")
    return PaiementPublic.model_validate(paiement)


@routeur.get("/statut/{reference_externe}", response_model=PaiementStatutPublic)
async def statut_paiement(
    reference_externe: str,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ETUDIANT)),
):
    paiement = bdd.scalar(
        select(Paiement).where(
            Paiement.reference_externe == reference_externe,
            Paiement.etudiant_id == utilisateur.id,
        )
    )
    if paiement is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Paiement introuvable.")
    if paiement.statut_djamo in {"created", "due"}:
        await actualiser_statut_djamo(bdd, paiement)
        bdd.refresh(paiement)
    commande = bdd.get(Commande, paiement.commande_id)
    if commande is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Commande introuvable.")
    return {
        "statut": paiement.statut_djamo,
        "code_ticket": commande.code_ticket,
        "commande_id": commande.id,
    }


@routeur.post("/{paiement_id}/simuler-staging")
async def paiement_staging(
    paiement_id: int,
    donnees: PaiementStaging,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ETUDIANT)),
):
    paiement = bdd.scalar(
        select(Paiement).where(
            Paiement.id == paiement_id,
            Paiement.etudiant_id == utilisateur.id,
            Paiement.operateur == OperateurPaiement.DJAMO.value,
        )
    )
    if paiement is None or paiement.id_charge_djamo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Paiement Djamo introuvable.")
    resultat = await simuler_paiement_staging(paiement.id_charge_djamo, donnees.telephone)
    evenement = {
        **resultat,
        "id": paiement.id_charge_djamo,
        "externalId": paiement.reference_externe,
        "amount": resultat.get("amount", paiement.montant),
        "currency": resultat.get("currency", "XOF"),
    }
    if evenement.get("status") == "paid":
        evenement.setdefault("paid", paiement.montant)
    statut = traiter_evenement_djamo(bdd, evenement)
    return {"statut": statut}
