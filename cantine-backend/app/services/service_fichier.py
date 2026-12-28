from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

from app.noyau.configuration import configuration

DOSSIER_PLATS = Path(__file__).resolve().parents[2] / "televersements" / "plats"
DOSSIER_PROFILS = Path(__file__).resolve().parents[2] / "televersements" / "profils"
TYPES_IMAGES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}
SIGNATURES_IMAGES = {
    ".jpg": lambda contenu: contenu.startswith(b"\xff\xd8\xff"),
    ".jpeg": lambda contenu: contenu.startswith(b"\xff\xd8\xff"),
    ".png": lambda contenu: contenu.startswith(b"\x89PNG\r\n\x1a\n"),
    ".webp": lambda contenu: (
        len(contenu) >= 12 and contenu[:4] == b"RIFF" and contenu[8:12] == b"WEBP"
    ),
}


async def enregistrer_image_plat(fichier: UploadFile) -> str:
    extension = Path(fichier.filename or "").suffix.lower()
    if extension not in TYPES_IMAGES or fichier.content_type != TYPES_IMAGES[extension]:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Format image accepté : JPEG, PNG ou WebP.")
    contenu = await fichier.read(configuration.taille_max_image_mo * 1024 * 1024 + 1)
    if len(contenu) > configuration.taille_max_image_mo * 1024 * 1024:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "L'image dépasse la taille maximale autorisée.")
    if not contenu:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Le fichier image est vide.")
    if not SIGNATURES_IMAGES[extension](contenu):
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Le contenu du fichier ne correspond pas à son format.")
    DOSSIER_PLATS.mkdir(parents=True, exist_ok=True)
    nom_fichier = f"{uuid4().hex}{extension}"
    chemin = DOSSIER_PLATS / nom_fichier
    chemin.write_bytes(contenu)
    return f"/televersements/plats/{nom_fichier}"


async def enregistrer_image_profil(fichier: UploadFile) -> str:
    extension = Path(fichier.filename or "").suffix.lower()
    if extension not in TYPES_IMAGES or fichier.content_type != TYPES_IMAGES[extension]:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            "Format image accepté : JPEG, PNG ou WebP.",
        )
    contenu = await fichier.read(3 * 1024 * 1024 + 1)
    if len(contenu) > 3 * 1024 * 1024:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            "L'image dépasse la taille maximale de 3 Mo.",
        )
    if not contenu or not SIGNATURES_IMAGES[extension](contenu):
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            "Le contenu du fichier ne correspond pas à son format.",
        )
    DOSSIER_PROFILS.mkdir(parents=True, exist_ok=True)
    nom_fichier = f"{uuid4().hex}{extension}"
    chemin = DOSSIER_PROFILS / nom_fichier
    chemin.write_bytes(contenu)
    return f"/televersements/profils/{nom_fichier}"
