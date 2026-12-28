from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NotificationLecture(BaseModel):
    id: int
    type_notification: str
    titre: str
    message: str
    lien: str | None
    est_lue: bool
    cree_le: datetime

    model_config = ConfigDict(from_attributes=True)
