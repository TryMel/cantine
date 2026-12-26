import asyncio
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.depots import depot_plat
from app.modeles.categorie import Categorie
from app.modeles.commande import (
    ArticleCommande,
    Commande,
    StatutCommande,
    StatutPaiement,
    TypeCommande,
)
from app.modeles.paiement import OperateurPaiement, Paiement, StatutTransaction
from app.modeles.plat import Plat
from app.modeles.portefeuille import PortefeuilleCantine
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur
from app.services import service_paiement
from app.services.service_commande import synthese_cantine
from app.services.service_paiement import liberer_reservations_expirees


def _creer_base(fabrique: sessionmaker[Session]):
    with fabrique.begin() as bdd:
        cat = Categorie(nom="Spécialités")
        admin = Utilisateur(
            nom_complet="Admin",
            email="admin-v2@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.ADMIN,
        )
        dame = Utilisateur(
            nom_complet="Dame V2",
            email="dame-v2@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.DAME_CANTINE,
        )
        etudiant = Utilisateur(
            nom_complet="Etudiant V2",
            email="etudiant-v2@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.ETUDIANT,
        )
        bdd.add_all([cat, admin, dame, etudiant])
        bdd.flush()
        bdd.add(PortefeuilleCantine(personnel_id=dame.id, solde_en_attente=Decimal("1500.00")))
        plat = Plat(
            cree_par=dame.id,
            categorie_id=cat.id,
            nom="Attiéké Poisson",
            prix=Decimal("1500.00"),
            date_service=date.today(),
            quantite_totale=5,
            quantite_restante=4,
            quantite_reservee=0,
        )
        bdd.add(plat)
        bdd.flush()
        return admin.id, dame.id, etudiant.id, plat.id


def test_lister_disponibles_exclut_stock_entierement_reserve(
    fabrique_session: sessionmaker[Session],
) -> None:
    _, dame_id, _, _ = _creer_base(fabrique_session)
    with fabrique_session.begin() as bdd:
        plat = bdd.scalar(select(Plat).where(Plat.cree_par == dame_id))
        assert plat is not None
        plat.quantite_restante = 2
        plat.quantite_reservee = 2

    with fabrique_session() as bdd:
        assert depot_plat.lister_disponibles(bdd, date.today()) == []


def test_remboursement_en_attente_restitue_stock_et_annule(
    fabrique_session: sessionmaker[Session], monkeypatch
) -> None:
    admin_id, dame_id, etudiant_id, plat_id = _creer_base(fabrique_session)
    with fabrique_session.begin() as bdd:
        commande = Commande(
            code_ticket="CANT-REMB1",
            etudiant_id=etudiant_id,
            type_commande=TypeCommande.ACHAT_DIRECT_JOUR_J,
            date_service=date.today(),
            montant_total=Decimal("1500.00"),
            statut_paiement=StatutPaiement.PAYE,
            statut=StatutCommande.EN_ATTENTE,
        )
        bdd.add(commande)
        bdd.flush()
        bdd.add(
            ArticleCommande(
                commande_id=commande.id,
                plat_id=plat_id,
                quantite=1,
                prix_unitaire=Decimal("1500.00"),
            )
        )
        paiement = Paiement(
            commande_id=commande.id,
            etudiant_id=etudiant_id,
            montant=1500,
            operateur=OperateurPaiement.DJAMO.value,
            reference_operateur="charge-remb-1",
            reference_externe="CANT-remb-1",
            id_charge_djamo="charge-remb-1",
            statut=StatutTransaction.REUSSI,
            statut_djamo="paid",
        )
        bdd.add(paiement)
        bdd.flush()
        paiement_id = paiement.id
        commande_id = commande.id

    async def faux_remboursement(_id_charge: str, _montant=None):
        return {"status": "refunded"}

    monkeypatch.setattr(service_paiement, "rembourser_charge_djamo", faux_remboursement)
    with fabrique_session() as bdd:
        res = asyncio.run(service_paiement.rembourser_paiement_djamo(bdd, paiement_id, admin_id))
        assert res["statut"] == "refunded"

    with fabrique_session() as bdd:
        plat = bdd.get(Plat, plat_id)
        commande = bdd.get(Commande, commande_id)
        portefeuille = bdd.scalar(
            select(PortefeuilleCantine).where(PortefeuilleCantine.personnel_id == dame_id)
        )
        assert plat is not None and plat.quantite_restante == 5
        assert commande is not None and commande.statut == StatutCommande.ANNULE
        assert commande.statut_paiement == StatutPaiement.REMBOURSE
        assert portefeuille is not None and portefeuille.solde_en_attente == Decimal("0.00")


