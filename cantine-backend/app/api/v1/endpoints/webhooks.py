import json
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.services.service_djamo import verifier_signature_webhook
from app.services.service_paiement import traiter_evenement_djamo

routeur = APIRouter(prefix="/webhooks", tags=["Webhooks"])


@routeur.post("/djamo")
async def webhook_djamo(
    requete: Request,
    bdd: Session = Depends(obtenir_bdd),
    signature: str | None = Header(default=None, alias="x-djamo-hmac-sha256"),
) -> dict[str, bool]:
    corps_brut = await requete.body()
    if not signature or not verifier_signature_webhook(corps_brut, signature):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Signature Djamo invalide.")
    try:
        charge = json.loads(corps_brut)
    except (json.JSONDecodeError, UnicodeDecodeError) as erreur:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Corps webhook JSON invalide.") from erreur
    if not isinstance(charge, dict) or charge.get("topic") != "charge/events":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Événement Djamo non pris en charge.")
    evenement: Any = charge.get("data")
    if not isinstance(evenement, dict):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Données de paiement Djamo invalides.")
    traiter_evenement_djamo(bdd, evenement)
    return {"recu": True}
