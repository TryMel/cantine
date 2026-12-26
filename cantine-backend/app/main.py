from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.api.v1.routeur import routeur
from app.bdd.session import SessionLocale
from app.noyau.configuration import configuration
from app.services.service_fichier import DOSSIER_PLATS

application = FastAPI(
    title="Gestion de cantine",
    description="API de gestion des menus, commandes, tickets et soldes de cantine.",
    version="2.0.0",
)
application.add_middleware(
    CORSMiddleware,
    allow_origins=configuration.origines_cors,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)
application.add_middleware(GZipMiddleware, minimum_size=1000)


@application.middleware("http")
async def ajouter_entetes_securite(requete: Request, appel_suivant):
    reponse = await appel_suivant(requete)
    reponse.headers.setdefault("X-Content-Type-Options", "nosniff")
    reponse.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    reponse.headers.setdefault("X-Frame-Options", "DENY")
    reponse.headers.setdefault("Permissions-Policy", "camera=(self), microphone=(), geolocation=()")
    return reponse


DOSSIER_PLATS.mkdir(parents=True, exist_ok=True)
application.mount("/televersements/plats", StaticFiles(directory=DOSSIER_PLATS), name="images-plats")
application.include_router(routeur)


@application.get("/sante", tags=["Santé"])
def sante() -> dict[str, str]:
    return {"statut": "operationnel"}


@application.get("/sante/detail", tags=["Santé"])
def sante_detail():
    try:
        with SessionLocale() as bdd:
            bdd.execute(text("SELECT 1"))
        return {
            "statut": "operationnel",
            "base_de_donnees": "connectee",
            "environnement": configuration.environnement,
            "version": "2.0.0",
        }
    except Exception:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "statut": "degrade",
                "base_de_donnees": "indisponible",
                "environnement": configuration.environnement,
            },
        )
