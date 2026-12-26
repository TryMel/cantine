from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.plat import Plat
from app.schemas.plat import PlatPublicLecture

routeur = APIRouter(prefix="/public", tags=["Public"])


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
    return [
        {
            "id": plat.id,
            "categorie_id": plat.categorie_id,
            "nom": plat.nom,
            "description": plat.description,
            "url_image": plat.url_image,
            "prix": plat.prix,
            "date_service": plat.date_service,
            "quantite_restante": plat.quantite_restante - plat.quantite_reservee,
            "est_disponible": plat.est_disponible,
        }
        for plat in plats
    ]
