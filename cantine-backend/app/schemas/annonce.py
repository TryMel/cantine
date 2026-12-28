from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class AnnoncePlateformeCreation(BaseModel):
    titre: str = Field(min_length=3, max_length=120)
    contenu: str = Field(min_length=3, max_length=5000)


class AnnoncePlateformeStatut(BaseModel):
    est_active: bool


class AnnoncePlateformeLecture(BaseModel):
    id: int
    titre: str
    contenu: str
    est_active: bool
    cree_le: datetime

    model_config = ConfigDict(from_attributes=True)
