from datetime import date, datetime, time

from pydantic import BaseModel, ConfigDict, Field, model_validator


class HoraireServiceModification(BaseModel):
    date_service: date
    est_ouvert: bool
    heure_debut: time | None = None
    heure_fin: time | None = None

    @model_validator(mode="after")
    def verifier_heures(self):
        if self.est_ouvert and (
            self.heure_debut is None
            or self.heure_fin is None
            or self.heure_debut >= self.heure_fin
        ):
            raise ValueError("Une journée ouverte doit avoir des heures valides.")
        if not self.est_ouvert:
            self.heure_debut = None
            self.heure_fin = None
        return self


class HoraireServiceLecture(BaseModel):
    id: int
    date_service: date
    est_ouvert: bool
    heure_debut: time | None
    heure_fin: time | None

    model_config = ConfigDict(from_attributes=True)


class DemandeReversementCreation(BaseModel):
    montant: int = Field(gt=0, le=100_000_000)


class DemandeReversementAction(BaseModel):
    statut: str = Field(pattern="^(EFFECTUE|REFUSE)$")
    motif: str | None = Field(default=None, max_length=500)


class DemandeReversementLecture(BaseModel):
    id: int
    utilisateur_id: int
    nom_cantine: str | None = None
    nom_responsable: str | None = None
    montant: int
    numero_reception: str
    statut: str
    motif: str | None
    cree_le: datetime
    traitee_le: datetime | None

    model_config = ConfigDict(from_attributes=True)
