from datetime import time
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.paiement import Paiement
from app.modeles.utilisateur import RoleUtilisateur
from app.noyau.permissions import exiger_role
from app.schemas.portefeuille import ReversementCreation, TransactionPortefeuillePublic
from app.schemas.utilisateur import (
    ModificationActivation,
    UtilisateurAdministration,
    UtilisateurPublic,
)
from app.services import service_admin, service_portefeuille
from app.services.service_paiement import rembourser_paiement_djamo

routeur = APIRouter(prefix="/admin", tags=["Administration"])
exiger_admin = exiger_role(RoleUtilisateur.ADMIN)


class HeureLimiteModification(BaseModel):
    heure: str = Field(pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")


class ActivationAchatsDirects(BaseModel):
    actif: bool


@routeur.get("/utilisateurs", response_model=list[UtilisateurPublic])
def utilisateurs(
    role: RoleUtilisateur | None = None,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return service_admin.lister_utilisateurs(bdd, role)


@routeur.post("/comptes-cantine", response_model=UtilisateurPublic, status_code=201)
def creer_compte_cantine(
    donnees: UtilisateurAdministration,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return service_admin.creer_compte_cantine(bdd, donnees)


@routeur.patch("/utilisateurs/{utilisateur_id}/activation", response_model=UtilisateurPublic)
def activer_utilisateur(
    utilisateur_id: int,
    donnees: ModificationActivation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    if utilisateur_id == utilisateur.id and not donnees.est_actif:
        raise HTTPException(400, "Vous ne pouvez pas désactiver votre propre compte.")
    return service_admin.modifier_activation(bdd, utilisateur_id, donnees.est_actif)


@routeur.get("/heure-limite")
def heure_limite(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return {"heure": service_admin.obtenir_parametre(bdd, "HEURE_LIMITE_RESERVATION", "20:00")}


@routeur.put("/heure-limite")
def modifier_heure_limite(
    donnees: HeureLimiteModification,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return service_admin.modifier_parametre(
        bdd, "HEURE_LIMITE_RESERVATION", donnees.heure, utilisateur.id
    )


@routeur.get("/achats-directs")
def achats_directs(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    valeur = service_admin.obtenir_parametre(bdd, "ACHATS_DIRECTS_ACTIFS", "true")
    return {"actif": valeur.lower() == "true"}


@routeur.put("/achats-directs")
def modifier_achats_directs(
    donnees: ActivationAchatsDirects,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return service_admin.modifier_achats_directs(bdd, donnees.actif, utilisateur.id)


@routeur.get("/paiements")
def lister_paiements(
    limite: int = 100,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    limite = min(max(limite, 1), 200)
    return list(bdd.scalars(select(Paiement).order_by(Paiement.cree_le.desc()).limit(limite)))


@routeur.post("/paiements/{id_paiement}/rembourser")
async def rembourser_paiement(
    id_paiement: int,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return await rembourser_paiement_djamo(bdd, id_paiement, utilisateur.id)


@routeur.post("/reversements", response_model=TransactionPortefeuillePublic, status_code=201)
def reversement(
    donnees: ReversementCreation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return service_portefeuille.enregistrer_reversement(
        bdd, donnees.personnel_id, donnees.montant, donnees.description
    )
