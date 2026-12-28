from datetime import date

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modeles.horaire_service import HoraireServiceCantine
from app.schemas.horaire_service import HoraireServiceModification


def lister_horaires(
    bdd: Session, utilisateur_id: int, annee: int, mois: int
) -> list[HoraireServiceCantine]:
    debut = date(annee, mois, 1)
    fin = date(annee + (mois == 12), 1 if mois == 12 else mois + 1, 1)
    return list(
        bdd.scalars(
            select(HoraireServiceCantine)
            .where(
                HoraireServiceCantine.utilisateur_id == utilisateur_id,
                HoraireServiceCantine.date_service >= debut,
                HoraireServiceCantine.date_service < fin,
            )
            .order_by(HoraireServiceCantine.date_service)
        )
    )


def enregistrer_horaire(
    bdd: Session, utilisateur_id: int, donnees: HoraireServiceModification
) -> HoraireServiceCantine:
    if donnees.date_service < date.today():
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Les horaires passés ne peuvent plus être modifiés.",
        )
    if donnees.est_ouvert and (
        donnees.heure_debut is None
        or donnees.heure_fin is None
        or donnees.heure_debut >= donnees.heure_fin
    ):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Une journée ouverte doit avoir des heures valides.",
        )
    horaire = bdd.scalar(
        select(HoraireServiceCantine)
        .where(
            HoraireServiceCantine.utilisateur_id == utilisateur_id,
            HoraireServiceCantine.date_service == donnees.date_service,
        )
        .with_for_update()
    )
    if horaire is None:
        horaire = HoraireServiceCantine(
            utilisateur_id=utilisateur_id,
            date_service=donnees.date_service,
        )
        bdd.add(horaire)
    horaire.est_ouvert = donnees.est_ouvert
    horaire.heure_debut = donnees.heure_debut if donnees.est_ouvert else None
    horaire.heure_fin = donnees.heure_fin if donnees.est_ouvert else None
    bdd.commit()
    bdd.refresh(horaire)
    return horaire
