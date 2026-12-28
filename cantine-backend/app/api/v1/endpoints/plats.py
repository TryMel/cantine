from datetime import date

from fastapi import APIRouter, Depends, File, Query, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd, obtenir_utilisateur_courant
from app.modeles.utilisateur import RoleUtilisateur
from app.noyau.exceptions import AccesInterdit
from app.noyau.permissions import exiger_role
from app.schemas.plat import (
    CategorieCreation,
    CategoriePublic,
    PlatCreation,
    PlatModification,
    PlatPublic,
)
from app.schemas.utilisateur import UtilisateurPublic
from app.services import service_fichier, service_plat

routeur = APIRouter(prefix="/plats", tags=["Plats"])


@routeur.get("/", response_model=list[PlatPublic])
def lister(
    date_service: date = Query(default_factory=date.today),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
) -> list:
    return service_plat.lister_plats(
        bdd,
        date_service,
        universite_id=(
            None if utilisateur.role == RoleUtilisateur.ADMIN else utilisateur.id_universite
        ),
    )


@routeur.get("/mes-plats", response_model=list[PlatPublic])
def mes_plats(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(
        exiger_role(RoleUtilisateur.DAME_CANTINE, RoleUtilisateur.ADMIN)
    ),
) -> list:
    from app.depots.depot_plat import lister_par_createur

    return lister_par_createur(bdd, utilisateur.id)


@routeur.post("/", response_model=PlatPublic, status_code=201)
def creer(
    donnees: PlatCreation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(
        exiger_role(RoleUtilisateur.DAME_CANTINE, RoleUtilisateur.ADMIN)
    ),
):
    return service_plat.creer_plat(
        bdd,
        utilisateur.id,
        donnees,
        universite_id=utilisateur.id_universite,
        administrateur=utilisateur.role == RoleUtilisateur.ADMIN,
    )


@routeur.patch("/{plat_id}", response_model=PlatPublic)
def modifier(
    plat_id: int,
    donnees: PlatModification,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(
        exiger_role(RoleUtilisateur.DAME_CANTINE, RoleUtilisateur.ADMIN)
    ),
):
    return service_plat.modifier_plat(
        bdd,
        plat_id,
        utilisateur.id,
        donnees,
        administrateur=utilisateur.role == RoleUtilisateur.ADMIN,
    )


@routeur.delete("/{plat_id}", status_code=status.HTTP_204_NO_CONTENT)
def supprimer(
    plat_id: int,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(
        exiger_role(RoleUtilisateur.DAME_CANTINE, RoleUtilisateur.ADMIN)
    ),
) -> Response:
    service_plat.desactiver_plat(
        bdd,
        plat_id,
        utilisateur.id,
        administrateur=utilisateur.role == RoleUtilisateur.ADMIN,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@routeur.post("/image", status_code=201)
async def televerser_image(
    fichier: UploadFile = File(...),
    utilisateur: UtilisateurPublic = Depends(
        exiger_role(RoleUtilisateur.DAME_CANTINE, RoleUtilisateur.ADMIN)
    ),
) -> dict[str, str]:
    del utilisateur
    return {"url_image": await service_fichier.enregistrer_image_plat(fichier)}


@routeur.get("/categories", response_model=list[CategoriePublic])
def categories(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
):
    return service_plat.lister_categories(bdd)


@routeur.post("/categories", response_model=CategoriePublic, status_code=201)
def creer_categorie(
    donnees: CategorieCreation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ADMIN)),
):
    return service_plat.creer_categorie(bdd, donnees.nom)
