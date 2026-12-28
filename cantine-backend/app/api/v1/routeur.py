from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    annonces,
    auth,
    cantine,
    commandes,
    compte,
    horaires,
    notifications,
    paiements,
    plats,
    public,
    universites,
    webhooks,
)

routeur = APIRouter(prefix="/api/v1")
routeur.include_router(auth.routeur)
routeur.include_router(plats.routeur)
routeur.include_router(commandes.routeur)
routeur.include_router(paiements.routeur)
routeur.include_router(public.routeur)
routeur.include_router(webhooks.routeur)
routeur.include_router(cantine.routeur)
routeur.include_router(admin.routeur)
routeur.include_router(universites.routeur)
routeur.include_router(compte.routeur)
routeur.include_router(notifications.routeur)
routeur.include_router(horaires.routeur)
routeur.include_router(annonces.routeur)
