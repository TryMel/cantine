import asyncio
import json

from fastapi import HTTPException

from app.services.service_djamo import enregistrer_webhook_djamo


async def main() -> None:
    try:
        resultat = await enregistrer_webhook_djamo()
    except HTTPException as erreur:
        raise SystemExit(f"Échec de l'enregistrement du webhook : {erreur.detail}") from erreur
    print(json.dumps(resultat, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
