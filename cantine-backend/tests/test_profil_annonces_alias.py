import asyncio
from datetime import date
from decimal import Decimal

from sqlalchemy.orm import Session, sessionmaker

from app.modeles.categorie import Categorie
from app.modeles.commande import Commande, TypeCommande
from app.modeles.paiement import OperateurPaiement, Paiement, StatutTransaction
from app.modeles.plat import Plat
from app.modeles.utilisateur import (
    ProfilEtudiant,
    RoleUtilisateur,
    Utilisateur,
)
from app.noyau.securite import hacher_mot_de_passe
from app.services import service_commande
from app.services.service_commande import creer_commande_djamo, lister_commandes_etudiant
from app.services.service_paiement import traiter_evenement_djamo


def inscrire_etudiant(client, nom: str, matricule: str) -> dict[str, object]:
    inscription = client.post(
        "/api/v1/auth/inscription",
        json={"nom_complet": nom, "matricule_etudiant": matricule},
    )
    assert inscription.status_code == 201, inscription.text
    connexion = client.post(
        "/api/v1/auth/connexion",
        json={"matricule_etudiant": matricule},
    )
    assert connexion.status_code == 200, connexion.text
    return {
        "id": inscription.json()["id"],
        "entetes": {"Authorization": f"Bearer {connexion.json()['jeton_acces']}"},
    }


def test_options_profil_etudiant_sont_proposees_par_la_plateforme(client) -> None:
    reponse = client.get("/api/v1/public/options-etudiant")

    assert reponse.status_code == 200
    options = reponse.json()
    assert options["niveaux"]
    assert options["filieres_par_niveau"]["Licence 1"]
    assert "Végétarien" in options["preferences_alimentaires"]
    assert "Arachide" in options["allergies"]
    assert "O+" in options["groupes_sanguins"]


def test_alias_de_recuperation_est_unique_et_groupe_sanguin_est_enregistre(client) -> None:
    etudiant_a = inscrire_etudiant(client, "Étudiante Alpha", "ALIAS-A")
    etudiant_b = inscrire_etudiant(client, "Étudiant Beta", "ALIAS-B")

    profil_a = client.put(
        "/api/v1/compte/moi",
        headers=etudiant_a["entetes"],
        json={
            "profil_etudiant": {
                "alias_recuperation": "AwaRepas",
                "groupe_sanguin": "O+",
            }
        },
    )
    doublon = client.put(
        "/api/v1/compte/moi",
        headers=etudiant_b["entetes"],
        json={"profil_etudiant": {"alias_recuperation": "AWAREPAS"}},
    )

    assert profil_a.status_code == 200, profil_a.text
    assert profil_a.json()["profil_etudiant"]["alias_recuperation"] == "AWAREPAS"
    assert profil_a.json()["profil_etudiant"]["groupe_sanguin"] == "O+"
    assert doublon.status_code == 409


def test_annonces_sont_creees_par_admin_et_publiees_aux_etudiants(
    client, fabrique_session: sessionmaker[Session]
) -> None:
    etudiant = inscrire_etudiant(client, "Étudiant Lecteur", "ANNONCE-A")
    with fabrique_session.begin() as bdd:
        admin = Utilisateur(
            nom_complet="Admin Plateforme",
            email="admin-annonces@example.test",
            mot_de_passe_hash=hacher_mot_de_passe("MotDePasseAdmin123"),
            role=RoleUtilisateur.ADMIN,
        )
        bdd.add(admin)

    connexion_admin = client.post(
        "/api/v1/auth/connexion",
        json={
            "email": "admin-annonces@example.test",
            "mot_de_passe": "MotDePasseAdmin123",
        },
    )
    entetes_admin = {
        "Authorization": f"Bearer {connexion_admin.json()['jeton_acces']}"
    }
    creation = client.post(
        "/api/v1/admin/annonces",
        headers=entetes_admin,
        json={"titre": "Information plateforme", "contenu": "Le service ouvre lundi."},
    )
    annonce_etudiante = client.get("/api/v1/public/annonces")
    tentative_etudiante = client.post(
        "/api/v1/admin/annonces",
        headers=etudiant["entetes"],
        json={"titre": "Annonce interdite", "contenu": "Texte"},
    )

    assert connexion_admin.status_code == 200
    assert creation.status_code == 201, creation.text
    assert annonce_etudiante.status_code == 200
    assert [item["titre"] for item in annonce_etudiante.json()] == [
        "Information plateforme"
    ]
    assert tentative_etudiante.status_code == 403

    desactivation = client.patch(
        f"/api/v1/admin/annonces/{creation.json()['id']}/statut",
        headers=entetes_admin,
        json={"est_active": False},
    )
    assert desactivation.status_code == 200
    assert client.get("/api/v1/public/annonces").json() == []