def test_liberation_reservations_expirees(fabrique_session: sessionmaker[Session]) -> None:
    _, _, etudiant_id, plat_id = _creer_base(fabrique_session)
    with fabrique_session.begin() as bdd:
        plat = bdd.get(Plat, plat_id)
        assert plat is not None
        plat.quantite_reservee = 2
        commande = Commande(
            code_ticket=None,
            etudiant_id=etudiant_id,
            type_commande=TypeCommande.ACHAT_DIRECT_JOUR_J,
            date_service=date.today(),
            montant_total=Decimal("3000.00"),
            statut_paiement=StatutPaiement.NON_PAYE,
            statut=StatutCommande.ATTENTE_PAIEMENT,
            cree_le=datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=90),
        )
        bdd.add(commande)
        bdd.flush()
        bdd.add(
            ArticleCommande(
                commande_id=commande.id,
                plat_id=plat_id,
                quantite=2,
                prix_unitaire=Decimal("1500.00"),
            )
        )
        bdd.add(
            Paiement(
                commande_id=commande.id,
                etudiant_id=etudiant_id,
                montant=3000,
                operateur=OperateurPaiement.DJAMO.value,
                reference_operateur="charge-exp-1",
                reference_externe="CANT-exp-1",
                statut=StatutTransaction.EN_COURS,
                statut_djamo="due",
            )
        )
        commande_id = commande.id

    with fabrique_session() as bdd:
        assert liberer_reservations_expirees(bdd, delai_minutes=60) == 1

    with fabrique_session() as bdd:
        plat = bdd.get(Plat, plat_id)
        commande = bdd.get(Commande, commande_id)
        assert plat is not None and plat.quantite_reservee == 0
        assert commande is not None and commande.statut == StatutCommande.ANNULE


def test_synthese_cantine_et_config_publique(
    fabrique_session: sessionmaker[Session], client
) -> None:
    _, dame_id, etudiant_id, plat_id = _creer_base(fabrique_session)
    with fabrique_session.begin() as bdd:
        commande = Commande(
            code_ticket="CANT-SYN1",
            etudiant_id=etudiant_id,
            type_commande=TypeCommande.ACHAT_DIRECT_JOUR_J,
            date_service=date.today(),
            montant_total=Decimal("1500.00"),
            statut_paiement=StatutPaiement.PAYE,
            statut=StatutCommande.EN_ATTENTE,
        )
        bdd.add(commande)
        bdd.flush()
        bdd.add(
            ArticleCommande(
                commande_id=commande.id,
                plat_id=plat_id,
                quantite=1,
                prix_unitaire=Decimal("1500.00"),
            )
        )

    with fabrique_session() as bdd:
        synthese = synthese_cantine(bdd, dame_id)
        assert synthese["total_en_attente"] == 1
        assert synthese["achats_jour_j"] == 1
        assert synthese["plats_a_preparer"][0]["nom_plat"] == "Attiéké Poisson"

    reponse = client.get("/api/v1/public/config")
    assert reponse.status_code == 200
    donnees = reponse.json()
    assert "heure_limite_reservation" in donnees
    assert "achats_directs_actifs" in donnees
