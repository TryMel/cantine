from datetime import date
from decimal import Decimal

import pytest
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.modeles.categorie import Categorie
from app.modeles.commande import Commande, StatutCommande, TypeCommande
from app.modeles.paiement import Paiement, StatutTransaction
from app.modeles.parametre import ParametreSysteme
from app.modeles.plat import Plat
from app.modeles.portefeuille import (
    PortefeuilleCantine,
    TransactionPortefeuille,
    TypeTransaction,
)
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur
from app.modeles.notification import NotificationUtilisateur
from app.services.service_commande import creer_commande_payee, valider_ticket


def preparer_donnees(fabrique: sessionmaker[Session], stock: int = 2) -> tuple[int, int, int]:
    with fabrique.begin() as bdd:
        categorie = Categorie(nom="Plats")
        dame = Utilisateur(
            nom_complet="Dame",
            email="dame@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.DAME_CANTINE,
        )
        etudiant = Utilisateur(
            nom_complet="Étudiant",
            email="etudiant@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.ETUDIANT,
        )
        bdd.add_all([categorie, dame, etudiant])
        bdd.flush()
        plat = Plat(
            cree_par=dame.id,
            categorie_id=categorie.id,
            nom="Riz",
            prix=Decimal("1250.00"),
            date_service=date.today(),
            quantite_totale=stock,
            quantite_restante=stock,
        )
        portefeuille = PortefeuilleCantine(personnel_id=dame.id)
        bdd.add_all([plat, portefeuille])
        bdd.flush()
        return dame.id, etudiant.id, plat.id


def test_paiement_decremente_stock_et_credite_solde_en_attente(
    fabrique_session: sessionmaker[Session],
) -> None:
    dame_id, etudiant_id, plat_id = preparer_donnees(fabrique_session)

    with fabrique_session() as bdd:
        commande = creer_commande_payee(
            bdd, etudiant_id, TypeCommande.ACHAT_DIRECT_JOUR_J, [(plat_id, 1)], "SIMULATION"
        )
        code_ticket = commande.code_ticket

    with fabrique_session() as bdd:
        plat = bdd.get(Plat, plat_id)
        portefeuille = bdd.query(PortefeuilleCantine).filter_by(personnel_id=dame_id).one()
        commande = bdd.query(Commande).one()
        paiement = bdd.query(Paiement).one()
        assert plat is not None and plat.quantite_restante == 1
        assert portefeuille.solde_en_attente == Decimal("1250.00")
        assert commande.statut == StatutCommande.EN_ATTENTE
        assert commande.statut_paiement.value == "PAYE"
        assert paiement.statut == StatutTransaction.REUSSI
        assert paiement.reference_operateur.startswith("SIM-")
        assert code_ticket.startswith("CANT-")
        notifications = list(
            bdd.scalars(
                select(NotificationUtilisateur).where(
                    NotificationUtilisateur.utilisateur_id.in_([dame_id, etudiant_id])
                )
            )
        )
        assert {notification.type_notification for notification in notifications} == {
            "NOUVELLE_COMMANDE",
            "TICKET_PRET",
        }
        notification_solde = next(
            notification
            for notification in notifications
            if notification.type_notification == "NOUVELLE_COMMANDE"
        )
        assert "1250.00 FCFA" in notification_solde.message
        assert "en attente de validation" in notification_solde.message


def test_validation_ticket_transfere_le_montant_une_seule_fois(
    fabrique_session: sessionmaker[Session],
) -> None:
    dame_id, etudiant_id, plat_id = preparer_donnees(fabrique_session)
    with fabrique_session() as bdd:
        commande = creer_commande_payee(
            bdd, etudiant_id, TypeCommande.ACHAT_DIRECT_JOUR_J, [(plat_id, 1)], "SIMULATION"
        )
        code_ticket = commande.code_ticket
        commande_validee = valider_ticket(bdd, code_ticket, dame_id)
        assert commande_validee.statut == StatutCommande.SERVI

    with fabrique_session() as bdd:
        portefeuille = bdd.query(PortefeuilleCantine).filter_by(personnel_id=dame_id).one()
        assert portefeuille.solde_en_attente == Decimal("0.00")
        assert portefeuille.solde_valide == Decimal("1250.00")
        assert bdd.query(TransactionPortefeuille).count() == 2
        assert bdd.query(NotificationUtilisateur).filter_by(
            utilisateur_id=etudiant_id, type_notification="REPAS_SERVI"
        ).count() == 1
        notification_solde = bdd.query(NotificationUtilisateur).filter_by(
            utilisateur_id=dame_id, type_notification="SOLDE_CREDITE"
        ).one()
        assert "1250.00 FCFA" in notification_solde.message
        assert "solde disponible" in notification_solde.message
        with pytest.raises(HTTPException) as erreur:
            valider_ticket(bdd, code_ticket, dame_id)
        assert erreur.value.status_code == 409


def test_stock_insuffisant_n_enregistre_aucune_commande(
    fabrique_session: sessionmaker[Session],
) -> None:
    _, etudiant_id, plat_id = preparer_donnees(fabrique_session, stock=1)
    with fabrique_session() as bdd:
        with pytest.raises(HTTPException) as erreur:
            creer_commande_payee(
                bdd, etudiant_id, TypeCommande.ACHAT_DIRECT_JOUR_J, [(plat_id, 2)], "SIMULATION"
            )
        assert erreur.value.status_code == 409

    with fabrique_session() as bdd:
        assert bdd.query(Plat).one().quantite_restante == 1
        assert bdd.query(Commande).count() == 0
        assert bdd.query(Paiement).count() == 0


def test_achat_direct_refuse_si_desactive_par_administration(
    fabrique_session: sessionmaker[Session],
) -> None:
    _, etudiant_id, plat_id = preparer_donnees(fabrique_session)
    with fabrique_session.begin() as bdd:
        bdd.add(ParametreSysteme(cle="ACHATS_DIRECTS_ACTIFS", valeur="false"))

    with fabrique_session() as bdd:
        with pytest.raises(HTTPException) as erreur:
            creer_commande_payee(
                bdd, etudiant_id, TypeCommande.ACHAT_DIRECT_JOUR_J, [(plat_id, 1)], "SIMULATION"
            )
        assert erreur.value.status_code == 403

    with fabrique_session() as bdd:
        assert bdd.query(Plat).one().quantite_restante == 2
        assert bdd.query(Commande).count() == 0
