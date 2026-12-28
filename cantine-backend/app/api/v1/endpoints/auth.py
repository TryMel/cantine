from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd, obtenir_utilisateur_courant
from app.modeles.utilisateur import Utilisateur
from app.schemas.authentification import (
    ActualisationRequete,
    ConnexionRequete,
    InscriptionCantineRequete,
    InscriptionRequete,
    JetonsReponse,
)
from app.schemas.utilisateur import ModificationProfil, UtilisateurPublic
from app.services import service_auth, service_fichier

routeur = APIRouter(prefix="/auth", tags=["Authentification"])


@routeur.post("/photo", status_code=201)
async def televerser_photo_profil(fichier: UploadFile = File(...)) -> dict[str, str]:
    return {"photo_url": await service_fichier.enregistrer_image_plat(fichier)}


@routeur.post("/inscription", response_model=UtilisateurPublic, status_code=201)
def inscrire(
    donnees: InscriptionRequete, bdd: Session = Depends(obtenir_bdd)
) -> Utilisateur:
    return service_auth.inscrire_etudiant(bdd, donnees)


@routeur.post("/inscription-cantine", response_model=JetonsReponse, status_code=201)
def inscrire_cantine(
    donnees: InscriptionCantineRequete, bdd: Session = Depends(obtenir_bdd)
) -> dict[str, object]:
    utilisateur, jetons = service_auth.inscrire_cantine(bdd, donnees)
    return {**jetons, "utilisateur": utilisateur}


@routeur.post("/connexion", response_model=JetonsReponse)
def connexion(
    donnees: ConnexionRequete, bdd: Session = Depends(obtenir_bdd)
) -> dict[str, object]:
    utilisateur, jetons = service_auth.authentifier_flexible(bdd, donnees)
    return {**jetons, "utilisateur": utilisateur}


@routeur.post("/actualisation")
def actualisation(
    donnees: ActualisationRequete, bdd: Session = Depends(obtenir_bdd)
) -> dict[str, str]:
    return service_auth.actualiser_jeton(bdd, donnees.jeton_actualisation)


@routeur.get("/profil", response_model=UtilisateurPublic)
def profil(utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant)) -> UtilisateurPublic:
    return utilisateur


@routeur.patch("/profil", response_model=UtilisateurPublic)
def modifier_profil(
    donnees: ModificationProfil,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
) -> Utilisateur:
    return service_auth.modifier_profil(bdd, utilisateur.id, donnees)


@routeur.get("/parrainage")
def parrainage(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
) -> dict[str, object]:
    return service_auth.obtenir_infos_parrainage(bdd, utilisateur.id)
