from datetime import date, datetime, time, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modeles.parametre import ParametreSysteme
from app.noyau.exceptions import ErreurMetier


def heure_limite_reservation(bdd: Session) -> time:
    parametre = bdd.scalar(
        select(ParametreSysteme).where(ParametreSysteme.cle == "HEURE_LIMITE_RESERVATION")
    )
    valeur = parametre.valeur if parametre is not None else "20:00"
    try:
        return time.fromisoformat(valeur)
    except ValueError as erreur:
        raise ErreurMetier("Le paramètre d'heure limite est invalide.", 500) from erreur


def verifier_date_commande(bdd: Session, type_commande: str, date_service: date) -> None:
    aujourd_hui = date.today()
    if type_commande == "ACHAT_DIRECT_JOUR_J":
        if date_service != aujourd_hui:
            raise ErreurMetier("Un achat direct doit être servi aujourd'hui.")
        achats_directs = bdd.scalar(
            select(ParametreSysteme).where(ParametreSysteme.cle == "ACHATS_DIRECTS_ACTIFS")
        )
        if achats_directs is not None and achats_directs.valeur.lower() != "true":
            raise ErreurMetier("Les achats directs du jour sont temporairement désactivés.", 403)
        return
    if type_commande == "RESERVATION_J1":
        if date_service != aujourd_hui + timedelta(days=1):
            raise ErreurMetier("Une réservation doit être faite pour demain.")
        if datetime.now().time() >= heure_limite_reservation(bdd):
            raise ErreurMetier("L'heure limite de réservation pour demain est dépassée.", 403)
        return
    raise ErreurMetier("Type de commande invalide.")
