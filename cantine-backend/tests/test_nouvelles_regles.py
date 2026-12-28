from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.modeles.categorie import Categorie
from app.modeles.commande import Commande
from app.modeles.etablissement import Etablissement
from app.modeles.plat import Plat
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur


def test_cantine_inscription_libre_et_connexion_matricule_sans_mot_de_passe(client, fabrique_session: sessionmaker[Session]) -> None:
    resp = client.post(
        "/api/v1/auth/inscription-cantine",
        json={
            "nom_etablissement": "Lycée Soleil",
            "code_cantine": "SOLEIL01",
            "nom_complet": "Maman Aïcha",
            "telephone": "0700001122",
        },
    )
    assert resp.status_code == 201
    donnees = resp.json()
    assert donnees["utilisateur"]["role"] == "DAME_CANTINE"
    assert donnees["utilisateur"]["code_cantine"] == "SOLEIL01"

    with fabrique_session() as bdd:
        etab = bdd.scalar(select(Etablissement).where(Etablissement.code_cantine == "SOLEIL01"))
        assert etab is not None
        assert etab.nom == "Lycée Soleil"

    # L'identifiant personnel est distinct du code marchand.
    login = client.post(
        "/api/v1/auth/connexion",
        json={"identifiant_unique": donnees["utilisateur"]["identifiant_unique"]},
    )
    assert login.status_code == 200
    assert login.json()["utilisateur"]["code_cantine"] == "SOLEIL01"
    code_marchand = client.post(
        "/api/v1/auth/connexion",
        json={"code_cantine": "SOLEIL01"},
    )
    assert code_marchand.status_code == 401


def test_etudiant_inscription_tag_parrainage_cadeau_et_reduction(
    client, fabrique_session: sessionmaker[Session]
) -> None:
    # Crée une cantine et un plat avec -20% de réduction
    cantine_resp = client.post(
        "/api/v1/auth/inscription-cantine",
        json={
            "nom_etablissement": "Campus Abidjan",
            "code_cantine": "CAMPUS1",
            "nom_complet": "Tata Fatou",
            "telephone": "0701020304",
            "mot_de_passe": "cantine123",
        },
    )
    assert cantine_resp.status_code == 201
    jeton_cantine = cantine_resp.json()["jeton_acces"]

    with fabrique_session.begin() as bdd:
        cat = Categorie(nom="Repas")
        bdd.add(cat)
        bdd.flush()
        cat_id = cat.id

    plat_resp = client.post(
        "/api/v1/plats/",
        headers={"Authorization": f"Bearer {jeton_cantine}"},
        json={
            "categorie_id": cat_id,
            "nom": "Alloco Poulet",
            "prix": 2000,
            "reduction_pourcent": 20,
            "date_service": date.today().isoformat(),
            "quantite_totale": 10,
            "max_par_personne": 2,
        },
    )
    assert plat_resp.status_code == 201
    assert Decimal(str(plat_resp.json()["prix_final"])) == Decimal("1600")
    plat_id = plat_resp.json()["id"]

    # Parrain
    parrain_resp = client.post(
        "/api/v1/auth/inscription",
        json={
            "nom_complet": "Kouassi Paul",
            "telephone": "0500112233",
            "matricule_etudiant": "E01",
            "code_cantine": "CAMPUS1",
            "mot_de_passe": "etudiant1",
        },
    )
    assert parrain_resp.status_code == 201
    code_parrain = parrain_resp.json()["code_parrainage"]
    assert code_parrain and code_parrain.startswith("PAR-")

    # Filleul avec code parrainage
    filleul_resp = client.post(
        "/api/v1/auth/inscription",
        json={
            "nom_complet": "Awa Diallo",
            "telephone": "0500445566",
            "matricule_etudiant": "E02",
            "code_cantine": "CAMPUS1",
            "code_parrainage_utilise": code_parrain,
            "mot_de_passe": "etudiant2",
        },
    )
    assert filleul_resp.status_code == 201
    assert Decimal(str(filleul_resp.json()["bonus_parrainage"])) == Decimal("100")

    # Connexion étudiant par matricule réduit + tag cantine
    login_etu = client.post(
        "/api/v1/auth/connexion",
        json={
            "matricule_etudiant": "e02",
            "code_cantine": "campus1",
            "mot_de_passe": "etudiant2",
        },
    )
    assert login_etu.status_code == 200
    jeton_filleul = login_etu.json()["jeton_acces"]

    # Commande cadeau utilisant le bonus parrainage (1600 - 100 = 1500)
    cmd_resp = client.post(
        "/api/v1/commandes/",
        headers={"Authorization": f"Bearer {jeton_filleul}"},
        json={
            "type_commande": "ACHAT_DIRECT_JOUR_J",
            "operateur": "SIMULATION",
            "articles": [{"plat_id": plat_id, "quantite": 1}],
            "est_cadeau": True,
            "destinataire_nom": "Kouassi Paul",
            "destinataire_contact": "E01",
            "message_cadeau": "Bon appétit frère !",
            "utiliser_bonus": True,
        },
    )
    assert cmd_resp.status_code == 201
    cmd = cmd_resp.json()
    assert Decimal(str(cmd["montant_total"])) == Decimal("1500")
    assert Decimal(str(cmd["remise_parrainage"])) == Decimal("100")
    assert cmd["est_cadeau"] is True
    assert cmd["destinataire_nom"] == "Kouassi Paul"
    assert cmd["message_cadeau"] == "Bon appétit frère !"

    # Vérifier que le parrain a bien 200 FCFA de bonus
    with fabrique_session() as bdd:
        parrain = bdd.scalar(select(Utilisateur).where(Utilisateur.code_parrainage == code_parrain))
        assert parrain is not None
        assert parrain.bonus_parrainage == Decimal("200.00")
        assert bdd.query(Commande).count() == 1
        assert bdd.get(Plat, plat_id).quantite_restante == 9

    # Vérifier listing admin des établissements
    with fabrique_session.begin() as bdd:
        from app.noyau.securite import hacher_mot_de_passe
        bdd.add(
            Utilisateur(
                nom_complet="Admin",
                email="admin-etab@test.com",
                mot_de_passe_hash=hacher_mot_de_passe("admin12345"),
                role=RoleUtilisateur.ADMIN,
            )
        )
    admin_login = client.post(
        "/api/v1/auth/connexion",
        json={"email": "admin-etab@test.com", "mot_de_passe": "admin12345"},
    )
    assert admin_login.status_code == 200
    etabs_resp = client.get(
        "/api/v1/admin/etablissements",
        headers={"Authorization": f"Bearer {admin_login.json()['jeton_acces']}"},
    )
    assert etabs_resp.status_code == 200
    etabs = etabs_resp.json()
    assert len(etabs) == 1
    assert etabs[0]["code_cantine"] == "CAMPUS1"
    assert etabs[0]["idcantine"] is not None
    assert etabs[0]["nb_etudiants"] == 2
    assert len(etabs[0]["ids_etudiants"]) == 2
