import secrets
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modeles.commande import ArticleCommande, Commande, StatutCommande, StatutPaiement
from app.modeles.journal_audit import JournalAudit
from app.modeles.paiement import OperateurPaiement, Paiement, StatutTransaction
from app.modeles.plat import Plat
from app.modeles.portefeuille import (
    PortefeuilleCantine,
    TransactionPortefeuille,
    TypeTransaction,
)
from app.modeles.universite import StatutUniversite, Universite
from app.services.service_djamo import creer_charge_djamo, rembourser_charge_djamo, verifier_charge_djamo
from app.services import service_notification
from app.utilitaires.generateur_code import generer_code_ticket


_STATUTS_TERMINAUX = {
    "paid",
    "dropped",
    "refunded",
    "refunded_partially",
    "partially_refunded",
}


def _maintenant_utc() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _reference_unique() -> str:
    return f"CANT-{secrets.token_urlsafe(18)}"


def simuler_paiement(
    commande_id: int,
    etudiant_id: int,
    montant: Decimal,
    operateur: str,
) -> Paiement:
    if montant != montant.to_integral_value() or montant <= 0:
        raise HTTPException(status.HTTP_409_CONFLICT, "Montant de commande invalide.")
    reference = _reference_unique()
    return Paiement(
        commande_id=commande_id,
        etudiant_id=etudiant_id,
        montant=int(montant),
        operateur=operateur,
        reference_operateur=f"SIM-{reference}",
        reference_externe=reference,
        statut=StatutTransaction.REUSSI,
        statut_djamo="paid",
        paye_le=_maintenant_utc(),
    )


def _articles_et_plats_verrouilles(
    bdd: Session, commande_id: int
) -> tuple[list[ArticleCommande], list[Plat]]:
    articles = list(
        bdd.scalars(
            select(ArticleCommande)
            .where(ArticleCommande.commande_id == commande_id)
            .order_by(ArticleCommande.plat_id)
            .with_for_update()
        )
    )
    if not articles:
        raise HTTPException(status.HTTP_409_CONFLICT, "La commande ne contient aucun plat.")
    plats = list(
        bdd.scalars(
            select(Plat)
            .where(Plat.id.in_([article.plat_id for article in articles]))
            .order_by(Plat.id)
            .with_for_update()
        )
    )
    if len(plats) != len({article.plat_id for article in articles}):
        raise HTTPException(status.HTTP_409_CONFLICT, "Un plat de la commande est introuvable.")
    return articles, plats


def _liberer_reservation(bdd: Session, commande: Commande) -> None:
    articles, plats = _articles_et_plats_verrouilles(bdd, commande.id)
    quantites: dict[int, int] = {}
    for article in articles:
        quantites[article.plat_id] = quantites.get(article.plat_id, 0) + article.quantite
    for plat in plats:
        quantite = quantites[plat.id]
        if plat.quantite_reservee < quantite:
            plat.quantite_reservee = 0
        else:
            plat.quantite_reservee -= quantite


def liberer_reservations_expirees(bdd: Session, delai_minutes: int = 60) -> int:
    limite = _maintenant_utc() - timedelta(minutes=delai_minutes)
    commandes = list(
        bdd.scalars(
            select(Commande)
            .where(
                Commande.statut == StatutCommande.ATTENTE_PAIEMENT,
                Commande.cree_le < limite,
            )
            .order_by(Commande.id)
            .limit(50)
            .with_for_update()
        )
    )
    if not commandes:
        return 0
    nb_liberees = 0
    for commande in commandes:
        paiement = bdd.scalar(
            select(Paiement).where(Paiement.commande_id == commande.id).with_for_update()
        )
        if paiement is not None and paiement.statut_djamo in _STATUTS_TERMINAUX:
            continue
        _liberer_reservation(bdd, commande)
        commande.statut = StatutCommande.ANNULE
        commande.statut_paiement = StatutPaiement.ECHOUE
        if paiement is not None:
            paiement.statut = StatutTransaction.ECHOUE
            paiement.statut_djamo = "dropped"
        nb_liberees += 1
    if nb_liberees:
        bdd.commit()
    return nb_liberees


