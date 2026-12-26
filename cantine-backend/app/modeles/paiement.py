from datetime import datetime
from enum import Enum

from sqlalchemy import DateTime, Enum as EnumSQL, ForeignKey, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.bdd.base import Base


class OperateurPaiement(str, Enum):
    DJAMO = "DJAMO"
    SIMULATION = "SIMULATION"
    WAVE = "WAVE"
    ORANGE_MONEY = "ORANGE_MONEY"
    MTN_MOMO = "MTN_MOMO"


class StatutTransaction(str, Enum):
    EN_COURS = "EN_COURS"
    REUSSI = "REUSSI"
    ECHOUE = "ECHOUE"
    REMBOURSE = "REMBOURSE"


class Paiement(Base):
    __tablename__ = "paiements"
    __table_args__ = (
        UniqueConstraint("commande_id", name="uq_paiements_commande"),
        UniqueConstraint("reference_operateur", name="uq_paiements_reference_operateur"),
        UniqueConstraint("id_charge_djamo", name="uq_paiements_id_charge_djamo"),
        UniqueConstraint("reference_externe", name="uq_paiements_reference_externe"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    commande_id: Mapped[int] = mapped_column(ForeignKey("commandes.id"), nullable=False)
    etudiant_id: Mapped[int] = mapped_column(ForeignKey("utilisateurs.id"), nullable=False, index=True)
    montant: Mapped[int] = mapped_column(Integer, nullable=False)
    operateur: Mapped[str] = mapped_column(String(50), default="DJAMO", nullable=False)
    reference_operateur: Mapped[str] = mapped_column(String(120), nullable=False)
    statut: Mapped[StatutTransaction] = mapped_column(
        EnumSQL(StatutTransaction, name="statut_transaction"),
        default=StatutTransaction.EN_COURS,
        nullable=False,
    )
    paye_le: Mapped[datetime | None] = mapped_column(DateTime)
    id_charge_djamo: Mapped[str | None] = mapped_column(String(100))
    reference_externe: Mapped[str] = mapped_column(String(100), nullable=False)
    url_paiement: Mapped[str | None] = mapped_column(Text)
    statut_djamo: Mapped[str] = mapped_column(
        String(30), default="created", server_default="created", nullable=False
    )
    cree_le: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    modifie_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )
