from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.v1.routeur import routeur
from app.noyau.configuration import configuration
from app.services.service_fichier import DOSSIER_PLATS

application = FastAPI(
    title="Gestion de cantine",
    description="API de gestion des menus, commandes, tickets et soldes de cantine.",
    version="1.0.0",
)
application.add_middleware(
    CORSMiddleware,
    allow_origins=[configuration.url_frontend],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
application.add_middleware(GZipMiddleware, minimum_size=1000)
DOSSIER_PLATS.mkdir(parents=True, exist_ok=True)
application.mount("/televersements/plats", StaticFiles(directory=DOSSIER_PLATS), name="images-plats")
application.include_router(routeur)


@application.get("/sante", tags=["Santé"])
def sante() -> dict[str, str]:
    return {"statut": "operationnel"}