def _evenement_paye(
    bdd: Session, paiement: Paiement, commande: Commande, evenement: dict[str, object]
) -> None:
    try:
        montant = int(evenement["amount"])
        montant_paye = int(evenement.get("paid", montant))
    except (KeyError, TypeError, ValueError) as erreur:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Le montant de l'événement Djamo est invalide."
        ) from erreur
    if montant != paiement.montant or montant_paye != paiement.montant:
        raise HTTPException(status.HTTP_409_CONFLICT, "Le montant Djamo ne correspond pas.")
    devise = evenement.get("currency")
    if devise is not None and devise != "XOF":
        raise HTTPException(status.HTTP_409_CONFLICT, "La devise du paiement doit être XOF.")
    if commande.statut != StatutCommande.ATTENTE_PAIEMENT:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "La commande n'est plus en attente de paiement."
        )

    articles, plats = _articles_et_plats_verrouilles(bdd, commande.id)
    quantites: dict[int, int] = {}
    for article in articles:
        quantites[article.plat_id] = quantites.get(article.plat_id, 0) + article.quantite
    if any(plat.quantite_reservee < quantites[plat.id] for plat in plats):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Le stock réservé de la commande est incohérent."
        )
    for plat in plats:
        plat.quantite_reservee -= quantites[plat.id]
        plat.quantite_restante -= quantites[plat.id]

    personnel_id = plats[0].cree_par
    portefeuille = bdd.scalar(
        select(PortefeuilleCantine)
        .where(PortefeuilleCantine.personnel_id == personnel_id)
        .with_for_update()
    )
    if portefeuille is None:
        portefeuille = PortefeuilleCantine(personnel_id=personnel_id)
        bdd.add(portefeuille)
        bdd.flush()
    portefeuille.solde_en_attente += paiement.montant
    bdd.add(
        TransactionPortefeuille(
            portefeuille_id=portefeuille.id,
            commande_id=commande.id,
            type_transaction=TypeTransaction.CREDIT_EN_ATTENTE,
            montant=paiement.montant,
            description=f"Paiement Djamo de la commande #{commande.id}",
        )
    )
    for _ in range(10):
        code = generer_code_ticket()
        if bdd.scalar(select(Commande.id).where(Commande.code_ticket == code)) is None:
            commande.code_ticket = code
            break
    else:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "Impossible de générer un ticket unique."
        )
    commande.statut = StatutCommande.EN_ATTENTE
    commande.statut_paiement = StatutPaiement.PAYE
    paiement.statut = StatutTransaction.REUSSI
    paiement.statut_djamo = "paid"
    paiement.paye_le = _maintenant_utc()
    service_notification.creer_notification(
        bdd,
        commande.etudiant_id,
        "TICKET_PRET",
        "Votre ticket est prêt",
        f"Le paiement est confirmé. Présentez le ticket {commande.code_ticket} à la cantine.",
        "/etudiant/tickets",
    )
    if commande.destinataire_id is not None:
        service_notification.creer_notification(
            bdd,
            commande.destinataire_id,
            "TICKET_OFFERT",
            "Un ticket vous a été offert",
            f"Le paiement est confirmé. Votre ticket {commande.code_ticket} est disponible.",
            "/etudiant/tickets",
        )
    service_notification.creer_notification(
        bdd,
        personnel_id,
        "NOUVELLE_COMMANDE",
        "Nouvelle commande payée",
        (
            f"Une commande de {paiement.montant} FCFA (ticket {commande.code_ticket}) "
            "attend d'être remise. Ce montant est en attente de validation dans votre solde."
        ),
        "/cantine/liste-attente",
    )


def traiter_evenement_djamo(bdd: Session, evenement: dict[str, object]) -> str:
    reference = evenement.get("externalId")
    identifiant_charge = evenement.get("id")
    paiement = None
    if isinstance(reference, str) and reference:
        paiement = bdd.scalar(
            select(Paiement)
            .where(Paiement.reference_externe == reference)
            .with_for_update()
        )
    if paiement is None and isinstance(identifiant_charge, str) and identifiant_charge:
        paiement = bdd.scalar(
            select(Paiement)
            .where(Paiement.id_charge_djamo == identifiant_charge)
            .with_for_update()
        )
    if paiement is None or paiement.operateur != OperateurPaiement.DJAMO.value:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Paiement Djamo introuvable.")

    if isinstance(reference, str) and reference != paiement.reference_externe:
        raise HTTPException(status.HTTP_409_CONFLICT, "La référence Djamo ne correspond pas.")
    if isinstance(identifiant_charge, str) and identifiant_charge:
        if paiement.id_charge_djamo and paiement.id_charge_djamo != identifiant_charge:
            raise HTTPException(status.HTTP_409_CONFLICT, "L'identifiant de charge ne correspond pas.")
        paiement.id_charge_djamo = identifiant_charge

    statut = evenement.get("status")
    if not isinstance(statut, str):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Le statut Djamo est absent.")
    statut = statut.lower()
    if statut not in {"created", "due", "paid", "dropped", "failed"}:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Le statut Djamo est inconnu.")
    if paiement.statut_djamo in _STATUTS_TERMINAUX:
        return paiement.statut_djamo
    commande = bdd.scalar(
        select(Commande)
        .where(Commande.id == paiement.commande_id)
        .with_for_update()
    )
    if commande is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "La commande liée au paiement est absente.")

    try:
        if statut in {"created", "due"}:
            paiement.statut_djamo = statut
        elif statut == "paid":
            _evenement_paye(bdd, paiement, commande, evenement)
        else:
            if commande.statut == StatutCommande.ATTENTE_PAIEMENT:
                _liberer_reservation(bdd, commande)
                commande.statut = StatutCommande.ANNULE
            commande.statut_paiement = StatutPaiement.ECHOUE
            paiement.statut = StatutTransaction.ECHOUE
            paiement.statut_djamo = "dropped"
        bdd.commit()
        return paiement.statut_djamo
    except Exception:
        bdd.rollback()
        raise


