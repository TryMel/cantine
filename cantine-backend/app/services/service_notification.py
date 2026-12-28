from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modeles.notification import NotificationUtilisateur


def creer_notification(
    bdd: Session,
    utilisateur_id: int,
    type_notification: str,
    titre: str,
    message: str,
    lien: str | None = None,
) -> None:
    bdd.add(
        NotificationUtilisateur(
            utilisateur_id=utilisateur_id,
            type_notification=type_notification,
            titre=titre,
            message=message,
            lien=lien,
        )
    )


def lister_notifications(
    bdd: Session, utilisateur_id: int, limite: int = 100
) -> list[NotificationUtilisateur]:
    return list(
        bdd.scalars(
            select(NotificationUtilisateur)
            .where(NotificationUtilisateur.utilisateur_id == utilisateur_id)
            .order_by(NotificationUtilisateur.cree_le.desc(), NotificationUtilisateur.id.desc())
            .limit(limite)
        )
    )


def marquer_notification_lue(
    bdd: Session, utilisateur_id: int, notification_id: int
) -> NotificationUtilisateur:
    notification = bdd.scalar(
        select(NotificationUtilisateur).where(
            NotificationUtilisateur.id == notification_id,
            NotificationUtilisateur.utilisateur_id == utilisateur_id,
        )
    )
    if notification is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification introuvable.")
    notification.est_lue = True
    bdd.commit()
    bdd.refresh(notification)
    return notification


def marquer_toutes_lues(bdd: Session, utilisateur_id: int) -> int:
    notifications = list(
        bdd.scalars(
            select(NotificationUtilisateur).where(
                NotificationUtilisateur.utilisateur_id == utilisateur_id,
                NotificationUtilisateur.est_lue.is_(False),
            )
        )
    )
    for notification in notifications:
        notification.est_lue = True
    bdd.commit()
    return len(notifications)
