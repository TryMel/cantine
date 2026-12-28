from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd, obtenir_utilisateur_courant
from app.schemas.notification import NotificationLecture
from app.schemas.utilisateur import UtilisateurPublic
from app.services import service_notification

routeur = APIRouter(prefix="/notifications", tags=["Notifications"])


@routeur.get("/", response_model=list[NotificationLecture])
def lister(
    limite: int = Query(default=100, ge=1, le=200),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
):
    return service_notification.lister_notifications(bdd, utilisateur.id, limite)


@routeur.patch("/{notification_id}/lecture", response_model=NotificationLecture)
def marquer_lue(
    notification_id: int,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
):
    return service_notification.marquer_notification_lue(
        bdd, utilisateur.id, notification_id
    )


@routeur.post("/lecture-tout")
def marquer_tout_lu(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
) -> dict[str, int]:
    return {
        "nombre_marque": service_notification.marquer_toutes_lues(
            bdd, utilisateur.id
        )
    }
