from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, Field

from app.modeles.commande import StatutCommande, StatutPaiement, TypeCommande


class ArticleCommandeCreation(BaseModel):
    plat_id: int
    quantite: int = Field(gt=0, le=100)


class CommandeCreation(BaseModel):
    type_commande: TypeCommande
    articles: Annotated[list[ArticleCommandeCreation], Field(min_length=1, max_length=20)]
    operateur: str = "SIMULATION"
    est_cadeau: bool = False
    alias_destinataire: str | None = Field(
        default=None, min_length=3, max_length=30, pattern=r"^[A-Za-z0-9._-]+$"
    )
    destinataire_nom: str | None = Field(default=None, max_length=150)
    destinataire_contact: str | None = Field(default=None, max_length=80)
    message_cadeau: str | None = Field(default=None, max_length=255)
    utiliser_bonus: bool = False


class ArticleCommandePublic(BaseModel):
    plat_id: int
    nom_plat: str
    quantite: int
    prix_unitaire: Decimal


class CommandePublic(BaseModel):
    id: int
    code_ticket: str | None
    etudiant_id: int
    nom_etudiant: str
    destinataire_id: int | None = None
    type_commande: TypeCommande
    date_service: date
    montant_total: Decimal
    remise_parrainage: Decimal = Decimal("0.00")
    est_cadeau: bool = False
    destinataire_nom: str | None = None
    destinataire_contact: str | None = None
    message_cadeau: str | None = None
    statut_paiement: StatutPaiement
    statut: StatutCommande
    valide_par: int | None
    valide_le: datetime | None
    cree_le: datetime
    articles: list[ArticleCommandePublic]
