from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.bdd.base import Base


class ParametreSysteme(Base):
    __tablename__ = "parametres_systeme"

    id: Mapped[int] = mapped_column(primary_key=True)
    cle: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    valeur: Mapped[str] = mapped_column(String(255), nullable=False)
