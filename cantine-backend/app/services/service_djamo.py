import base64
import hashlib
import hmac
from typing import Any
from urllib.parse import quote, urlparse

import httpx
from fastapi import HTTPException, status

from app.noyau.configuration import configuration


def verifier_configuration_djamo() -> None:
    if not configuration.djamo_api_key.get_secret_value() or not configuration.djamo_company_id:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "Le paiement Djamo n'est pas configuré. Ajoutez les identifiants Djamo au fichier .env.",
        )


def _entetes_djamo() -> dict[str, str]:
    verifier_configuration_djamo()
    return {
        "Authorization": f"Bearer {configuration.djamo_api_key.get_secret_value()}",
        "X-Company-Id": configuration.djamo_company_id,
        "Content-Type": "application/json",
    }


async def _requete_djamo(
    methode: str, chemin: str, contenu: dict[str, Any] | None = None
) -> dict[str, Any]:
    url = f"{configuration.djamo_base_url.rstrip('/')}{chemin}"
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            reponse = await client.request(
                methode,
                url,
                headers=_entetes_djamo(),
                json=contenu,
            )
            reponse.raise_for_status()
            resultat = reponse.json()
    except httpx.TimeoutException as erreur:
        raise HTTPException(
            status.HTTP_504_GATEWAY_TIMEOUT, "Djamo n'a pas répondu dans le délai imparti."
        ) from erreur
    except httpx.HTTPStatusError as erreur:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "Djamo a refusé la requête de paiement."
        ) from erreur
    except httpx.RequestError as erreur:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "Le service Djamo est momentanément injoignable."
        ) from erreur
    except ValueError as erreur:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "La réponse reçue de Djamo est illisible."
        ) from erreur
    if not isinstance(resultat, dict):
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Réponse Djamo invalide.")
    return resultat


async def creer_charge_djamo(
    montant: int,
    reference_externe: str,
    description: str,
    metadonnees: dict[str, Any],
) -> dict[str, Any]:
    reference = quote(reference_externe, safe="")
    contenu = {
        "amount": montant,
        "externalId": reference_externe,
        "description": description,
        "metadata": metadonnees,
        "onCompletedRedirectionUrl": (
            f"{configuration.frontend_public_url.rstrip('/')}/paiement/succes?ref={reference}"
        ),
        "onCanceledRedirectionUrl": (
            f"{configuration.frontend_public_url.rstrip('/')}/paiement/annule?ref={reference}"
        ),
    }
    resultat = await _requete_djamo("POST", "/v1/charges", contenu)
    if not all(isinstance(resultat.get(cle), str) and resultat[cle] for cle in ("id", "paymentUrl", "status")):
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Djamo a renvoyé une charge incomplète.")
    return resultat


async def verifier_charge_djamo(id_charge: str) -> dict[str, Any]:
    return await _requete_djamo("GET", f"/v1/charges/{quote(id_charge, safe='')}")


async def rembourser_charge_djamo(
    id_charge: str, montant: int | None = None
) -> dict[str, Any]:
    contenu = {} if montant is None else {"amount": montant}
    return await _requete_djamo(
        "POST",
        f"/v1/charges/{quote(id_charge, safe='')}/refund",
        contenu,
    )


async def enregistrer_webhook_djamo() -> dict[str, Any]:
    verifier_configuration_djamo()
    analyse = urlparse(configuration.backend_public_url)
    hote = (analyse.hostname or "").lower()
    if (
        analyse.scheme != "https"
        or not hote
        or hote in {"localhost", "127.0.0.1", "::1"}
        or hote.endswith(".localhost")
        or hote.endswith(".local")
    ):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "BACKEND_PUBLIC_URL doit être une URL publique HTTPS (par exemple un tunnel ngrok).",
        )
    return await _requete_djamo(
        "POST",
        "/v1/webhooks",
        {
            "topic": "charge/events",
            "url": f"{configuration.backend_public_url.rstrip('/')}/api/v1/webhooks/djamo",
        },
    )


async def simuler_paiement_staging(id_charge: str, telephone: str) -> dict[str, Any]:
    if configuration.djamo_env != "staging":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "La simulation de paiement est disponible uniquement dans l'environnement staging.",
        )
    return await _requete_djamo(
        "POST",
        f"/v1/charges/{quote(id_charge, safe='')}/pay",
        {"recipientMsisdn": telephone},
    )


def verifier_signature_webhook(corps_brut: bytes, signature_recue: str) -> bool:
    secret = configuration.djamo_webhook_secret.get_secret_value()
    if not secret or not signature_recue:
        return False
    empreinte = hmac.new(secret.encode("utf-8"), corps_brut, hashlib.sha256).digest()
    signature_calculee = base64.b64encode(empreinte).decode("utf-8")
    return hmac.compare_digest(signature_calculee, signature_recue)
