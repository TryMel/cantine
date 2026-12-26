from collections import defaultdict
from datetime import datetime
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.depots import depot_commande, depot_portefeuille
from app.modeles.commande import (
    ArticleCommande,
    Commande,
    StatutCommande,
    StatutPaiement,
    TypeCommande,
)
from app.modeles.plat import Plat
from app.modeles.portefeuille import (
    PortefeuilleCantine,
    TransactionPortefeuille,
    TypeTransaction,
)
from app.modeles.utilisateur import Utilisateur
from app.services.service_paiement import simuler_paiement
from app.services.service_paiement import initier_paiement_djamo
from app.utilitaires.gestion_dates import verifier_date_commande
from app.utilitaires.generateur_code import generer_code_ticket


def creer_commande_payee(
    bdd: Session, etudiant_id: int, type_commande: TypeCommande, articles: list[tuple[int, int]], operateur: str
) -> Commande:
    quantites: dict[int, int] = defaultdict(int)
    for plat_id, quantite in articles:
        quantites[plat_id] += quantite

    try:
        plats = list(
            bdd.scalars(
                select(Plat)
                .where(Plat.id.in_(sorted(quantites)))
                .order_by(Plat.id)
                .with_for_update()
            )
        )
        if len(plats) != len(quantites):
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Un ou plusieurs plats n'existent pas.")
        date_service = plats[0].date_service
        verifier_date_commande(bdd, type_commande.value, date_service)
        proprietaires = {plat.cree_par for plat in plats}
        if len(proprietaires) != 1:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Une commande doit provenir d'une seule cantine.")

        prix_total = Decimal("0.00")
        for plat in plats:
            quantite = quantites[plat.id]
            if plat.date_service != date_service:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, "Tous les plats doivent avoir la même date de service.")
            if (
                not plat.est_disponible
                or quantite > plat.quantite_restante - plat.quantite_reservee
            ):
                raise HTTPException(status.HTTP_409_CONFLICT, f"Stock insuffisant pour le plat « {plat.nom} ».")
            if quantite > plat.max_par_personne:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Limite par personne dépassée pour « {plat.nom} ».")
            prix_total += plat.prix * quantite

        personnel_id = next(iter(proprietaires))
        portefeuille = depot_portefeuille.obtenir_par_personnel(bdd, personnel_id, verrouiller=True)
        if portefeuille is None:
            portefeuille = PortefeuilleCantine(personnel_id=personnel_id)
            bdd.add(portefeuille)
            bdd.flush()

        commande = Commande(
            code_ticket=generer_code_ticket(),
            etudiant_id=etudiant_id,
            type_commande=type_commande,
            date_service=date_service,
            montant_total=prix_total,
            statut_paiement=StatutPaiement.PAYE,
            statut=StatutCommande.EN_ATTENTE,
        )
        bdd.add(commande)
        bdd.flush()

        for plat in plats:
            quantite = quantites[plat.id]
            plat.quantite_restante -= quantite
            bdd.add(
                ArticleCommande(
                    commande_id=commande.id,
                    plat_id=plat.id,
                    quantite=quantite,
                    prix_unitaire=plat.prix,
                )
            )

        paiement = simuler_paiement(
            commande.id, etudiant_id, prix_total, operateur
        )
        bdd.add(paiement)
        portefeuille.solde_en_attente += prix_total
        bdd.add(
            TransactionPortefeuille(
                portefeuille_id=portefeuille.id,
                commande_id=commande.id,
                type_transaction=TypeTransaction.CREDIT_EN_ATTENTE,
                montant=prix_total,
                description=f"Paiement de la commande {commande.code_ticket}",
            )
        )
        bdd.commit()
        bdd.refresh(commande)
        return commande
    except Exception:
        bdd.rollback()
        raise


