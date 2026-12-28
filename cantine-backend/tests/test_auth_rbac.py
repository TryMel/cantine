def test_un_etudiant_ne_peut_pas_consulter_le_solde_cantine(client) -> None:
    donnees = {
        "nom_complet": "Étudiant Test",
        "email": "etudiant@example.com",
        "matricule_etudiant": "ETU-01",
    }
    inscription = client.post("/api/v1/auth/inscription", json=donnees)
    assert inscription.status_code == 201

    connexion = client.post(
        "/api/v1/auth/connexion",
        json={"matricule_etudiant": donnees["matricule_etudiant"]},
    )
    assert connexion.status_code == 200
    jeton = connexion.json()["jeton_acces"]
    reponse = client.get(
        "/api/v1/cantine/solde",
        headers={"Authorization": f"Bearer {jeton}"},
    )
    assert reponse.status_code == 403


def test_une_nouvelle_connexion_invalide_les_sessions_precedentes(client) -> None:
    donnees = {
        "nom_complet": "Étudiant Session",
        "email": "session@example.com",
        "matricule_etudiant": "ETU-SESSION",
    }
    assert client.post("/api/v1/auth/inscription", json=donnees).status_code == 201

    premiere_connexion = client.post(
        "/api/v1/auth/connexion",
        json={"matricule_etudiant": donnees["matricule_etudiant"]},
    )
    assert premiere_connexion.status_code == 200
    anciens_jetons = premiere_connexion.json()

    seconde_connexion = client.post(
        "/api/v1/auth/connexion",
        json={"matricule_etudiant": donnees["matricule_etudiant"]},
    )
    assert seconde_connexion.status_code == 200
    nouveaux_jetons = seconde_connexion.json()

    ancienne_session = client.get(
        "/api/v1/auth/profil",
        headers={"Authorization": f"Bearer {anciens_jetons['jeton_acces']}"},
    )
    ancienne_actualisation = client.post(
        "/api/v1/auth/actualisation",
        json={"jeton_actualisation": anciens_jetons["jeton_actualisation"]},
    )
    nouvelle_session = client.get(
        "/api/v1/auth/profil",
        headers={"Authorization": f"Bearer {nouveaux_jetons['jeton_acces']}"},
    )

    assert ancienne_session.status_code == 401
    assert "autre appareil" in ancienne_session.json()["detail"]
    assert ancienne_actualisation.status_code == 401
    assert nouvelle_session.status_code == 200
