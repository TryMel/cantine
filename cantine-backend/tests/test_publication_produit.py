from datetime import date

from sqlalchemy.orm import Session, sessionmaker

from app.modeles.categorie import Categorie


def test_cantine_peut_publier_et_depublier_un_produit(
    client, fabrique_session: sessionmaker[Session]
) -> None:
    inscription = client.post(
        "/api/v1/auth/inscription-cantine",
        json={
            "nom_etablissement": "Université Nord",
            "code_cantine": "PRODUIT01",
            "nom_complet": "Maman Nord",
            "telephone": "0700000001",
            "mot_de_passe": "cantine123",
        },
    )
    assert inscription.status_code == 201
    entetes = {"Authorization": f"Bearer {inscription.json()['jeton_acces']}"}

    with fabrique_session.begin() as bdd:
        categorie = Categorie(nom="Boissons")
        bdd.add(categorie)
        bdd.flush()
        categorie_id = categorie.id

    creation = client.post(
        "/api/v1/plats/",
        headers=entetes,
        json={
            "categorie_id": categorie_id,
            "nom": "Jus de gingembre",
            "prix": 500,
            "date_service": date.today().isoformat(),
            "quantite_totale": 3,
        },
    )
    assert creation.status_code == 201
    produit_id = creation.json()["id"]

    masquage = client.patch(
        f"/api/v1/plats/{produit_id}",
        headers=entetes,
        json={"est_disponible": False},
    )
    assert masquage.status_code == 200
    assert masquage.json()["est_disponible"] is False
    assert all(
        produit["id"] != produit_id
        for produit in client.get("/api/v1/public/menu").json()
    )

    publication = client.patch(
        f"/api/v1/plats/{produit_id}",
        headers=entetes,
        json={"est_disponible": True},
    )
    assert publication.status_code == 200
    assert publication.json()["est_disponible"] is True

    stock_vide = client.patch(
        f"/api/v1/plats/{produit_id}",
        headers=entetes,
        json={"quantite_restante": 0},
    )
    assert stock_vide.status_code == 200
    sans_stock = client.patch(
        f"/api/v1/plats/{produit_id}",
        headers=entetes,
        json={"est_disponible": True},
    )
    assert sans_stock.status_code == 409
