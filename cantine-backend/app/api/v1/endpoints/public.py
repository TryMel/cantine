from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.categorie import Categorie
from app.modeles.etablissement import Etablissement
from app.modeles.plat import Plat
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur
from app.noyau.configuration import configuration
from app.schemas.plat import PlatPublicLecture
from app.services import service_admin

routeur = APIRouter(prefix="/public", tags=["Public"])


@routeur.get("/config")
def config_publique(bdd: Session = Depends(obtenir_bdd)) -> dict[str, object]:
    heure_limite = service_admin.obtenir_parametre(bdd, "HEURE_LIMITE_RESERVATION", "20:00")
    achats_directs = service_admin.obtenir_parametre(bdd, "ACHATS_DIRECTS_ACTIFS", "true")
    return {
        "heure_limite_reservation": heure_limite,
        "achats_directs_actifs": achats_directs.lower() == "true",
        "mode_simulation_actif": configuration.mode_simulation_autorise,
        "djamo_configure": configuration.djamo_configure,
    }


@routeur.get("/etablissements")
def lister_etablissements_publics(bdd: Session = Depends(obtenir_bdd)) -> list[dict[str, object]]:
    etabs = list(
        bdd.scalars(
            select(Etablissement)
            .where(Etablissement.est_actif.is_(True))
            .order_by(Etablissement.nom)
        )
    )
    return [
        {
            "id": e.id,
            "nom": e.nom,
            "code_cantine": e.code_cantine,
        }
        for e in etabs
    ]


@routeur.get("/menu", response_model=list[PlatPublicLecture])
def menu_public(bdd: Session = Depends(obtenir_bdd)) -> list[dict[str, object]]:
    aujourd_hui = date.today()
    plats = bdd.scalars(
        select(Plat)
        .where(
            Plat.est_disponible.is_(True),
            Plat.date_service.in_((aujourd_hui, aujourd_hui + timedelta(days=1))),
            Plat.quantite_restante > Plat.quantite_reservee,
        )
        .order_by(Plat.date_service, Plat.categorie_id, Plat.nom)
    ).all()
    if not plats:
        return []
    categories = {
        cat.id: cat.nom
        for cat in bdd.scalars(
            select(Categorie).where(Categorie.id.in_({plat.categorie_id for plat in plats}))
        )
    }
    return [
        {
            "id": plat.id,
            "categorie_id": plat.categorie_id,
            "nom_categorie": categories.get(plat.categorie_id),
            "nom": plat.nom,
            "description": plat.description,
            "url_image": plat.url_image,
            "prix": plat.prix,
            "reduction_pourcent": plat.reduction_pourcent,
            "prix_final": plat.prix_final,
            "date_service": plat.date_service,
            "quantite_restante": plat.quantite_restante - plat.quantite_reservee,
            "est_disponible": plat.est_disponible,
        }
        for plat in plats
    ]
