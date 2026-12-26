from datetime import datetime
from enum import Enum

from sqlalchemy import Boolean, DateTime, Enum as EnumSQL, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.bdd.base import Base


class RoleUtilisateur(str, Enum):
    ETUDIANT = "ETUDIANT"
    DAME_CANTINE = "DAME_CANTINE"
    ADMIN = "ADMIN"


class Utilisateur(Base):
    __tablename__ = "utilisateurs"

    id: Mapped[int] = mapped_column(primary_key=True)
    nom_complet: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    matricule_etudiant: Mapped[str | None] = mapped_column(String(80), unique=True)
    mot_de_passe_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[RoleUtilisateur] = mapped_column(
        EnumSQL(RoleUtilisateur, name="role_utilisateur"), nullable=False
    )
    est_actif: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=text("1"), nullable=False
    )
    cree_le: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    modifie_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )
