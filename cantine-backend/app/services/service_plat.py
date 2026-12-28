from datetime import date, timedelta

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.depots import depot_plat
from app.modeles.categorie import Categorie
from app.modeles.plat import Plat
from app.modeles.universite import StatutUniversite, Universite
from app.modeles.utilisateur import Utilisateur
from app.schemas.plat import PlatCreation, PlatModification


def lister_plats(
    bdd: Session, jour: date, universite_id: int | None = None
) -> list[Plat]:
    if jour not in (date.today(), date.today() + timedelta(days=1)):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Seuls aujourd'hui et demain sont consultables.")
    return depot_plat.lister_disponibles(bdd, jour, universite_id)

def creer_plat(
    bdd: Session,
    personnel_id: int,
    donnees: PlatCreation,
    universite_id: int | None,
    administrateur: bool = False,
) -> Plat:
    if donnees.date_service not in (date.today(), date.today() + timedelta(days=1)):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La date doit être aujourd'hui ou demain.")
    if donnees.max_par_personne > donnees.quantite_totale:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "La limite par personne ne peut pas dépasser le nombre total de parts.",
        )
    if bdd.get(Categorie, donnees.categorie_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Catégorie introuvable.")
    if administrateur:
        universite_id = donnees.id_universite
    elif universite_id is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Aucune université n'est associée à ce compte.")
    universite = bdd.get(Universite, universite_id)
    if universite is None or universite.statut != StatutUniversite.ACTIVE:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "L'université est introuvable ou inactive.")
    createur = bdd.get(Utilisateur, personnel_id)
    if createur is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Compte de cantine introuvable.")
    if not administrateur and createur.universite_id != universite_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Le plat ne peut être publié que dans votre université.")
    plat = Plat(
        cree_par=personnel_id,
        universite_id=universite_id,
        categorie_id=donnees.categorie_id,
        nom=donnees.nom.strip(),
        description=donnees.description.strip() if donnees.description else None,
        url_image=donnees.url_image,
        prix=donnees.prix,
        reduction_pourcent=donnees.reduction_pourcent,
        date_service=donnees.date_service,
        quantite_totale=donnees.quantite_totale,
        quantite_restante=donnees.quantite_totale,
        max_par_personne=donnees.max_par_personne,
    )
    bdd.add(plat)
    bdd.commit()
    bdd.refresh(plat)
    return plat


def modifier_plat(
    bdd: Session,
    plat_id: int,
    personnel_id: int,
    changements: PlatModification,
    administrateur: bool = False,
) -> Plat:
    plat = bdd.scalar(select(Plat).where(Plat.id == plat_id).with_for_update())
    if plat is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Plat introuvable.")
    if plat.cree_par != personnel_id and not administrateur:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Ce plat ne vous appartient pas.")
    valeurs = changements.model_dump(exclude_unset=True)
    if "categorie_id" in valeurs:
        if valeurs["categorie_id"] is None or bdd.get(Categorie, valeurs["categorie_id"]) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Catégorie introuvable.")
    if "date_service" in valeurs:
        jour = valeurs["date_service"]
        if jour is None or jour not in (date.today(), date.today() + timedelta(days=1)):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "La date doit être aujourd'hui ou demain.")
    vendues = plat.quantite_totale - plat.quantite_restante
    nouveau_total = valeurs.get("quantite_totale", plat.quantite_totale)
    if "quantite_totale" in valeurs and nouveau_total < vendues + plat.quantite_reservee:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Le stock total ne peut être inférieur aux parts déjà vendues ou réservées.",
        )
    if "quantite_restante" in valeurs:
        nouveau_restant = valeurs["quantite_restante"]
        if nouveau_restant > nouveau_total:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Le stock restant ne peut dépasser le stock total.",
            )
        if nouveau_restant < plat.quantite_reservee:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Le stock restant ne peut être inférieur aux portions déjà réservées.",
            )
    elif "quantite_totale" in valeurs:
        valeurs["quantite_restante"] = nouveau_total - vendues
    if valeurs.get("est_disponible") is True:
        date_publication = valeurs.get("date_service", plat.date_service)
        if date_publication not in (date.today(), date.today() + timedelta(days=1)):
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "La date doit être aujourd'hui ou demain pour publier le produit.",
            )
        quantite_disponible = valeurs.get(
            "quantite_restante", plat.quantite_restante
        ) - plat.quantite_reservee
        if quantite_disponible <= 0:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "Le produit ne peut pas être publié sans stock disponible.",
            )
    if "nom" in valeurs and valeurs["nom"] is not None:
        valeurs["nom"] = valeurs["nom"].strip()
    if "description" in valeurs and valeurs["description"] is not None:
        valeurs["description"] = valeurs["description"].strip() or None
    for cle, valeur in valeurs.items():
        setattr(plat, cle, valeur)
    if plat.quantite_restante - plat.quantite_reservee <= 0 and "est_disponible" not in valeurs:
        plat.est_disponible = False
    bdd.commit()
    bdd.refresh(plat)
    return plat


def desactiver_plat(
    bdd: Session, plat_id: int, personnel_id: int, administrateur: bool = False
) -> None:
    plat = bdd.get(Plat, plat_id)
    if plat is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Plat introuvable.")
    if plat.cree_par != personnel_id and not administrateur:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Ce plat ne vous appartient pas.")
    plat.est_disponible = False
    bdd.commit()


def lister_categories(bdd: Session) -> list[Categorie]:
    return list(bdd.scalars(select(Categorie).order_by(Categorie.nom)))


def creer_categorie(bdd: Session, nom: str) -> Categorie:
    propre = nom.strip()
    if bdd.scalar(select(Categorie.id).where(Categorie.nom == propre)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Cette catégorie existe déjà.")
    categorie = Categorie(nom=propre)
    bdd.add(categorie)
    bdd.commit()
    bdd.refresh(categorie)
    return categorie
