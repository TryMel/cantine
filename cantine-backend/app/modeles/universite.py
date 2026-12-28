from datetime import datetime, time
from decimal import Decimal
from enum import Enum

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum as EnumSQL,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Time,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, synonym

from app.bdd.base import Base


class TypeEtablissement(str, Enum):
    PUBLIQUE = "publique"
    PRIVEE = "privee"
    GRANDE_ECOLE = "grande_ecole"
    INSTITUT = "institut"


class StatutUniversite(str, Enum):
    EN_ATTENTE = "en_attente"
    ACTIVE = "active"
    SUSPENDUE = "suspendue"
    ARCHIVEE = "archivee"


class Universite(Base):
    __tablename__ = "universites"
    __table_args__ = (
        Index("ix_universites_statut", "statut"),
        Index("ix_universites_ville", "ville"),
    )

    id_universite: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id = synonym("id_universite")
    code_universite: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)
    nom_complet: Mapped[str] = mapped_column(String(180), nullable=False)
    nom = synonym("nom_complet")
    sigle: Mapped[str] = mapped_column(String(30), nullable=False)
    type_etablissement: Mapped[TypeEtablissement] = mapped_column(
        EnumSQL(
            TypeEtablissement,
            values_callable=lambda valeurs: [valeur.value for valeur in valeurs],
            name="type_etablissement_universite",
        ),
        nullable=False,
        default=TypeEtablissement.PRIVEE,
    )
    logo_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    pays: Mapped[str] = mapped_column(String(80), nullable=False, default="Côte d'Ivoire")
    ville: Mapped[str] = mapped_column(String(100), nullable=False, default="Abidjan")
    commune_quartier: Mapped[str | None] = mapped_column(String(120), nullable=True)
    adresse_exacte: Mapped[str | None] = mapped_column(String(255), nullable=True)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 8), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(11, 8), nullable=True)
    email_contact: Mapped[str | None] = mapped_column(String(150), nullable=True)
    telephone_contact: Mapped[str | None] = mapped_column(String(30), nullable=True)
    site_web: Mapped[str | None] = mapped_column(String(255), nullable=True)
    nom_responsable: Mapped[str | None] = mapped_column(String(120), nullable=True)
    domaine_email_etudiant: Mapped[str | None] = mapped_column(String(100), nullable=True)
    heure_limite_reservation_j1: Mapped[time] = mapped_column(
        Time, nullable=False, default=time(20, 0)
    )
    commission_plateforme: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, default=Decimal("0.00")
    )
    effectif_etudiants_estime: Mapped[int | None] = mapped_column(Integer, nullable=True)
    statut: Mapped[StatutUniversite] = mapped_column(
        EnumSQL(
            StatutUniversite,
            values_callable=lambda valeurs: [valeur.value for valeur in valeurs],
            name="statut_universite",
        ),
        nullable=False,
        default=StatutUniversite.EN_ATTENTE,
    )
    # Conservé pendant la transition des anciennes intégrations.
    localisation: Mapped[str | None] = mapped_column(String(255), nullable=True)

    @property
    def est_active(self) -> bool:
        return self.statut == StatutUniversite.ACTIVE

    @est_active.setter
    def est_active(self, valeur: bool) -> None:
        self.statut = StatutUniversite.ACTIVE if valeur else StatutUniversite.SUSPENDUE

    cree_le: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )
    modifie_le: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
    )
    date_creation = synonym("cree_le")
    date_modification = synonym("modifie_le")

    campus: Mapped[list["CampusUniversitaire"]] = relationship(
        back_populates="universite", cascade="all, delete-orphan"
    )


class CampusUniversitaire(Base):
    __tablename__ = "campus_universitaires"

    id_campus: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    universite_id: Mapped[int] = mapped_column(
        "id_universite",
        ForeignKey("universites.id_universite", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    nom_campus: Mapped[str] = mapped_column(String(120), nullable=False)
    adresse: Mapped[str | None] = mapped_column(String(255), nullable=True)
    est_actif: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    cree_le: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    universite: Mapped[Universite] = relationship(back_populates="campus")
