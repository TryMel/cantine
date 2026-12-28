import re


def test_inscription_etudiante_cree_un_matricule_et_connexion_sans_cantine(client) -> None:
    premiere_cantine = client.post(
        "/api/v1/auth/inscription-cantine",
        json={
            "nom_etablissement": "Université du Nord",
            "code_cantine": "NORD01",
            "nom_complet": "Maman Nord",
            "telephone": "0700000001",
            "mot_de_passe": "cantine123",
        },
    )
    seconde_cantine = client.post(
        "/api/v1/auth/inscription-cantine",
        json={
            "nom_etablissement": "Université du Nord",
            "code_cantine": "NORD02",
            "nom_complet": "Maman Sud",
            "telephone": "0700000002",
            "mot_de_passe": "cantine123",
        },
    )
    assert premiere_cantine.status_code == 201
    assert seconde_cantine.status_code == 201, seconde_cantine.text

    universites = client.get("/api/v1/public/universites")
    assert universites.status_code == 200
    resultat_universites = universites.json()
    assert len(resultat_universites) == 1
    assert resultat_universites[0]["id_universite"] == premiere_cantine.json()["utilisateur"]["universite_id"]
    assert resultat_universites[0]["nom_complet"] == "Université du Nord"

    inscription = client.post(
        "/api/v1/auth/inscription",
        json={
            "nom_complet": "Awa Koné",
            "universite_id": universites.json()[0]["id_universite"],
        },
    )
    assert inscription.status_code == 201
    matricule = inscription.json()["matricule_etudiant"]
    assert re.fullmatch(r"AK[A-Z0-9]{3}", matricule)
    assert inscription.json()["universite_id"] == universites.json()[0]["id_universite"]

    connexion = client.post(
        "/api/v1/auth/connexion",
        json={"matricule_etudiant": matricule},
    )
    assert connexion.status_code == 200
    assert connexion.json()["utilisateur"]["id"] == inscription.json()["id"]


def test_connexion_par_matricule_seul_reste_compatible_avec_anciens_comptes(client) -> None:
    cantine = client.post(
        "/api/v1/auth/inscription-cantine",
        json={
            "nom_etablissement": "Lycée Soleil",
            "code_cantine": "SOLEIL01",
            "nom_complet": "Maman Soleil",
            "telephone": "0700000003",
            "mot_de_passe": "cantine123",
        },
    )
    assert cantine.status_code == 201

    inscription = client.post(
        "/api/v1/auth/inscription",
        json={
            "nom_complet": "Étudiant Test",
            "matricule_etudiant": "E042",
            "code_cantine": "SOLEIL01",
            "mot_de_passe": "etudiant123",
        },
    )
    assert inscription.status_code == 201

    connexion = client.post(
        "/api/v1/auth/connexion",
        json={"matricule_etudiant": "E042"},
    )
    assert connexion.status_code == 200
    assert connexion.json()["utilisateur"]["id"] == inscription.json()["id"]