def preparer_commande_alias(
    fabrique: sessionmaker[Session],
) -> tuple[int, int, int]:
    with fabrique.begin() as bdd:
        categorie = Categorie(nom="Plats alias")
        dame = Utilisateur(
            nom_complet="Cantine alias",
            email="cantine-alias@example.test",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.DAME_CANTINE,
        )
        payeur = Utilisateur(
            nom_complet="Étudiant payeur",
            email="payeur-alias@example.test",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.ETUDIANT,
        )
        destinataire = Utilisateur(
            nom_complet="Étudiante destinataire",
            email="destinataire-alias@example.test",
            mot_de_passe_hash="hash",
            role=RoleUtilisateur.ETUDIANT,
        )
        bdd.add_all([categorie, dame, payeur, destinataire])
        bdd.flush()
        bdd.add(ProfilEtudiant(utilisateur_id=destinataire.id, alias_recuperation="AMIE01"))
        plat = Plat(
            cree_par=dame.id,
            categorie_id=categorie.id,
            nom="Riz offert",
            prix=Decimal("1000.00"),
            date_service=date.today(),
            quantite_totale=4,
            quantite_restante=4,
        )
        bdd.add(plat)
        bdd.flush()
        return payeur.id, destinataire.id, plat.id


def test_ticket_offert_par_alias_n_est_recuperable_qu_apres_paiement(
    fabrique_session: sessionmaker[Session], monkeypatch
) -> None:
    payeur_id, destinataire_id, plat_id = preparer_commande_alias(fabrique_session)

    async def paiement_a_initialiser(bdd, etudiant_id: int, commande_id: int):
        return {
            "url_paiement": "https://paiement.test",
            "reference": "REF-ALIAS",
            "id_charge": "CHARGE-ALIAS",
        }

    monkeypatch.setattr(
        service_commande, "initier_paiement_djamo", paiement_a_initialiser
    )
    with fabrique_session() as bdd:
        commande_en_attente, _ = asyncio.run(
            creer_commande_djamo(
                bdd,
                payeur_id,
                TypeCommande.ACHAT_DIRECT_JOUR_J,
                [(plat_id, 1)],
                alias_destinataire="amie01",
            )
        )
        commande_en_attente_id = commande_en_attente.id
        assert commande_en_attente.code_ticket is None

    with fabrique_session() as bdd:
        assert lister_commandes_etudiant(bdd, destinataire_id) == []
        commande = bdd.get(Commande, commande_en_attente_id)
        assert commande is not None
        bdd.add(
            Paiement(
                commande_id=commande.id,
                etudiant_id=payeur_id,
                montant=1000,
                operateur=OperateurPaiement.DJAMO.value,
                reference_operateur="CHARGE-ALIAS-01",
                reference_externe="REF-ALIAS-01",
                id_charge_djamo="CHARGE-ALIAS-01",
                statut=StatutTransaction.EN_COURS,
                statut_djamo="due",
            )
        )
        bdd.commit()

    with fabrique_session() as bdd:
        evenement = {
            "id": "CHARGE-ALIAS-01",
            "externalId": "REF-ALIAS-01",
            "status": "paid",
            "amount": 1000,
            "paid": 1000,
            "currency": "XOF",
        }
        assert traiter_evenement_djamo(bdd, evenement) == "paid"
        assert traiter_evenement_djamo(bdd, evenement) == "paid"

    with fabrique_session() as bdd:
        tickets_recus = lister_commandes_etudiant(bdd, destinataire_id)
        ticket_recu = bdd.get(Commande, commande_en_attente_id)
        assert [commande.id for commande in tickets_recus] == [commande_en_attente_id]
        assert ticket_recu is not None and ticket_recu.code_ticket is not None
        assert ticket_recu.destinataire_id == destinataire_id