def _annuler_commande_en_echec(bdd: Session, paiement_id: int) -> None:
    paiement = bdd.scalar(
        select(Paiement).where(Paiement.id == paiement_id).with_for_update()
    )
    if paiement is None or paiement.statut_djamo in _STATUTS_TERMINAUX:
        return
    commande = bdd.scalar(
        select(Commande).where(Commande.id == paiement.commande_id).with_for_update()
    )
    if commande is not None and commande.statut == StatutCommande.ATTENTE_PAIEMENT:
        _liberer_reservation(bdd, commande)
        commande.statut = StatutCommande.ANNULE
        commande.statut_paiement = StatutPaiement.ECHOUE
    paiement.statut = StatutTransaction.ECHOUE
    paiement.statut_djamo = "dropped"
    bdd.commit()


async def initier_paiement_djamo(
    bdd: Session, etudiant_id: int, commande_id: int
) -> dict[str, str]:
    commande = bdd.scalar(
        select(Commande)
        .where(Commande.id == commande_id, Commande.etudiant_id == etudiant_id)
        .with_for_update()
    )
    if commande is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Commande introuvable.")
    universite = bdd.get(Universite, commande.universite_id)
    if universite is None or universite.statut != StatutUniversite.ACTIVE:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Les paiements sont désactivés pour cette université.",
        )
    if commande.statut != StatutCommande.ATTENTE_PAIEMENT:
        raise HTTPException(status.HTTP_409_CONFLICT, "La commande ne peut pas être payée.")

    paiement = bdd.scalar(
        select(Paiement).where(Paiement.commande_id == commande.id).with_for_update()
    )
    if paiement is not None and paiement.statut_djamo in {"created", "due"}:
        raise HTTPException(status.HTTP_409_CONFLICT, "Un paiement est déjà en cours.")
    montant_decimal = commande.montant_total
    if montant_decimal != montant_decimal.to_integral_value() or montant_decimal <= 0:
        raise HTTPException(status.HTTP_409_CONFLICT, "Montant de commande invalide.")
    reference = _reference_unique()
    if paiement is None:
        paiement = Paiement(
            commande_id=commande.id,
            etudiant_id=etudiant_id,
            montant=int(montant_decimal),
            operateur=OperateurPaiement.DJAMO.value,
            reference_operateur=f"ATTENTE-{reference}",
            reference_externe=reference,
            statut=StatutTransaction.EN_COURS,
            statut_djamo="created",
        )
        bdd.add(paiement)
    else:
        paiement.montant = int(montant_decimal)
        paiement.reference_operateur = f"ATTENTE-{reference}"
        paiement.reference_externe = reference
        paiement.id_charge_djamo = None
        paiement.url_paiement = None
        paiement.statut = StatutTransaction.EN_COURS
        paiement.statut_djamo = "created"
        paiement.paye_le = None
    bdd.flush()
    paiement_id = paiement.id
    bdd.commit()

    try:
        charge = await creer_charge_djamo(
            montant=int(montant_decimal),
            reference_externe=reference,
            description=f"Commande cantine #{commande.id}",
            metadonnees={"commandeId": commande.id, "etudiantId": etudiant_id},
        )
    except Exception:
        _annuler_commande_en_echec(bdd, paiement_id)
        raise
    if charge["status"].lower() not in {"created", "due", "paid", "dropped", "failed"}:
        _annuler_commande_en_echec(bdd, paiement_id)
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Djamo a renvoyé un statut inconnu.")

    paiement = bdd.scalar(
        select(Paiement).where(Paiement.id == paiement_id).with_for_update()
    )
    if paiement is None:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Paiement introuvable.")
    paiement.id_charge_djamo = charge["id"]
    paiement.url_paiement = charge["paymentUrl"]
    paiement.reference_operateur = charge["id"]
    if paiement.statut_djamo not in _STATUTS_TERMINAUX:
        paiement.statut_djamo = charge["status"].lower()
    bdd.commit()
    evenement = {
        "id": charge["id"],
        "externalId": reference,
        "status": charge["status"],
        "amount": charge.get("amount", int(montant_decimal)),
        "paid": charge.get("paid", int(montant_decimal) if charge["status"] == "paid" else None),
        "currency": charge.get("currency", "XOF"),
    }
    if charge["status"].lower() in {"paid", "dropped", "failed"}:
        traiter_evenement_djamo(bdd, evenement)
    return {
        "url_paiement": charge["paymentUrl"],
        "reference": reference,
        "id_charge": charge["id"],
    }


