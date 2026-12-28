import base64
import asyncio
import hashlib
import hmac
from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.modeles.categorie import Categorie
from app.modeles.commande import (
    ArticleCommande,
    Commande,
    StatutCommande,
    StatutPaiement,
    TypeCommande,
)
from app.modeles.paiement import OperateurPaiement, Paiement, StatutTransaction
from app.modeles.notification import NotificationUtilisateur
from app.modeles.plat import Plat
from app.modeles.portefeuille import PortefeuilleCantine, TransactionPortefeuille
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur
from app.services.service_paiement import traiter_evenement_djamo
from app.services import service_paiement


def _preparer_commande_en_paiement(
    fabrique: sessionmaker[Session],
) -> tuple[int, int, int]:
    with fabrique.begin() as bdd:
        categorie = Categorie(nom="Plats Djamo")
        dame = Utilisateur(
            nom_complet="Dame Djamo",
            email="dame-djamo@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.DAME_CANTINE,
        )
        etudiant = Utilisateur(
            nom_complet="Étudiant Djamo",
            email="etudiant-djamo@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.ETUDIANT,
        )
        bdd.add_all([categorie, dame, etudiant])
        bdd.flush()
        plat = Plat(
            cree_par=dame.id,
            categorie_id=categorie.id,
            nom="Riz Djamo",
            description="Plat du jour",
            prix=Decimal("1250"),
            date_service=date.today(),
            quantite_totale=2,
            quantite_restante=2,
            quantite_reservee=1,
        )
        commande = Commande(
            code_ticket=None,
            etudiant_id=etudiant.id,
            type_commande=TypeCommande.ACHAT_DIRECT_JOUR_J,
            date_service=date.today(),
            montant_total=Decimal("1250"),
            statut_paiement=StatutPaiement.NON_PAYE,
            statut=StatutCommande.ATTENTE_PAIEMENT,
        )
        bdd.add_all([plat, commande, PortefeuilleCantine(personnel_id=dame.id)])
        bdd.flush()
        bdd.add(
            ArticleCommande(
                commande_id=commande.id,
                plat_id=plat.id,
                quantite=1,
                prix_unitaire=Decimal("1250"),
            )
        )
        bdd.add(
            Paiement(
                commande_id=commande.id,
                etudiant_id=etudiant.id,
                montant=1250,
                operateur=OperateurPaiement.DJAMO.value,
                reference_operateur="charge-test-1",
                reference_externe="CANT-test-1",
                id_charge_djamo="charge-test-1",
                statut=StatutTransaction.EN_COURS,
                statut_djamo="due",
            )
        )
        return dame.id, plat.id, commande.id


def test_webhook_paye_est_idempotent_et_genere_un_ticket(
    fabrique_session: sessionmaker[Session],
) -> None:
    dame_id, plat_id, commande_id = _preparer_commande_en_paiement(fabrique_session)
    evenement = {
        "id": "charge-test-1",
        "externalId": "CANT-test-1",
        "status": "paid",
        "amount": 1250,
        "paid": 1250,
        "currency": "XOF",
    }

    with fabrique_session() as bdd:
        assert traiter_evenement_djamo(bdd, evenement) == "paid"
        assert traiter_evenement_djamo(bdd, evenement) == "paid"

    with fabrique_session() as bdd:
        plat = bdd.get(Plat, plat_id)
        commande = bdd.get(Commande, commande_id)
        paiement = bdd.scalar(select(Paiement).where(Paiement.commande_id == commande_id))
        portefeuille = bdd.scalar(
            select(PortefeuilleCantine).where(PortefeuilleCantine.personnel_id == dame_id)
        )
        transactions = list(bdd.scalars(select(TransactionPortefeuille)))
        notification_solde = bdd.scalar(
            select(NotificationUtilisateur).where(
                NotificationUtilisateur.utilisateur_id == dame_id,
                NotificationUtilisateur.type_notification == "NOUVELLE_COMMANDE",
            )
        )
        assert plat is not None and plat.quantite_restante == 1 and plat.quantite_reservee == 0
        assert commande is not None and commande.statut == StatutCommande.EN_ATTENTE
        assert commande.code_ticket and commande.code_ticket.startswith("CANT-")
        assert commande.statut_paiement == StatutPaiement.PAYE
        assert paiement is not None and paiement.statut == StatutTransaction.REUSSI
        assert portefeuille is not None and portefeuille.solde_en_attente == Decimal("1250")
        assert len(transactions) == 1
        assert notification_solde is not None
        assert "1250 FCFA" in notification_solde.message
        assert "en attente de validation dans votre solde" in notification_solde.message


def test_menu_public_ne_revele_aucune_donnee_interne(
    fabrique_session: sessionmaker[Session], client
) -> None:
    with fabrique_session.begin() as bdd:
        categorie = Categorie(nom="Public")
        dame = Utilisateur(
            nom_complet="Dame Menu",
            email="dame-menu@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.DAME_CANTINE,
        )
        bdd.add_all([categorie, dame])
        bdd.flush()
        bdd.add(
            Plat(
                cree_par=dame.id,
                categorie_id=categorie.id,
                nom="Plat visible",
                prix=Decimal("1000"),
                date_service=date.today(),
                quantite_totale=2,
                quantite_restante=2,
                quantite_reservee=1,
            )
        )

    reponse = client.get("/api/v1/public/menu")
    assert reponse.status_code == 200
    plats = reponse.json()
    assert len(plats) == 1
    assert plats[0]["nom"] == "Plat visible"
    assert plats[0]["quantite_restante"] == 1
    assert "cree_par" not in plats[0]


