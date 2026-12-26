from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd, obtenir_utilisateur_courant
from app.modeles.utilisateur import Utilisateur
from app.schemas.authentification import (
    ActualisationRequete,
    ConnexionRequete,
    InscriptionRequete,
    JetonsReponse,
)
from app.schemas.utilisateur import UtilisateurPublic
from app.services import service_auth

routeur = APIRouter(prefix="/auth", tags=["Authentification"])


@routeur.post("/inscription", response_model=UtilisateurPublic, status_code=201)
def inscrire(
    donnees: InscriptionRequete, bdd: Session = Depends(obtenir_bdd)
) -> Utilisateur:
    return service_auth.inscrire_etudiant(bdd, donnees)


@routeur.post("/connexion", response_model=JetonsReponse)
def connexion(
    donnees: ConnexionRequete, bdd: Session = Depends(obtenir_bdd)
) -> dict[str, object]:
    utilisateur, jetons = service_auth.authentifier(bdd, donnees.email, donnees.mot_de_passe)
    return {**jetons, "utilisateur": utilisateur}


@routeur.post("/actualisation")
def actualisation(
    donnees: ActualisationRequete, bdd: Session = Depends(obtenir_bdd)
) -> dict[str, str]:
    return service_auth.actualiser_jeton(bdd, donnees.jeton_actualisation)


@routeur.get("/profil", response_model=UtilisateurPublic)
def profil(utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant)) -> UtilisateurPublic:
    return utilisateur