async def creer_commande_djamo(
    bdd: Session,
    etudiant_id: int,
    type_commande: TypeCommande,
    articles: list[tuple[int, int]],
) -> tuple[Commande, dict[str, str]]:
    quantites: dict[int, int] = defaultdict(int)
    for plat_id, quantite in articles:
        quantites[plat_id] += quantite
    commande_id: int
    try:
        plats = list(
            bdd.scalars(
                select(Plat)
                .where(Plat.id.in_(sorted(quantites)))
                .order_by(Plat.id)
                .with_for_update()
            )
        )
        if not plats or len(plats) != len(quantites):
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Un ou plusieurs plats n'existent pas.")
        date_service = plats[0].date_service
        verifier_date_commande(bdd, type_commande.value, date_service)
        proprietaires = {plat.cree_par for plat in plats}
        if len(proprietaires) != 1:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Une commande doit provenir d'une seule cantine."
            )

        prix_total = Decimal("0.00")
        for plat in plats:
            quantite = quantites[plat.id]
            disponible = plat.quantite_restante - plat.quantite_reservee
            if (
                plat.date_service != date_service
                or not plat.est_disponible
                or quantite > disponible
            ):
                raise HTTPException(
                    status.HTTP_409_CONFLICT, f"Stock insuffisant pour le plat « {plat.nom} »."
                )
            if quantite > plat.max_par_personne:
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    f"Limite par personne dépassée pour « {plat.nom} ».",
                )
            prix_total += plat.prix * quantite
        if prix_total != prix_total.to_integral_value() or prix_total <= 0:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "Le montant de commande doit être un nombre entier positif."
            )

        commande = Commande(
            code_ticket=None,
            etudiant_id=etudiant_id,
            type_commande=type_commande,
            date_service=date_service,
            montant_total=prix_total,
            statut_paiement=StatutPaiement.NON_PAYE,
            statut=StatutCommande.ATTENTE_PAIEMENT,
        )
        bdd.add(commande)
        bdd.flush()
        commande_id = commande.id
        for plat in plats:
            quantite = quantites[plat.id]
            plat.quantite_reservee += quantite
            bdd.add(
                ArticleCommande(
                    commande_id=commande.id,
                    plat_id=plat.id,
                    quantite=quantite,
                    prix_unitaire=plat.prix,
                )
            )
        bdd.commit()
    except Exception:
        bdd.rollback()
        raise

    paiement = await initier_paiement_djamo(bdd, etudiant_id, commande_id)
    commande = bdd.get(Commande, commande_id)
    if commande is None:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Commande introuvable.")
    bdd.refresh(commande)
    return commande, paiement


def lister_commandes_etudiant(
    bdd: Session, etudiant_id: int, limite: int = 100, avant_id: int | None = None
) -> list[Commande]:
    return depot_commande.lister_etudiant(bdd, etudiant_id, limite, avant_id)


def valider_ticket(bdd: Session, code_ticket: str, personnel_id: int) -> Commande:
    try:
        commande = depot_commande.obtenir_par_ticket(bdd, code_ticket.strip().upper(), verrouiller=True)
        if commande is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Code ticket introuvable.")
        if commande.statut_paiement != StatutPaiement.PAYE or commande.statut != StatutCommande.EN_ATTENTE:
            raise HTTPException(status.HTTP_409_CONFLICT, "Ce ticket a déjà été utilisé ou n'est pas payé.")
        lignes = depot_commande.obtenir_articles(bdd, commande.id)
        plats = list(
            bdd.scalars(
                select(Plat)
                .where(Plat.id.in_([ligne.plat_id for ligne in lignes]))
                .order_by(Plat.id)
                .with_for_update()
            )
        )
        if not plats or any(plat.cree_par != personnel_id for plat in plats):
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Ce ticket ne relève pas de votre cantine.")
        portefeuille = depot_portefeuille.obtenir_par_personnel(bdd, personnel_id, verrouiller=True)
        if portefeuille is None or portefeuille.solde_en_attente < commande.montant_total:
            raise HTTPException(status.HTTP_409_CONFLICT, "Le solde en attente ne permet pas cette validation.")
        commande.statut = StatutCommande.SERVI
        commande.valide_par = personnel_id
        commande.valide_le = datetime.now()
        portefeuille.solde_en_attente -= commande.montant_total
        portefeuille.solde_valide += commande.montant_total
        bdd.add(
            TransactionPortefeuille(
                portefeuille_id=portefeuille.id,
                commande_id=commande.id,
                type_transaction=TypeTransaction.TRANSFERT_VALIDE,
                montant=commande.montant_total,
                description=f"Ticket {commande.code_ticket} servi",
            )
        )
        bdd.commit()
        bdd.refresh(commande)
        return commande
    except Exception:
        bdd.rollback()
        raise


def lister_file_attente(
    bdd: Session, personnel_id: int, limite: int = 100, apres_id: int | None = None
) -> list[Commande]:
    requete = (
        select(Commande)
        .join(ArticleCommande, ArticleCommande.commande_id == Commande.id)
        .join(Plat, Plat.id == ArticleCommande.plat_id)
        .where(
            Plat.cree_par == personnel_id,
            Commande.statut == StatutCommande.EN_ATTENTE,
            Commande.statut_paiement == StatutPaiement.PAYE,
        )
        .distinct()
    )
    if apres_id is not None:
        requete = requete.where(Commande.id > apres_id)
    return list(bdd.scalars(requete.order_by(Commande.id).limit(limite)))


def obtenir_ticket(bdd: Session, code_ticket: str, personnel_id: int) -> Commande:
    commande = depot_commande.obtenir_par_ticket(bdd, code_ticket.strip().upper())
    if commande is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Code ticket introuvable.")
    plats = list(
        bdd.scalars(
            select(Plat)
            .join(ArticleCommande, ArticleCommande.plat_id == Plat.id)
            .where(ArticleCommande.commande_id == commande.id)
        )
    )
    if not plats or any(plat.cree_par != personnel_id for plat in plats):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Code ticket introuvable.")
    return commande
