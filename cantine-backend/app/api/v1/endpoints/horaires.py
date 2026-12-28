from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.utilisateur import RoleUtilisateur
from app.noyau.permissions import exiger_role
from app.schemas.horaire_service import HoraireServiceLecture, HoraireServiceModification
from app.schemas.utilisateur import UtilisateurPublic
from app.services import service_horaire

routeur = APIRouter(prefix="/cantine/horaires", tags=["Horaires de service"])
exiger_cantine = exiger_role(RoleUtilisateur.DAME_CANTINE)


@routeur.get("/", response_model=list[HoraireServiceLecture])
def lister(
    annee: int = Query(default_factory=lambda: date.today().year, ge=2020, le=2100),
    mois: int = Query(default_factory=lambda: date.today().month, ge=1, le=12),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    return service_horaire.lister_horaires(bdd, utilisateur.id, annee, mois)


@routeur.put("/", response_model=HoraireServiceLecture)
def enregistrer(
    donnees: HoraireServiceModification,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    return service_horaire.enregistrer_horaire(bdd, utilisateur.id, donnees)
