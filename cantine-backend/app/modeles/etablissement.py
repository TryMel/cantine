from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String, func, text
from sqlalchemy.orm import Mapped, mapped_column, synonym

from app.bdd.base import Base


class Etablissement(Base):
    __tablename__ = "etablissements"

    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str] = mapped_column(String(180), nullable=False)
    code_cantine: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    telephone: Mapped[str | None] = mapped_column(String(40))
    universite_id: Mapped[int | None] = mapped_column(
        "id_universite", ForeignKey("universites.id_universite"), index=True
    )
    id_universite = synonym("universite_id")
    campus_id: Mapped[int | None] = mapped_column(
        "id_campus", ForeignKey("campus_universitaires.id_campus"), index=True
    )
    id_campus = synonym("campus_id")
    est_actif: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=text("1"), nullable=False
    )
    cree_le: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
