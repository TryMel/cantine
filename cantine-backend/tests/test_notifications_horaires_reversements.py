from datetime import date, time, timedelta
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.modeles.demande_reversement import DemandeReversement
from app.modeles.categorie import Categorie
from app.modeles.horaire_service import HoraireServiceCantine
from app.modeles.notification import NotificationUtilisateur
from app.modeles.plat import Plat
from app.modeles.portefeuille import PortefeuilleCantine
from app.modeles.utilisateur import ProfilCantine, RoleUtilisateur, Utilisateur
from app.noyau.securite import hacher_mot_de_passe


def _inscrire_etudiant(client, nom: str, matricule: str) -> dict[str, str]:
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
        "id": str(inscription.json()["id"]),
        "authorization": f"Bearer {connexion.json()['jeton_acces']}",
    }


def _inscrire_cantine(client) -> dict[str, object]:
    reponse = client.post(
        "/api/v1/auth/inscription-cantine",
        json={
            "nom_etablissement": "Université Test",
            "code_cantine": "TEST-FOOD",
            "nom_complet": "Responsable Test",
            "telephone": "0700000088",
        },
    )
    assert reponse.status_code == 201, reponse.text
    return reponse.json()


def test_notifications_isolees_par_utilisateur(client, fabrique_session) -> None:
    compte_a = _inscrire_etudiant(client, "Étudiant Alpha", "ALP12")
    compte_b = _inscrire_etudiant(client, "Étudiant Beta", "BET34")
    with fabrique_session.begin() as bdd:
        notification = NotificationUtilisateur(
            utilisateur_id=int(compte_a["id"]),
            type_notification="TEST",
            titre="Notification privée",
            message="Visible uniquement par son destinataire.",
        )
        bdd.add(notification)
        bdd.flush()
        notification_id = notification.id

    notifications_a = client.get(
        "/api/v1/notifications/",
        headers={"Authorization": compte_a["authorization"]},
    )
    notifications_b = client.get(
        "/api/v1/notifications/",
        headers={"Authorization": compte_b["authorization"]},
    )
    tentative_idor = client.patch(
        f"/api/v1/notifications/{notification_id}/lecture",
        headers={"Authorization": compte_b["authorization"]},
    )

    assert notifications_a.status_code == 200
    assert [item["titre"] for item in notifications_a.json()] == ["Notification privée"]
    assert notifications_b.status_code == 200
    assert notifications_b.json() == []
    assert tentative_idor.status_code == 404


def test_cantine_se_connecte_avec_son_matricule_sans_mot_de_passe(client) -> None:
    reponse = _inscrire_cantine(client)
    identifiant = reponse["utilisateur"]["identifiant_unique"]

    connexion = client.post(
        "/api/v1/auth/connexion",
        json={"identifiant_unique": identifiant.lower()},
    )
    code_marchand = client.post(
        "/api/v1/auth/connexion",
        json={"code_cantine": "TEST-FOOD"},
    )

    assert connexion.status_code == 200
    assert connexion.json()["utilisateur"]["role"] == "DAME_CANTINE"
    assert code_marchand.status_code == 401


def test_calendrier_horaires_cantine_persiste_et_reste_prive(client, fabrique_session) -> None:
    compte = _inscrire_cantine(client)
    identifiant = compte["utilisateur"]["identifiant_unique"]
    connexion = client.post(
        "/api/v1/auth/connexion",
        json={"identifiant_unique": identifiant},
    )
    entetes = {"Authorization": f"Bearer {connexion.json()['jeton_acces']}"}
    date_service = date.today() + timedelta(days=3)
    sauvegarde = client.put(
        "/api/v1/cantine/horaires/",
        headers=entetes,
        json={
            "date_service": date_service.isoformat(),
            "est_ouvert": True,
            "heure_debut": "10:30:00",
            "heure_fin": "14:00:00",
        },
    )
    liste = client.get(
        "/api/v1/cantine/horaires/",
        headers=entetes,
        params={"annee": date_service.year, "mois": date_service.month},
    )

    assert sauvegarde.status_code == 200, sauvegarde.text
    assert liste.status_code == 200
    assert len(liste.json()) == 1
    assert liste.json()[0]["heure_debut"] == "10:30:00"


def test_menu_public_affiche_les_heures_et_masque_les_jours_fermes(
    client, fabrique_session
) -> None:
    compte = _inscrire_cantine(client)
    utilisateur = compte["utilisateur"]
    with fabrique_session.begin() as bdd:
        categorie = Categorie(nom="Repas horaire")
        bdd.add(categorie)
        bdd.flush()
        bdd.add(
            Plat(
                cree_par=utilisateur["id"],
                universite_id=utilisateur["id_universite"],
                categorie_id=categorie.id,
                nom="Plat du jour",
                prix=Decimal("1000"),
                date_service=date.today(),
                quantite_totale=5,
                quantite_restante=5,
            )
        )
        bdd.add(
            HoraireServiceCantine(
                utilisateur_id=utilisateur["id"],
                date_service=date.today(),
                est_ouvert=True,
                heure_debut=time(10, 0),
                heure_fin=time(14, 30),
            )
        )

    menu_ouvert = client.get(
        "/api/v1/public/menu",
        params={"id_universite": utilisateur["id_universite"]},
    )
    assert menu_ouvert.status_code == 200
    assert menu_ouvert.json()[0]["heure_debut_service"] == "10:00:00"

    with fabrique_session.begin() as bdd:
        horaire = bdd.scalar(
            select(HoraireServiceCantine).where(
                HoraireServiceCantine.utilisateur_id == utilisateur["id"],
                HoraireServiceCantine.date_service == date.today(),
            )
        )
        assert horaire is not None
        horaire.est_ouvert = False
        horaire.heure_debut = None
        horaire.heure_fin = None

    menu_ferme = client.get(
        "/api/v1/public/menu",
        params={"id_universite": utilisateur["id_universite"]},
    )
    assert menu_ferme.status_code == 200
    assert menu_ferme.json() == []


def test_demande_reversement_est_atomique_et_ne_debite_qu_apres_confirmation(
    fabrique_session: sessionmaker[Session], client
) -> None:
    compte = _inscrire_cantine(client)
    cantine_id = compte["utilisateur"]["id"]
    entetes_cantine = {
        "Authorization": f"Bearer {compte['jeton_acces']}"
    }
    with fabrique_session.begin() as bdd:
        profil = bdd.scalar(
            select(ProfilCantine).where(ProfilCantine.utilisateur_id == cantine_id)
        )
        assert profil is not None
        profil.telephone_reversement = "0700000088"
        portefeuille = bdd.scalar(
            select(PortefeuilleCantine).where(
                PortefeuilleCantine.personnel_id == cantine_id
            )
        )
        assert portefeuille is not None
        portefeuille.solde_valide = Decimal("12000.00")
        administrateur = Utilisateur(
            nom_complet="Admin Test",
            email="admin-reversement@example.test",
            mot_de_passe_hash=hacher_mot_de_passe("MotDePasseAdmin123"),
            role=RoleUtilisateur.ADMIN,
        )
        bdd.add(administrateur)

    demande_reponse = client.post(
        "/api/v1/cantine/demandes-reversement",
        headers=entetes_cantine,
        json={"montant": 5000},
    )
    assert demande_reponse.status_code == 201, demande_reponse.text
    demande_id = demande_reponse.json()["id"]
    notifications_cantine = client.get(
        "/api/v1/notifications/", headers=entetes_cantine
    )
    assert notifications_cantine.status_code == 200
    assert any(
        notification["titre"] == "Reversement en attente de validation"
        and "en attente de validation" in notification["message"]
        for notification in notifications_cantine.json()
    )
    liste_demandes = client.get(
        "/api/v1/cantine/demandes-reversement", headers=entetes_cantine
    )
    assert liste_demandes.status_code == 200
    assert len(liste_demandes.json()) == 1

    solde_avant = client.get("/api/v1/cantine/solde", headers=entetes_cantine)
    assert solde_avant.json()["solde_valide"] == "12000.00"
    connexion_admin = client.post(
        "/api/v1/auth/connexion",
        json={
            "email": "admin-reversement@example.test",
            "mot_de_passe": "MotDePasseAdmin123",
        },
    )
    assert connexion_admin.status_code == 200
    entetes_admin = {
        "Authorization": f"Bearer {connexion_admin.json()['jeton_acces']}"
    }
    traitement = client.patch(
        f"/api/v1/admin/demandes-reversement/{demande_id}",
        headers=entetes_admin,
        json={"statut": "EFFECTUE"},
    )
    assert traitement.status_code == 200, traitement.text

    with fabrique_session() as bdd:
        portefeuille = bdd.scalar(
            select(PortefeuilleCantine).where(
                PortefeuilleCantine.personnel_id == cantine_id
            )
        )
        demande = bdd.get(DemandeReversement, demande_id)
        assert portefeuille is not None
        assert portefeuille.solde_valide == Decimal("7000.00")
        assert demande is not None and demande.statut == "EFFECTUE"
        assert demande.transaction_id is not None
        assert bdd.query(NotificationUtilisateur).filter_by(
            utilisateur_id=cantine_id, type_notification="REVERSEMENT_TRAITE"
        ).count() == 1
    tentative_double = client.patch(
        f"/api/v1/admin/demandes-reversement/{demande_id}",
        headers=entetes_admin,
        json={"statut": "EFFECTUE"},
    )
    assert tentative_double.status_code == 409
