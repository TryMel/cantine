def test_utilisateur_peut_modifier_ses_informations_de_profil(client) -> None:
    inscription = client.post(
        "/api/v1/auth/inscription-cantine",
        json={
            "nom_etablissement": "Université Nord",
            "code_cantine": "PROFIL01",
            "nom_complet": "Maman Nord",
            "localisation_universite": "Cocody, Abidjan",
            "telephone": "0700000001",
            "email": "maman.nord@example.com",
            "mot_de_passe": "cantine123",
        },
    )
    assert inscription.status_code == 201
    entetes = {"Authorization": f"Bearer {inscription.json()['jeton_acces']}"}

    modification = client.patch(
        "/api/v1/auth/profil",
        headers=entetes,
        json={
            "nom_complet": "Aïcha Nord",
            "email": "aicha.nord@example.com",
            "telephone": "0700000002",
            "photo_url": "/televersements/plats/profil.jpg",
            "localisation_universite": "Plateau, Abidjan",
        },
    )
    assert modification.status_code == 200
    assert modification.json()["nom_complet"] == "Aïcha Nord"
    assert modification.json()["email"] == "aicha.nord@example.com"
    assert modification.json()["telephone"] == "+2250700000002"
    assert modification.json()["photo_url"] == "/televersements/plats/profil.jpg"
    assert modification.json()["code_cantine"] == "PROFIL01"

    profil = client.get("/api/v1/auth/profil", headers=entetes)
    assert profil.status_code == 200
    assert profil.json()["nom_complet"] == "Aïcha Nord"


def test_profil_refuse_une_adresse_email_deja_utilisee(client) -> None:
    comptes = []
    for suffixe in ("A", "B"):
        inscription = client.post(
            "/api/v1/auth/inscription-cantine",
            json={
                "nom_etablissement": f"Université {suffixe}",
                "code_cantine": f"PROFILE{suffixe}",
                "nom_complet": f"Maman {suffixe}",
                "telephone": "0700000001" if suffixe == "A" else "0700000002",
                "email": f"maman.{suffixe.lower()}@example.com",
                "mot_de_passe": "cantine123",
            },
        )
        assert inscription.status_code == 201
        comptes.append(inscription.json())

    entetes = {"Authorization": f"Bearer {comptes[0]['jeton_acces']}"}
    conflit = client.patch(
        "/api/v1/auth/profil",
        headers=entetes,
        json={"email": "maman.b@example.com"},
    )
    assert conflit.status_code == 409
