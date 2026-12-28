from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, ForeignKey, Index, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.bdd.base import Base


class DemandeReversement(Base):
    __tablename__ = "demandes_reversement"
    __table_args__ = (
        Index("ix_demandes_reversement_cantine_statut", "utilisateur_id", "statut"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    utilisateur_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateurs.id"), nullable=False
    )
    montant: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    numero_reception: Mapped[str] = mapped_column(String(25), nullable=False)
    statut: Mapped[str] = mapped_column(
        String(20), default="EN_ATTENTE", server_default="EN_ATTENTE", nullable=False
    )
    motif: Mapped[str | None] = mapped_column(Text)
    admin_id: Mapped[int | None] = mapped_column(ForeignKey("utilisateurs.id"))
    transaction_id: Mapped[int | None] = mapped_column(
        ForeignKey("transactions_portefeuille.id"), unique=True
    )
    cree_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    traitee_le: Mapped[datetime | None] = mapped_column(DateTime)
