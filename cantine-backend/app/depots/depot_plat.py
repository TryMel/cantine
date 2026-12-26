from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modeles.plat import Plat


def lister_disponibles(bdd: Session, date_service: date) -> list[Plat]:
    return list(
        bdd.scalars(
            select(Plat)
            .where(
                Plat.date_service == date_service,
                Plat.est_disponible.is_(True),
                Plat.quantite_restante > Plat.quantite_reservee,
            )
            .order_by(Plat.categorie_id, Plat.id)
        )
    )


def lister_par_createur(bdd: Session, createur_id: int) -> list[Plat]:
    return list(
        bdd.scalars(
            select(Plat)
            .where(Plat.cree_par == createur_id)
            .order_by(Plat.date_service.desc(), Plat.id.desc())
        )
    )
