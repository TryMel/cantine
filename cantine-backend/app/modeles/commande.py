from datetime import date, datetime
from decimal import Decimal
from enum import Enum

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum as EnumSQL,
    ForeignKey,
    Index,
    Numeric,
    String,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.bdd.base import Base


class TypeCommande(str, Enum):
    RESERVATION_J1 = "RESERVATION_J1"
    ACHAT_DIRECT_JOUR_J = "ACHAT_DIRECT_JOUR_J"


class StatutPaiement(str, Enum):
    NON_PAYE = "NON_PAYE"
    PAYE = "PAYE"
    ECHOUE = "ECHOUE"
    REMBOURSE = "REMBOURSE"


class StatutCommande(str, Enum):
    ATTENTE_PAIEMENT = "ATTENTE_PAIEMENT"
    EN_ATTENTE = "EN_ATTENTE"
    SERVI = "SERVI"
    ANNULE = "ANNULE"


class Commande(Base):
    __tablename__ = "commandes"
    __table_args__ = (
        UniqueConstraint("code_ticket", name="uq_commandes_code_ticket"),
        Index("ix_commandes_etudiant_creation", "etudiant_id", "cree_le"),
        Index("ix_commandes_statut_date", "statut", "date_service"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    code_ticket: Mapped[str | None] = mapped_column(String(12), nullable=True)
    etudiant_id: Mapped[int] = mapped_column(ForeignKey("utilisateurs.id"), nullable=False)
    type_commande: Mapped[TypeCommande] = mapped_column(
        EnumSQL(TypeCommande, name="type_commande"), nullable=False
    )
    date_service: Mapped[date] = mapped_column(Date, nullable=False)
    montant_total: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    remise_parrainage: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=Decimal("0.00"), server_default=text("0"), nullable=False
    )
    est_cadeau: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("0"), nullable=False
    )
    destinataire_nom: Mapped[str | None] = mapped_column(String(150))
    destinataire_contact: Mapped[str | None] = mapped_column(String(80))
    message_cadeau: Mapped[str | None] = mapped_column(String(255))
    statut_paiement: Mapped[StatutPaiement] = mapped_column(
        EnumSQL(StatutPaiement, name="statut_paiement_commande"),
        default=StatutPaiement.NON_PAYE,
        nullable=False,
    )
    statut: Mapped[StatutCommande] = mapped_column(
        EnumSQL(StatutCommande, name="statut_commande"),
        default=StatutCommande.ATTENTE_PAIEMENT,
        nullable=False,
    )
    valide_par: Mapped[int | None] = mapped_column(ForeignKey("utilisateurs.id"))
    valide_le: Mapped[datetime | None] = mapped_column(DateTime)
    cree_le: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    modifie_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )


class ArticleCommande(Base):
    __tablename__ = "articles_commande"

    id: Mapped[int] = mapped_column(primary_key=True)
    commande_id: Mapped[int] = mapped_column(
        ForeignKey("commandes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    plat_id: Mapped[int] = mapped_column(ForeignKey("plats.id"), nullable=False, index=True)
    quantite: Mapped[int] = mapped_column(nullable=False)
    prix_unitaire: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
