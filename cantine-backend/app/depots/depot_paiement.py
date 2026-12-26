from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modeles.paiement import Paiement


def obtenir_par_reference(bdd: Session, reference: str, verrouiller: bool = False) -> Paiement | None:
    requete = select(Paiement).where(Paiement.reference_operateur == reference)
    if verrouiller:
        requete = requete.with_for_update()
    return bdd.scalar(requete)
