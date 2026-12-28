from datetime import datetime
from decimal import Decimal
from enum import Enum
from uuid import uuid4

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum as EnumSQL,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, synonym

from app.bdd.base import Base


class RoleUtilisateur(str, Enum):
    ETUDIANT = "ETUDIANT"
    DAME_CANTINE = "DAME_CANTINE"
    ADMIN = "ADMIN"


class Utilisateur(Base):
    __tablename__ = "utilisateurs"
    __table_args__ = (
        UniqueConstraint("id_universite", "matricule_etudiant", name="uq_utilisateur_universite_matricule"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    identifiant_unique: Mapped[str] = mapped_column(
        String(30),
        unique=True,
        nullable=False,
        default=lambda: f"USR-{uuid4().hex[:20].upper()}",
    )
    nom_complet: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(150), unique=True, index=True, nullable=False)
    telephone: Mapped[str | None] = mapped_column(String(25), unique=True)
    photo_url: Mapped[str | None] = mapped_column(String(500))
    matricule_etudiant: Mapped[str | None] = mapped_column(String(50))
    code_cantine: Mapped[str | None] = mapped_column(String(40), unique=True, index=True)
    etablissement_id: Mapped[int | None] = mapped_column(
        ForeignKey("etablissements.id"), index=True
    )
    universite_id: Mapped[int | None] = mapped_column(
        "id_universite", ForeignKey("universites.id_universite"), index=True
    )
    id_universite = synonym("universite_id")
    campus_id: Mapped[int | None] = mapped_column(
        "id_campus", ForeignKey("campus_universitaires.id_campus"), index=True
    )
    id_campus = synonym("campus_id")
    code_parrainage: Mapped[str | None] = mapped_column(String(20), unique=True, index=True)
    parraine_par_id: Mapped[int | None] = mapped_column(ForeignKey("utilisateurs.id"))
    bonus_parrainage: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=Decimal("0.00"), server_default=text("0"), nullable=False
    )
    mot_de_passe_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[RoleUtilisateur] = mapped_column(
        EnumSQL(RoleUtilisateur, name="role_utilisateur"), nullable=False
    )
    est_actif: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=text("1"), nullable=False
    )
    version_session: Mapped[int] = mapped_column(
        Integer, default=0, server_default=text("0"), nullable=False
    )
    cree_le: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    modifie_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )
    profil_etudiant: Mapped["ProfilEtudiant | None"] = relationship(
        back_populates="utilisateur", cascade="all, delete-orphan", uselist=False
    )
    profil_cantine: Mapped["ProfilCantine | None"] = relationship(
        back_populates="utilisateur", cascade="all, delete-orphan", uselist=False
    )


class ThemeEtudiant(str, Enum):
    CLAIR = "CLAIR"
    SOMBRE = "SOMBRE"
    SYSTEME = "SYSTEME"


class ProfilEtudiant(Base):
    __tablename__ = "profils_etudiants"
    __table_args__ = (
        Index(
            "uq_profils_etudiants_alias_recuperation",
            "alias_recuperation",
            unique=True,
        ),
    )

    id_profil_etudiant: Mapped[int] = mapped_column(primary_key=True)
    utilisateur_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateurs.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    filiere: Mapped[str | None] = mapped_column(String(120))
    photo_profil_url: Mapped[str | None] = mapped_column(String(500))
    niveau: Mapped[str | None] = mapped_column(String(50))
    niveau_etude = synonym("niveau")
    preferences_alimentaires: Mapped[str | None] = mapped_column(Text)
    allergies: Mapped[str | None] = mapped_column(Text)
    groupe_sanguin: Mapped[str | None] = mapped_column(String(3))
    alias_recuperation: Mapped[str | None] = mapped_column(String(30))
    theme_prefere: Mapped[ThemeEtudiant] = mapped_column(
        EnumSQL(ThemeEtudiant, name="theme_etudiant"),
        nullable=False,
        default=ThemeEtudiant.SYSTEME,
    )
    notifications_actives: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("1")
    )
    utilisateur: Mapped[Utilisateur] = relationship(back_populates="profil_etudiant")


class ProfilCantine(Base):
    __tablename__ = "profils_cantines"

    id_profil_cantine: Mapped[int] = mapped_column(primary_key=True)
    utilisateur_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateurs.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    nom_cantine: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    logo_url: Mapped[str | None] = mapped_column(String(500))
    description_cantine: Mapped[str | None] = mapped_column(Text)
    emplacement: Mapped[str | None] = mapped_column(String(150))
    horaires_service: Mapped[str | None] = mapped_column(String(100))
    telephone_reversement: Mapped[str | None] = mapped_column(String(25))
    notifications_commandes: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("1")
    )
    utilisateur: Mapped[Utilisateur] = relationship(back_populates="profil_cantine")
