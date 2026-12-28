from collections import defaultdict
from datetime import date, datetime, timezone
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
from app.modeles.universite import StatutUniversite, Universite
from app.modeles.portefeuille import (
    PortefeuilleCantine,
    TransactionPortefeuille,
    TypeTransaction,
)
from app.modeles.utilisateur import ProfilEtudiant, RoleUtilisateur, Utilisateur
from app.noyau.configuration import configuration
from app.services.service_paiement import (
    initier_paiement_djamo,
    liberer_reservations_expirees,
    simuler_paiement,
)
from app.services import service_notification
from app.utilitaires.generateur_code import generer_code_ticket
from app.utilitaires.gestion_dates import verifier_date_commande


def _maintenant_utc() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _universite_etudiant_active(bdd: Session, etudiant_id: int) -> int:
    etudiant = bdd.get(Utilisateur, etudiant_id)
    if etudiant is None or etudiant.role != RoleUtilisateur.ETUDIANT:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Un compte étudiant associé à une université est requis.",
        )
    if etudiant.universite_id is None:
        universite = bdd.scalar(
            select(Universite)
            .where(Universite.statut == StatutUniversite.ACTIVE)
            .order_by(Universite.id_universite)
            .limit(1)
        )
        if universite is None:
            universite = Universite(
                code_universite="UNIV-DEFAUT",
                nom_complet="Université principale",
                sigle="UNIV",
                ville="Abidjan",
                statut=StatutUniversite.ACTIVE,
            )
            bdd.add(universite)
            bdd.flush()
        etudiant.universite_id = universite.id_universite
        bdd.flush()
    universite = bdd.get(Universite, etudiant.universite_id)
    if universite is None or universite.statut != StatutUniversite.ACTIVE:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Les commandes sont désactivées pour cette université.",
        )
    return universite.id_universite


def _preparer_cadeau(
    bdd: Session,
    etudiant_id: int,
    est_cadeau: bool,
    alias_destinataire: str | None,
    destinataire_nom: str | None,
    destinataire_contact: str | None,
    message_cadeau: str | None,
) -> tuple[bool, str | None, str | None, str | None, int | None]:
    alias = (alias_destinataire or "").strip().upper()
    if alias:
        destinataire = bdd.scalar(
            select(Utilisateur)
            .join(ProfilEtudiant, ProfilEtudiant.utilisateur_id == Utilisateur.id)
            .where(
                ProfilEtudiant.alias_recuperation == alias,
                Utilisateur.role == RoleUtilisateur.ETUDIANT,
                Utilisateur.est_actif.is_(True),
            )
        )
        if destinataire is None or destinataire.id == etudiant_id:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                "Alias de récupération introuvable ou indisponible.",
            )
        return (
            True,
            destinataire.nom_complet,
            alias,
            (message_cadeau or "").strip() or None,
            destinataire.id,
        )
    if not est_cadeau:
        return False, None, None, None, None
    nom = (destinataire_nom or "").strip()
    if not nom:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Indiquez le nom de la personne à qui vous offrez ce plat.",
        )
    return (
        True,
        nom,
        (destinataire_contact or "").strip() or None,
        (message_cadeau or "").strip() or None,
        None,
    )


def creer_commande_payee(
    bdd: Session,
    etudiant_id: int,
    type_commande: TypeCommande,
    articles: list[tuple[int, int]],
    operateur: str,
    est_cadeau: bool = False,
    alias_destinataire: str | None = None,
    destinataire_nom: str | None = None,
    destinataire_contact: str | None = None,
    message_cadeau: str | None = None,
    utiliser_bonus: bool = False,
) -> Commande:
    if not configuration.mode_simulation_autorise:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Le paiement simulé est désactivé en production. Utilisez Djamo.",
        )
    cadeau, dest_nom, dest_contact, msg_cadeau, dest_id = _preparer_cadeau(
        bdd,
        etudiant_id,
        est_cadeau,
        alias_destinataire,
        destinataire_nom,
        destinataire_contact,
        message_cadeau,
    )
    quantites: dict[int, int] = defaultdict(int)
    for plat_id, quantite in articles:
        quantites[plat_id] += quantite

    try:
        universite_id = _universite_etudiant_active(bdd, etudiant_id)
        liberer_reservations_expirees(bdd, configuration.delai_expiration_reservation_minutes)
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
        if any(plat.universite_id != universite_id for plat in plats):
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                "Tous les plats doivent appartenir à l'université de l'étudiant.",
            )
        date_service = plats[0].date_service
        verifier_date_commande(bdd, type_commande.value, date_service, universite_id)
        proprietaires = {plat.cree_par for plat in plats}
        if len(proprietaires) != 1:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Une commande doit provenir d'une seule cantine."
            )

        prix_total = Decimal("0.00")
        for plat in plats:
            quantite = quantites[plat.id]
            if plat.date_service != date_service:
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    "Tous les plats doivent avoir la même date de service.",
                )
            if (
                not plat.est_disponible
                or quantite > plat.quantite_restante - plat.quantite_reservee
            ):
                raise HTTPException(
                    status.HTTP_409_CONFLICT,
                    f"Stock insuffisant pour le plat « {plat.nom} ».",
                )
            if quantite > plat.max_par_personne:
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    f"Limite par personne dépassée pour « {plat.nom} ».",
                )
            prix_total += plat.prix_final * quantite

        remise = Decimal("0.00")
        if utiliser_bonus:
            etudiant = bdd.scalar(
                select(Utilisateur).where(Utilisateur.id == etudiant_id).with_for_update()
            )
            if etudiant is not None and (etudiant.bonus_parrainage or Decimal("0")) > 0:
                remise = min(etudiant.bonus_parrainage, max(Decimal("0"), prix_total - Decimal("100")))
                etudiant.bonus_parrainage -= remise
                prix_total -= remise

        personnel_id = next(iter(proprietaires))
        portefeuille = depot_portefeuille.obtenir_par_personnel(bdd, personnel_id, verrouiller=True)
        if portefeuille is None:
            portefeuille = PortefeuilleCantine(personnel_id=personnel_id)
            bdd.add(portefeuille)
            bdd.flush()

        code_ticket = None
        for _ in range(10):
            candidat = generer_code_ticket()
            if bdd.scalar(select(Commande.id).where(Commande.code_ticket == candidat)) is None:
                code_ticket = candidat
                break
        if code_ticket is None:
            raise HTTPException(
                status.HTTP_503_SERVICE_UNAVAILABLE, "Impossible de générer un ticket unique."
            )

        commande = Commande(
            code_ticket=code_ticket,
            etudiant_id=etudiant_id,
            universite_id=universite_id,
            type_commande=type_commande,
            date_service=date_service,
            montant_total=prix_total,
            remise_parrainage=remise,
            est_cadeau=cadeau,
            destinataire_id=dest_id,
            destinataire_nom=dest_nom,
            destinataire_contact=dest_contact,
            message_cadeau=msg_cadeau,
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
                    prix_unitaire=plat.prix_final,
                )
            )

        paiement = simuler_paiement(commande.id, etudiant_id, prix_total, operateur)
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
        service_notification.creer_notification(
            bdd,
            etudiant_id,
            "TICKET_PRET",
            "Votre ticket est prêt",
            f"Le paiement est confirmé. Présentez le ticket {commande.code_ticket} à la cantine.",
            "/etudiant/tickets",
        )
        service_notification.creer_notification(
            bdd,
            personnel_id,
            "NOUVELLE_COMMANDE",
            "Nouvelle commande payée",
            (
                f"Une commande de {prix_total} FCFA (ticket {commande.code_ticket}) "
                "attend d'être remise. Ce montant est en attente de validation dans votre solde."
            ),
            "/cantine/liste-attente",
        )
        if dest_id is not None:
            service_notification.creer_notification(
                bdd,
                dest_id,
                "TICKET_OFFERT",
                "Un ticket vous a été offert",
                f"Le paiement est confirmé. Votre ticket {commande.code_ticket} est disponible.",
                "/etudiant/tickets",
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
    est_cadeau: bool = False,
    alias_destinataire: str | None = None,
    destinataire_nom: str | None = None,
    destinataire_contact: str | None = None,
    message_cadeau: str | None = None,
    utiliser_bonus: bool = False,
) -> tuple[Commande, dict[str, str]]:
    cadeau, dest_nom, dest_contact, msg_cadeau, dest_id = _preparer_cadeau(
        bdd,
        etudiant_id,
        est_cadeau,
        alias_destinataire,
        destinataire_nom,
        destinataire_contact,
        message_cadeau,
    )
    quantites: dict[int, int] = defaultdict(int)
    for plat_id, quantite in articles:
        quantites[plat_id] += quantite
    commande_id: int
    try:
        universite_id = _universite_etudiant_active(bdd, etudiant_id)
        liberer_reservations_expirees(bdd, configuration.delai_expiration_reservation_minutes)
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
        if any(plat.universite_id != universite_id for plat in plats):
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                "Tous les plats doivent appartenir à l'université de l'étudiant.",
            )
        date_service = plats[0].date_service
        verifier_date_commande(bdd, type_commande.value, date_service, universite_id)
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
                    status.HTTP_409_CONFLICT,
                    f"Stock insuffisant pour le plat « {plat.nom} ».",
                )
            if quantite > plat.max_par_personne:
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    f"Limite par personne dépassée pour « {plat.nom} ».",
                )
            prix_total += plat.prix_final * quantite

        remise = Decimal("0.00")
        if utiliser_bonus:
            etudiant = bdd.scalar(
                select(Utilisateur).where(Utilisateur.id == etudiant_id).with_for_update()
            )
            if etudiant is not None and (etudiant.bonus_parrainage or Decimal("0")) > 0:
                remise = min(etudiant.bonus_parrainage, max(Decimal("0"), prix_total - Decimal("100")))
                etudiant.bonus_parrainage -= remise
                prix_total -= remise

        if prix_total != prix_total.to_integral_value() or prix_total <= 0:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "Le montant de commande doit être un nombre entier positif.",
            )

        commande = Commande(
            code_ticket=None,
            etudiant_id=etudiant_id,
            universite_id=universite_id,
            type_commande=type_commande,
            date_service=date_service,
            montant_total=prix_total,
            remise_parrainage=remise,
            est_cadeau=cadeau,
            destinataire_id=dest_id,
            destinataire_nom=dest_nom,
            destinataire_contact=dest_contact,
            message_cadeau=msg_cadeau,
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
                    prix_unitaire=plat.prix_final,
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
        personnel = bdd.get(Utilisateur, personnel_id)
        if personnel is None or personnel.role != RoleUtilisateur.DAME_CANTINE:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Compte de cantine invalide.")
        if (
            personnel.universite_id is not None
            and personnel.universite_id != commande.universite_id
        ):
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Ce ticket appartient à une autre université.")
        if commande.statut_paiement != StatutPaiement.PAYE or commande.statut != StatutCommande.EN_ATTENTE:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "Ce ticket a déjà été utilisé ou n'est pas payé."
            )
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
            raise HTTPException(
                status.HTTP_403_FORBIDDEN, "Ce ticket ne relève pas de votre cantine."
            )
        portefeuille = depot_portefeuille.obtenir_par_personnel(bdd, personnel_id, verrouiller=True)
        if portefeuille is None or portefeuille.solde_en_attente < commande.montant_total:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "Le solde en attente ne permet pas cette validation."
            )
        commande.statut = StatutCommande.SERVI
        commande.valide_par = personnel_id
        commande.valide_le = _maintenant_utc()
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
        service_notification.creer_notification(
            bdd,
            commande.etudiant_id,
            "REPAS_SERVI",
            "Repas remis",
            f"Le ticket {commande.code_ticket} a été validé par la cantine.",
            "/etudiant/tickets",
        )
        service_notification.creer_notification(
            bdd,
            personnel_id,
            "SOLDE_CREDITE",
            "Solde crédité",
            (
                f"Le ticket {commande.code_ticket} a été validé. "
                f"{commande.montant_total} FCFA ont été ajoutés à votre solde disponible."
            ),
            "/cantine/solde",
        )
        if commande.destinataire_id is not None:
            service_notification.creer_notification(
                bdd,
                commande.destinataire_id,
                "REPAS_SERVI",
                "Repas remis",
                f"Le ticket offert {commande.code_ticket} a été validé par la cantine.",
                "/etudiant/tickets",
            )
        bdd.commit()
        bdd.refresh(commande)
        return commande
    except Exception:
        bdd.rollback()
        raise


