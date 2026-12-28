from datetime import date, datetime, time

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Index, Time, UniqueConstraint, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.bdd.base import Base


class HoraireServiceCantine(Base):
    __tablename__ = "horaires_service_cantine"
    __table_args__ = (
        UniqueConstraint(
            "utilisateur_id", "date_service", name="uq_horaire_cantine_jour"
        ),
        Index("ix_horaire_cantine_date", "date_service"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    utilisateur_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateurs.id", ondelete="CASCADE"), nullable=False
    )
    date_service: Mapped[date] = mapped_column(Date, nullable=False)
    est_ouvert: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=text("1"), nullable=False
    )
    heure_debut: Mapped[time | None] = mapped_column(Time)
    heure_fin: Mapped[time | None] = mapped_column(Time)
    cree_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    modifie_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )
