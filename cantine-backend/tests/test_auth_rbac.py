def test_un_etudiant_ne_peut_pas_consulter_le_solde_cantine(client) -> None:
    donnees = {
        "nom_complet": "Étudiant Test",
        "email": "etudiant@example.com",
        "matricule_etudiant": "ETU-01",
        "mot_de_passe": "MotDePasseRobuste123",
    }
    inscription = client.post("/api/v1/auth/inscription", json=donnees)
    assert inscription.status_code == 201

    connexion = client.post(
        "/api/v1/auth/connexion",
        json={"email": donnees["email"], "mot_de_passe": donnees["mot_de_passe"]},
    )
    assert connexion.status_code == 200
    jeton = connexion.json()["jeton_acces"]
    reponse = client.get(
        "/api/v1/cantine/solde",
        headers={"Authorization": f"Bearer {jeton}"},
    )
    assert reponse.status_code == 403
