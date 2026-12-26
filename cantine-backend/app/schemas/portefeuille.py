from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.modeles.portefeuille import TypeTransaction


class PortefeuillePublic(BaseModel):
    solde_valide: Decimal
    solde_en_attente: Decimal
    modifie_le: datetime

    model_config = ConfigDict(from_attributes=True)


class TransactionPortefeuillePublic(BaseModel):
    id: int
    commande_id: int | None
    type_transaction: TypeTransaction
    montant: Decimal
    description: str
    cree_le: datetime

    model_config = ConfigDict(from_attributes=True)


class ReversementCreation(BaseModel):
    personnel_id: int
    montant: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    description: str = Field(min_length=3, max_length=255)
