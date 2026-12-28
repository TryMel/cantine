from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    func,
    text,
    event,
)
from sqlalchemy.orm import Mapped, mapped_column, synonym
from sqlalchemy import event

from app.bdd.base import Base


class Plat(Base):
    __tablename__ = "plats"
    __table_args__ = (
        Index("ix_plats_date_disponible", "date_service", "est_disponible"),
        Index("ix_plats_createur_date", "cree_par", "date_service"),
        Index("ix_plats_universite_disponible", "id_universite", "est_disponible"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    universite_id: Mapped[int] = mapped_column(
        "id_universite", ForeignKey("universites.id_universite"), nullable=False
    )
    id_universite = synonym("universite_id")
    cree_par: Mapped[int] = mapped_column(ForeignKey("utilisateurs.id"), nullable=False)
    categorie_id: Mapped[int] = mapped_column(ForeignKey("categories.id"), nullable=False)
    nom: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    url_image: Mapped[str | None] = mapped_column(String(500))
    prix: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    reduction_pourcent: Mapped[int] = mapped_column(
        Integer, default=0, server_default=text("0"), nullable=False
    )
    date_service: Mapped[date] = mapped_column(Date, nullable=False)
    quantite_totale: Mapped[int] = mapped_column(Integer, nullable=False)
    quantite_restante: Mapped[int] = mapped_column(Integer, nullable=False)
    quantite_reservee: Mapped[int] = mapped_column(
        Integer, default=0, server_default=text("0"), nullable=False
    )
    max_par_personne: Mapped[int] = mapped_column(
        Integer, default=1, server_default=text("1"), nullable=False
    )
    est_disponible: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=text("1"), nullable=False
    )
    cree_le: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    modifie_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    @property
    def prix_final(self) -> Decimal:
        if not self.reduction_pourcent or self.reduction_pourcent <= 0:
            return self.prix
        facteur = Decimal(100 - min(80, self.reduction_pourcent)) / Decimal(100)
        return (self.prix * facteur).quantize(Decimal("1"))


@event.listens_for(Plat, "before_insert")
def renseigner_universite_plat(mapper, connexion, plat: Plat) -> None:
    if plat.universite_id is not None:
        return
    universite_id = connexion.execute(
        text("SELECT id_universite FROM utilisateurs WHERE id = :utilisateur_id"),
        {"utilisateur_id": plat.cree_par},
    ).scalar()
    if universite_id is None:
        universite_id = connexion.execute(
            text("SELECT id_universite FROM universites ORDER BY id_universite LIMIT 1")
        ).scalar()
        if universite_id is None:
            connexion.execute(
                text(
                    "INSERT INTO universites "
                    "(code_universite, nom_complet, sigle, type_etablissement, pays, ville, "
                    "heure_limite_reservation_j1, commission_plateforme, statut) "
                    "VALUES ('UNIV-DEFAUT', 'Université principale', 'UNIV', 'privee', "
                    "'Côte d''Ivoire', 'Abidjan', '20:00:00', 0, 'active')"
                )
            )
            universite_id = connexion.execute(
                text(
                    "SELECT id_universite FROM universites "
                    "WHERE code_universite = 'UNIV-DEFAUT'"
                )
            ).scalar()
        connexion.execute(
            text("UPDATE utilisateurs SET id_universite = :universite_id WHERE id = :utilisateur_id"),
            {"universite_id": universite_id, "utilisateur_id": plat.cree_par},
        )
    if universite_id is not None:
        plat.universite_id = universite_id
