from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd, obtenir_utilisateur_courant
from app.schemas.utilisateur import (
    ChangementMotDePasse,
    CompteLecture,
    CompteModification,
    UtilisateurPublic,
)
from app.services import service_compte, service_fichier

routeur = APIRouter(prefix="/compte", tags=["Compte"])


@routeur.get("/moi", response_model=CompteLecture)
def obtenir_mon_compte(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
) -> CompteLecture:
    return service_compte.obtenir_mon_compte(bdd, utilisateur.id)


@routeur.put("/moi", response_model=CompteLecture)
def modifier_mon_compte(
    donnees: CompteModification,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
) -> CompteLecture:
    return service_compte.modifier_mon_compte(bdd, utilisateur.id, donnees)


@routeur.post("/moi/photo", response_model=CompteLecture)
async def televerser_photo_compte(
    fichier: UploadFile = File(...),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
) -> CompteLecture:
    url_photo = await service_fichier.enregistrer_image_profil(fichier)
    return service_compte.enregistrer_photo_compte(bdd, utilisateur.id, url_photo)


@routeur.put("/moi/mot-de-passe")
def changer_mot_de_passe(
    donnees: ChangementMotDePasse,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
) -> dict[str, str]:
    service_compte.changer_mot_de_passe(bdd, utilisateur.id, donnees)
    return {"message": "Mot de passe modifié avec succès."}