async def actualiser_statut_djamo(bdd: Session, paiement: Paiement) -> str:
    if paiement.operateur != OperateurPaiement.DJAMO.value or not paiement.id_charge_djamo:
        return paiement.statut_djamo
    if paiement.statut_djamo in _STATUTS_TERMINAUX:
        return paiement.statut_djamo
    evenement = await verifier_charge_djamo(paiement.id_charge_djamo)
    evenement.setdefault("id", paiement.id_charge_djamo)
    evenement.setdefault("externalId", paiement.reference_externe)
    evenement.setdefault("amount", paiement.montant)
    evenement.setdefault("currency", "XOF")
    return traiter_evenement_djamo(bdd, evenement)


async def rembourser_paiement_djamo(
    bdd: Session, paiement_id: int, admin_id: int
) -> dict[str, str]:
    paiement = bdd.scalar(
        select(Paiement).where(Paiement.id == paiement_id).with_for_update()
    )
    if paiement is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Paiement introuvable.")
    if (
        paiement.operateur != OperateurPaiement.DJAMO.value
        or paiement.statut_djamo != "paid"
        or not paiement.id_charge_djamo
    ):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Seul un paiement Djamo confirmé peut être remboursé."
        )
    commande = bdd.scalar(
        select(Commande).where(Commande.id == paiement.commande_id).with_for_update()
    )
    if commande is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Commande introuvable.")
    articles, plats = _articles_et_plats_verrouilles(bdd, commande.id)
    portefeuille = bdd.scalar(
        select(PortefeuilleCantine)
        .where(PortefeuilleCantine.personnel_id == plats[0].cree_par)
        .with_for_update()
    )
    if portefeuille is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Portefeuille de cantine introuvable.")
    montant = Decimal(paiement.montant)
    if commande.statut == StatutCommande.EN_ATTENTE:
        if portefeuille.solde_en_attente < montant:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "Solde en attente insuffisant pour le remboursement."
            )
    elif commande.statut == StatutCommande.SERVI:
        if portefeuille.solde_valide < montant:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "Solde disponible insuffisant pour le remboursement."
            )
    else:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Le statut de commande ne permet pas ce remboursement."
        )

    resultat = await rembourser_charge_djamo(paiement.id_charge_djamo)
    if resultat.get("status") != "refunded":
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "Djamo n'a pas confirmé le remboursement complet."
        )
    if commande.statut == StatutCommande.EN_ATTENTE:
        portefeuille.solde_en_attente -= montant
        commande.statut = StatutCommande.ANNULE
        quantites: dict[int, int] = {}
        for article in articles:
            quantites[article.plat_id] = quantites.get(article.plat_id, 0) + article.quantite
        for plat in plats:
            plat.quantite_restante = min(
                plat.quantite_totale, plat.quantite_restante + quantites[plat.id]
            )
            if plat.quantite_restante > plat.quantite_reservee:
                plat.est_disponible = True
    else:
        portefeuille.solde_valide -= montant
    commande.statut_paiement = StatutPaiement.REMBOURSE
    bdd.add(
        TransactionPortefeuille(
            portefeuille_id=portefeuille.id,
            commande_id=commande.id,
            type_transaction=TypeTransaction.DEBIT_REMBOURSEMENT,
            montant=montant,
            description=f"Remboursement Djamo de la commande #{commande.id}",
        )
    )
    paiement.statut = StatutTransaction.REMBOURSE
    paiement.statut_djamo = "refunded"
    bdd.add(
        JournalAudit(
            utilisateur_id=admin_id,
            action="REMBOURSEMENT_DJAMO",
            details=f"Paiement {paiement.reference_externe}, remboursement de {paiement.montant} FCFA.",
        )
    )
    bdd.commit()
    return {"statut": "refunded", "reference": paiement.reference_externe}
