from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.modeles.paiement import OperateurPaiement, StatutTransaction


class PaiementPublic(BaseModel):
    id: int
    commande_id: int
    etudiant_id: int
    montant: Decimal
    operateur: OperateurPaiement
    reference_operateur: str
    statut: StatutTransaction
    paye_le: datetime | None
    id_charge_djamo: str | None
    reference_externe: str
    url_paiement: str | None
    statut_djamo: str
    cree_le: datetime
    modifie_le: datetime

    model_config = ConfigDict(from_attributes=True)


class PaiementWebhook(BaseModel):
    topic: str
    data: dict[str, object]


class PaiementInitialisation(BaseModel):
    url_paiement: str
    reference: str
    id_charge: str


class PaiementStatutPublic(BaseModel):
    statut: str
    code_ticket: str | None
    commande_id: int


class PaiementRemboursement(BaseModel):
    montant: int | None = None


class PaiementStaging(BaseModel):
    telephone: str = Field(pattern=r"^\+?[0-9]{10,15}$")
