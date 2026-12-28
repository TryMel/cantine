from app.modeles.universite import StatutUniversite, Universite


def test_connexion_etudiant_par_matricule_seul_et_rejet_si_ambigu(
    client, fabrique_session
) -> None:
    with fabrique_session.begin() as bdd:
        universites = [
            Universite(
                code_universite="UNIV-TEST-A",
                nom_complet="Université Test A",
                sigle="UTA",
                ville="Abidjan",
                statut=StatutUniversite.ACTIVE,
            ),
            Universite(
                code_universite="UNIV-TEST-B",
                nom_complet="Université Test B",
                sigle="UTB",
                ville="Bouaké",
                statut=StatutUniversite.ACTIVE,
            ),
        ]
        bdd.add_all(universites)

    with fabrique_session() as bdd:
        id_universites = [
            universite.id_universite
            for universite in bdd.query(Universite)
            .filter(Universite.code_universite.in_(["UNIV-TEST-A", "UNIV-TEST-B"]))
            .order_by(Universite.code_universite)
        ]

    for index, id_universite in enumerate(id_universites):
        inscription = client.post(
            "/api/v1/auth/inscription",
            json={
                "nom_complet": f"Étudiant Test {index}",
                "id_universite": id_universite,
                "matricule_etudiant": "AB123",
            },
        )
        assert inscription.status_code == 201, inscription.text

    connexion_ambigue = client.post(
        "/api/v1/auth/connexion",
        json={"matricule_etudiant": "ab123"},
    )
    assert connexion_ambigue.status_code == 409


def test_liste_universites_publiques_triee_alphabetiquement(
    client, fabrique_session
) -> None:
    with fabrique_session.begin() as bdd:
        bdd.add_all(
            [
                Universite(
                    code_universite="UNIV-TRI-Z",
                    nom_complet="Université Zeta",
                    sigle="UZ",
                    ville="Abidjan",
                    statut=StatutUniversite.ACTIVE,
                ),
                Universite(
                    code_universite="UNIV-TRI-A",
                    nom_complet="Université Alpha",
                    sigle="UA",
                    ville="Abidjan",
                    statut=StatutUniversite.ACTIVE,
                ),
            ]
        )

    reponse = client.get("/api/v1/public/universites")

    assert reponse.status_code == 200
    noms = [universite["nom_complet"] for universite in reponse.json()]
    assert noms == sorted(noms, key=str.casefold)


def test_etudiant_ne_peut_pas_utiliser_un_mot_de_passe(client) -> None:
    inscription = client.post(
        "/api/v1/auth/inscription",
        json={
            "nom_complet": "Étudiant Matricule",
            "matricule_etudiant": "ETU12",
        },
    )
    assert inscription.status_code == 201
    connexion = client.post(
        "/api/v1/auth/connexion",
        json={"matricule_etudiant": "ETU12"},
    )
    assert connexion.status_code == 200
    entetes = {"Authorization": f"Bearer {connexion.json()['jeton_acces']}"}

    changement = client.put(
        "/api/v1/compte/moi/mot-de-passe",
        headers=entetes,
        json={
            "ancien_mot_de_passe": "inconnu",
            "nouveau_mot_de_passe": "MotDePasseLong123",
        },
    )

    assert changement.status_code == 403
