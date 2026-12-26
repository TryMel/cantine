from datetime import datetime

from sqlalchemy import Boolean, DateTime, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.bdd.base import Base


class Etablissement(Base):
    __tablename__ = "etablissements"

    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str] = mapped_column(String(180), nullable=False)
    code_cantine: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    telephone: Mapped[str | None] = mapped_column(String(40))
    est_actif: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=text("1"), nullable=False
    )
    cree_le: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
