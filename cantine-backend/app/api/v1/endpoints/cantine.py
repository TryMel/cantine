from datetime import date

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.commande import TypeCommande
from app.modeles.utilisateur import RoleUtilisateur
from app.noyau.permissions import exiger_role
from app.schemas.commande import CommandePublic
from app.schemas.portefeuille import PortefeuillePublic, TransactionPortefeuillePublic
from app.schemas.horaire_service import DemandeReversementCreation, DemandeReversementLecture
from app.schemas.utilisateur import UtilisateurPublic
from app.services import (
    service_commande,
    service_portefeuille,
    service_reversement,
    service_serialisation,
)

routeur = APIRouter(prefix="/cantine", tags=["Cantine"])
exiger_cantine = exiger_role(RoleUtilisateur.DAME_CANTINE)


@routeur.get("/synthese")
def synthese(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
) -> dict[str, object]:
    return service_commande.synthese_cantine(bdd, utilisateur.id)


@routeur.get("/liste-attente", response_model=list[CommandePublic])
def liste_attente(
    limite: int = Query(default=100, ge=1, le=200),
    apres_id: int | None = Query(default=None, gt=0),
    type_commande: TypeCommande | None = Query(default=None),
    date_service: date | None = Query(default=None),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    commandes = service_commande.lister_file_attente(
        bdd, utilisateur.id, limite, apres_id, type_commande, date_service
    )
    return service_serialisation.serialiser_commandes(bdd, commandes)


@routeur.get("/historique-validations", response_model=list[CommandePublic])
def historique_validations(
    limite: int = Query(default=20, ge=1, le=100),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    commandes = service_commande.lister_historique_validations(bdd, utilisateur.id, limite)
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


@routeur.get(
    "/demandes-reversement", response_model=list[DemandeReversementLecture]
)
def demandes_reversement(
    limite: int = Query(default=50, ge=1, le=100),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    return service_reversement.lister_demandes_cantine(bdd, utilisateur.id, limite)


@routeur.post(
    "/demandes-reversement",
    response_model=DemandeReversementLecture,
    status_code=status.HTTP_201_CREATED,
)
def creer_demande_reversement(
    donnees: DemandeReversementCreation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_cantine),
):
    return service_reversement.creer_demande(bdd, utilisateur.id, donnees)