def test_webhook_refuse_une_signature_absente_ou_invalide(client) -> None:
    reponse = client.post(
        "/api/v1/webhooks/djamo",
        headers={"x-djamo-hmac-sha256": "signature-invalide"},
        json={"topic": "charge/events", "data": {"status": "paid"}},
    )
    assert reponse.status_code == 401


def test_signature_webhook_hmac_sha256(monkeypatch) -> None:
    from pydantic import SecretStr

    from app.noyau.configuration import configuration
    from app.services.service_djamo import verifier_signature_webhook

    corps = b'{"topic":"charge/events"}'
    secret = "secret-de-test"
    digest = hmac.new(secret.encode(), corps, hashlib.sha256).digest()
    signature = base64.b64encode(digest).decode()
    monkeypatch.setattr(configuration, "djamo_webhook_secret", SecretStr(secret))

    assert verifier_signature_webhook(corps, signature)
    assert not verifier_signature_webhook(corps, f"{signature}x")


def test_initialisation_djamo_enregistre_charge_sans_consumer_le_stock(
    fabrique_session: sessionmaker[Session], monkeypatch
) -> None:
    with fabrique_session.begin() as bdd:
        categorie = Categorie(nom="Initialisation")
        dame = Utilisateur(
            nom_complet="Dame initiation",
            email="dame-initiation@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.DAME_CANTINE,
        )
        etudiant = Utilisateur(
            nom_complet="Étudiant initiation",
            email="etudiant-initiation@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.ETUDIANT,
        )
        bdd.add_all([categorie, dame, etudiant])
        bdd.flush()
        plat = Plat(
            cree_par=dame.id,
            categorie_id=categorie.id,
            nom="Plat à réserver",
            prix=Decimal("1250"),
            date_service=date.today(),
            quantite_totale=2,
            quantite_restante=2,
            quantite_reservee=1,
        )
        commande = Commande(
            code_ticket=None,
            etudiant_id=etudiant.id,
            type_commande=TypeCommande.ACHAT_DIRECT_JOUR_J,
            date_service=date.today(),
            montant_total=Decimal("1250"),
            statut_paiement=StatutPaiement.NON_PAYE,
            statut=StatutCommande.ATTENTE_PAIEMENT,
        )
        bdd.add_all([plat, commande])
        bdd.flush()
        bdd.add(
            ArticleCommande(
                commande_id=commande.id,
                plat_id=plat.id,
                quantite=1,
                prix_unitaire=Decimal("1250"),
            )
        )
        commande_id = commande.id
        etudiant_id = etudiant.id
        plat_id = plat.id

    async def fausse_charge(**_parametres):
        return {
            "id": "charge-creee",
            "paymentUrl": "https://paiement.example.test/charge",
            "status": "due",
        }

    monkeypatch.setattr(service_paiement, "creer_charge_djamo", fausse_charge)
    with fabrique_session() as bdd:
        resultat = asyncio.run(
            service_paiement.initier_paiement_djamo(bdd, etudiant_id, commande_id)
        )
        assert resultat["id_charge"] == "charge-creee"

    with fabrique_session() as bdd:
        paiement = bdd.scalar(select(Paiement).where(Paiement.commande_id == commande_id))
        plat = bdd.get(Plat, plat_id)
        assert paiement is not None
        assert paiement.statut_djamo == "due"
        assert paiement.url_paiement == "https://paiement.example.test/charge"
        assert plat is not None and plat.quantite_restante == 2 and plat.quantite_reservee == 1


def test_endpoint_initier_cree_une_commande_et_renvoie_la_charge(
    fabrique_session: sessionmaker[Session], client, monkeypatch
) -> None:
    with fabrique_session.begin() as bdd:
        categorie = Categorie(nom="Endpoint Djamo")
        dame = Utilisateur(
            nom_complet="Dame endpoint",
            email="dame-endpoint@example.com",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.DAME_CANTINE,
        )
        bdd.add_all([categorie, dame])
        bdd.flush()
        plat = Plat(
            cree_par=dame.id,
            categorie_id=categorie.id,
            nom="Plat endpoint",
            prix=Decimal("1250"),
            date_service=date.today(),
            quantite_totale=2,
            quantite_restante=2,
        )
        bdd.add(plat)
        bdd.flush()
        plat_id = plat.id

    inscription = client.post(
        "/api/v1/auth/inscription",
        json={
            "nom_complet": "Étudiant endpoint",
            "email": "etudiant-endpoint@example.com",
            "matricule_etudiant": "ETU-DJAMO",
            "mot_de_passe": "MotDePasseRobuste123",
        },
    )
    assert inscription.status_code == 201
    connexion = client.post(
        "/api/v1/auth/connexion",
        json={"matricule_etudiant": "ETU-DJAMO"},
    )
    jeton = connexion.json()["jeton_acces"]

    async def fausse_charge(**_parametres):
        return {
            "id": "charge-endpoint",
            "paymentUrl": "https://paiement.example.test/charge",
            "status": "due",
        }

    monkeypatch.setattr(service_paiement, "creer_charge_djamo", fausse_charge)
    reponse = client.post(
        "/api/v1/paiements/initier",
        headers={"Authorization": f"Bearer {jeton}"},
        json={
            "type_commande": "ACHAT_DIRECT_JOUR_J",
            "operateur": "DJAMO",
            "articles": [{"plat_id": plat_id, "quantite": 1}],
        },
    )
    assert reponse.status_code == 201
    assert reponse.json()["id_charge"] == "charge-endpoint"
    assert reponse.json()["url_paiement"] == "https://paiement.example.test/charge"
