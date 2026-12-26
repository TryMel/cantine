from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.utilisateur import RoleUtilisateur
from app.noyau.permissions import exiger_role
from app.schemas.commande import CommandePublic
from app.schemas.portefeuille import PortefeuillePublic, TransactionPortefeuillePublic
from app.schemas.utilisateur import UtilisateurPublic
from app.services import service_commande, service_portefeuille, service_serialisation

routeur = APIRouter(prefix="/cantine", tags=["Cantine"])
exiger_cantine = exiger_role(RoleUtilisateur.DAME_CANTINE)


@routeur.get("/liste-attente", response_model=list[CommandePublic])
def liste_attente(
    limite: int = Query(default=100, ge=1, le=200),
    apres_id: int | None = Query(default=None, gt=0),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    commandes = service_commande.lister_file_attente(
        bdd, utilisateur.id, limite, apres_id
    )
    return service_serialisation.serialiser_commandes(bdd, commandes)


@routeur.get("/ticket/{code_ticket}", response_model=CommandePublic)
def verifier_ticket(
    code_ticket: str,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    commande = service_commande.obtenir_ticket(bdd, code_ticket, utilisateur.id)
    return service_serialisation.serialiser_commande(bdd, commande)


@routeur.post("/valider-ticket/{code_ticket}", response_model=CommandePublic)
def valider_ticket(
    code_ticket: str,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    commande = service_commande.valider_ticket(bdd, code_ticket, utilisateur.id)
    return service_serialisation.serialiser_commande(bdd, commande)


@routeur.get("/solde", response_model=PortefeuillePublic)
def solde(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    return service_portefeuille.obtenir_portefeuille(bdd, utilisateur.id)


@routeur.get("/transactions", response_model=list[TransactionPortefeuillePublic])
def transactions(
    limite: int = Query(default=50, ge=1, le=100),
    avant_id: int | None = Query(default=None, gt=0),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    return service_portefeuille.lister_transactions(bdd, utilisateur.id, limite, avant_id)
