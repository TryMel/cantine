from datetime import date, timedelta

from sqlalchemy.orm import Session, sessionmaker

from app.modeles.categorie import Categorie


def test_cantine_peut_modifier_un_plat_et_sa_categorie(
    client, fabrique_session: sessionmaker[Session]
) -> None:
    inscription = client.post(
        "/api/v1/auth/inscription-cantine",
        json={
            "nom_etablissement": "Lycée Soleil",
            "code_cantine": "SOLEIL02",
            "nom_complet": "Maman Aïcha",
            "telephone": "0700001122",
            "mot_de_passe": "secret123",
        },
    )
    assert inscription.status_code == 201
    entetes = {"Authorization": f"Bearer {inscription.json()['jeton_acces']}"}

    with fabrique_session.begin() as bdd:
        categorie_initiale = Categorie(nom="Plat principal")
        categorie_modifiee = Categorie(nom="Menu spécial")
        bdd.add_all([categorie_initiale, categorie_modifiee])
        bdd.flush()
        categorie_initiale_id = categorie_initiale.id
        categorie_modifiee_id = categorie_modifiee.id

    creation = client.post(
        "/api/v1/plats/",
        headers=entetes,
        json={
            "categorie_id": categorie_initiale_id,
            "nom": "Riz sauce",
            "prix": 1000,
            "date_service": date.today().isoformat(),
            "quantite_totale": 10,
        },
    )
    assert creation.status_code == 201
    plat_id = creation.json()["id"]

    modification = client.patch(
        f"/api/v1/plats/{plat_id}",
        headers=entetes,
        json={
            "categorie_id": categorie_modifiee_id,
            "nom": "Riz sauce amélioré",
            "date_service": (date.today() + timedelta(days=1)).isoformat(),
            "prix": 1250,
        },
    )
    assert modification.status_code == 200
    assert modification.json()["categorie_id"] == categorie_modifiee_id
    assert modification.json()["nom"] == "Riz sauce amélioré"
    assert modification.json()["date_service"] == (date.today() + timedelta(days=1)).isoformat()
    assert str(modification.json()["prix"]) == "1250.00"

    date_invalide = client.patch(
        f"/api/v1/plats/{plat_id}",
        headers=entetes,
        json={"date_service": (date.today() + timedelta(days=2)).isoformat()},
    )
    assert date_invalide.status_code == 400
