from datetime import datetime
from decimal import Decimal
from enum import Enum

from sqlalchemy import DateTime, Enum as EnumSQL, ForeignKey, Numeric, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.bdd.base import Base


class TypeTransaction(str, Enum):
    CREDIT_EN_ATTENTE = "CREDIT_EN_ATTENTE"
    TRANSFERT_VALIDE = "TRANSFERT_VALIDE"
    REVERSEMENT = "REVERSEMENT"
    DEBIT_REMBOURSEMENT = "DEBIT_REMBOURSEMENT"


class PortefeuilleCantine(Base):
    __tablename__ = "portefeuilles_cantine"

    id: Mapped[int] = mapped_column(primary_key=True)
    personnel_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateurs.id"), unique=True, nullable=False
    )
    solde_valide: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=0, server_default=text("0.00"), nullable=False
    )
    solde_en_attente: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=0, server_default=text("0.00"), nullable=False
    )
    modifie_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )


class TransactionPortefeuille(Base):
    __tablename__ = "transactions_portefeuille"

    id: Mapped[int] = mapped_column(primary_key=True)
    portefeuille_id: Mapped[int] = mapped_column(ForeignKey("portefeuilles_cantine.id"), nullable=False, index=True)
    commande_id: Mapped[int | None] = mapped_column(ForeignKey("commandes.id"), index=True)
    type_transaction: Mapped[TypeTransaction] = mapped_column(
        EnumSQL(TypeTransaction, name="type_transaction_portefeuille"), nullable=False
    )
    montant: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    cree_le: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
