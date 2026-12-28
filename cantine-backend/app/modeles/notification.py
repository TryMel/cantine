from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.bdd.base import Base


class NotificationUtilisateur(Base):
    __tablename__ = "notifications_utilisateurs"
    __table_args__ = (
        Index("ix_notifications_utilisateur_date", "utilisateur_id", "cree_le"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    utilisateur_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateurs.id", ondelete="CASCADE"), nullable=False
    )
    type_notification: Mapped[str] = mapped_column(String(40), nullable=False)
    titre: Mapped[str] = mapped_column(String(120), nullable=False)
    message: Mapped[str] = mapped_column(String(500), nullable=False)
    lien: Mapped[str | None] = mapped_column(String(255))
    est_lue: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("0"), nullable=False
    )
    cree_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
