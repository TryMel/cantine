from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modeles.portefeuille import PortefeuilleCantine, TransactionPortefeuille


def obtenir_par_personnel(
    bdd: Session, personnel_id: int, verrouiller: bool = False
) -> PortefeuilleCantine | None:
    requete = select(PortefeuilleCantine).where(PortefeuilleCantine.personnel_id == personnel_id)
    if verrouiller:
        requete = requete.with_for_update()
    return bdd.scalar(requete)


def transactions_personnel(
    bdd: Session, portefeuille_id: int, limite: int, avant_id: int | None
) -> list[TransactionPortefeuille]:
    requete = select(TransactionPortefeuille).where(
        TransactionPortefeuille.portefeuille_id == portefeuille_id
    )
    if avant_id is not None:
        requete = requete.where(TransactionPortefeuille.id < avant_id)
    return list(
        bdd.scalars(requete.order_by(TransactionPortefeuille.id.desc()).limit(limite))
    )