def lister_file_attente(
    bdd: Session,
    personnel_id: int,
    limite: int = 100,
    apres_id: int | None = None,
    type_commande: TypeCommande | None = None,
    date_service: date | None = None,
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
    if type_commande is not None:
        requete = requete.where(Commande.type_commande == type_commande)
    if date_service is not None:
        requete = requete.where(Commande.date_service == date_service)
    if apres_id is not None:
        requete = requete.where(Commande.id > apres_id)
    return list(bdd.scalars(requete.order_by(Commande.date_service, Commande.id).limit(limite)))


def lister_historique_validations(
    bdd: Session, personnel_id: int, limite: int = 20
) -> list[Commande]:
    requete = (
        select(Commande)
        .join(ArticleCommande, ArticleCommande.commande_id == Commande.id)
        .join(Plat, Plat.id == ArticleCommande.plat_id)
        .where(
            Plat.cree_par == personnel_id,
            Commande.statut == StatutCommande.SERVI,
        )
        .distinct()
        .order_by(Commande.valide_le.desc(), Commande.id.desc())
        .limit(limite)
    )
    return list(bdd.scalars(requete))


def synthese_cantine(bdd: Session, personnel_id: int) -> dict[str, object]:
    commandes_attente = lister_file_attente(bdd, personnel_id, limite=500)
    ids_attente = [c.id for c in commandes_attente]
    par_plat: dict[int, dict[str, object]] = {}
    if ids_attente:
        lignes = bdd.execute(
            select(ArticleCommande.plat_id, Plat.nom, ArticleCommande.quantite, Commande.type_commande)
            .join(Plat, Plat.id == ArticleCommande.plat_id)
            .join(Commande, Commande.id == ArticleCommande.commande_id)
            .where(ArticleCommande.commande_id.in_(ids_attente))
        ).all()
        for plat_id, nom_plat, quantite, type_cmd in lignes:
            entree = par_plat.setdefault(
                plat_id,
                {"plat_id": plat_id, "nom_plat": nom_plat, "total": 0, "j1": 0, "jour_j": 0},
            )
            entree["total"] = int(entree["total"]) + quantite
            if type_cmd == TypeCommande.RESERVATION_J1:
                entree["j1"] = int(entree["j1"]) + quantite
            else:
                entree["jour_j"] = int(entree["jour_j"]) + quantite

    nb_j1 = sum(1 for c in commandes_attente if c.type_commande == TypeCommande.RESERVATION_J1)
    nb_jour_j = len(commandes_attente) - nb_j1
    aujourd_hui = date.today()
    servies_aujourd_hui = list(
        bdd.scalars(
            select(Commande)
            .join(ArticleCommande, ArticleCommande.commande_id == Commande.id)
            .join(Plat, Plat.id == ArticleCommande.plat_id)
            .where(
                Plat.cree_par == personnel_id,
                Commande.statut == StatutCommande.SERVI,
                Commande.date_service == aujourd_hui,
            )
            .distinct()
        )
    )
    recette_jour = sum((c.montant_total for c in servies_aujourd_hui), Decimal("0.00"))
    return {
        "total_en_attente": len(commandes_attente),
        "reservations_j1": nb_j1,
        "achats_jour_j": nb_jour_j,
        "servies_aujourd_hui": len(servies_aujourd_hui),
        "recette_jour": str(recette_jour),
        "plats_a_preparer": sorted(par_plat.values(), key=lambda x: int(x["total"]), reverse=True),
    }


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
