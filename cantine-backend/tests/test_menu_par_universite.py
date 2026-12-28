from datetime import date

from sqlalchemy.orm import Session, sessionmaker

from app.modeles.categorie import Categorie


def test_menu_public_filtre_et_expose_la_localisation_de_luniversite(
    client, fabrique_session: sessionmaker[Session]
) -> None:
    comptes = []
    for suffixe, universite, localisation in (
        ("NORD", "Université Nord", "Cocody, Abidjan"),
        ("SUD", "Université Sud", "Yopougon, Abidjan"),
    ):
        inscription = client.post(
            "/api/v1/auth/inscription-cantine",
            json={
                "nom_etablissement": universite,
                "localisation_universite": localisation,
                "code_cantine": f"MENU{suffixe}",
                "nom_complet": f"Maman {suffixe}",
                "telephone": "0700000001" if suffixe == "NORD" else "0700000002",
                "mot_de_passe": "cantine123",
            },
        )
        assert inscription.status_code == 201
        comptes.append((inscription.json(), localisation))

    with fabrique_session.begin() as bdd:
        categorie = Categorie(nom="Repas université")
        bdd.add(categorie)
        bdd.flush()
        categorie_id = categorie.id

    produits = []
    for index, (compte, localisation) in enumerate(comptes, start=1):
        entetes = {"Authorization": f"Bearer {compte['jeton_acces']}"}
        creation = client.post(
            "/api/v1/plats/",
            headers=entetes,
            json={
                "categorie_id": categorie_id,
                "nom": f"Repas {index}",
                "prix": 500,
                "date_service": date.today().isoformat(),
                "quantite_totale": 3,
            },
        )
        assert creation.status_code == 201
        produits.append((creation.json()["id"], compte["utilisateur"]["universite_id"], localisation))

    universites = client.get("/api/v1/public/universites")
    assert universites.status_code == 200
    assert len(universites.json()) == 2

    menu_complet = client.get("/api/v1/public/menu")
    assert menu_complet.status_code == 200
    noms_cantines = [item["nom_cantine"] for item in menu_complet.json()]
    assert len(set(noms_cantines)) == len(produits)
    for plat_id, universite_id, localisation in produits:
        plat = next(item for item in menu_complet.json() if item["id"] == plat_id)
        assert plat["universite_id"] == universite_id
        assert plat["nom_cantine"]

        menu_filtre = client.get(
            "/api/v1/public/menu",
            params={"id_universite": universite_id},
        )
        assert menu_filtre.status_code == 200
        assert [item["id"] for item in menu_filtre.json()] == [plat_id]
