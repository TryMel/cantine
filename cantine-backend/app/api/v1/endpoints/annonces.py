from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.annonce import AnnoncePlateforme
from app.modeles.utilisateur import RoleUtilisateur
from app.noyau.permissions import exiger_role
from app.schemas.annonce import (
    AnnoncePlateformeCreation,
    AnnoncePlateformeLecture,
    AnnoncePlateformeStatut,
)
from app.schemas.utilisateur import UtilisateurPublic

routeur = APIRouter(tags=["Annonces de la plateforme"])


@routeur.get(
    "/public/annonces", response_model=list[AnnoncePlateformeLecture]
)
def lister_annonces_publiques(
    bdd: Session = Depends(obtenir_bdd),
) -> list[AnnoncePlateforme]:
    return list(
        bdd.scalars(
            select(AnnoncePlateforme)
            .where(AnnoncePlateforme.est_active.is_(True))
            .order_by(AnnoncePlateforme.cree_le.desc(), AnnoncePlateforme.id.desc())
        )
    )


@routeur.get(
    "/admin/annonces", response_model=list[AnnoncePlateformeLecture]
)
def lister_annonces_admin(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ADMIN)),
) -> list[AnnoncePlateforme]:
    del utilisateur
    return list(
        bdd.scalars(
            select(AnnoncePlateforme).order_by(
                AnnoncePlateforme.cree_le.desc(), AnnoncePlateforme.id.desc()
            )
        )
    )


@routeur.post(
    "/admin/annonces",
    response_model=AnnoncePlateformeLecture,
    status_code=status.HTTP_201_CREATED,
)
def creer_annonce(
    donnees: AnnoncePlateformeCreation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ADMIN)),
) -> AnnoncePlateforme:
    annonce = AnnoncePlateforme(
        titre=donnees.titre.strip(),
        contenu=donnees.contenu.strip(),
        admin_id=utilisateur.id,
    )
    bdd.add(annonce)
    bdd.commit()
    bdd.refresh(annonce)
    return annonce


@routeur.patch(
    "/admin/annonces/{annonce_id}/statut",
    response_model=AnnoncePlateformeLecture,
)
def modifier_statut_annonce(
    annonce_id: int,
    donnees: AnnoncePlateformeStatut,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ADMIN)),
) -> AnnoncePlateforme:
    del utilisateur
    annonce = bdd.get(AnnoncePlateforme, annonce_id)
    if annonce is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Annonce introuvable.")
    annonce.est_active = donnees.est_active
    bdd.commit()
    bdd.refresh(annonce)
    return annonce
