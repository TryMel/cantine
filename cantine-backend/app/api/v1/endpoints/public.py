from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.dependances import obtenir_bdd
from app.modeles.categorie import Categorie
from app.modeles.etablissement import Etablissement
from app.modeles.horaire_service import HoraireServiceCantine
from app.modeles.plat import Plat
from app.modeles.utilisateur import ProfilCantine
from app.modeles.universite import StatutUniversite, Universite
from app.noyau.configuration import configuration
from app.schemas.plat import PlatPublicLecture
from app.schemas.universite import CampusPublic, UniversitePublique
from app.services import service_admin

routeur = APIRouter(prefix="/public", tags=["Public"])

NIVEAUX_ETUDE = (
    "BTS 1",
    "BTS 2",
    "Licence 1",
    "Licence 2",
    "Licence 3",
    "Master 1",
    "Master 2",
    "Doctorat",
)
FILIERES_PAR_NIVEAU = {
    niveau: filieres
    for niveau, filieres in {
        "BTS 1": ("Informatique", "Gestion commerciale", "Comptabilité", "Communication"),
        "BTS 2": ("Informatique", "Gestion commerciale", "Comptabilité", "Communication"),
        "Licence 1": ("Informatique", "Droit", "Économie", "Gestion", "Communication"),
        "Licence 2": ("Informatique", "Droit", "Économie", "Gestion", "Communication"),
        "Licence 3": ("Informatique", "Droit", "Économie", "Gestion", "Communication"),
        "Master 1": ("Informatique", "Droit", "Économie", "Gestion", "Communication"),
        "Master 2": ("Informatique", "Droit", "Économie", "Gestion", "Communication"),
        "Doctorat": ("Informatique", "Droit", "Économie", "Gestion", "Communication"),
    }.items()
}
PREFERENCES_ALIMENTAIRES = (
    "Végétarien",
    "Végétalien",
    "Halal",
    "Sans porc",
    "Sans piment",
    "Sans gluten",
    "Sans lactose",
)
ALLERGIES_ALIMENTAIRES = (
    "Arachide",
    "Fruits à coque",
    "Fruits de mer",
    "Poisson",
    "Œuf",
    "Lait",
    "Gluten",
    "Soja",
    "Sésame",
)
GROUPES_SANGUINS = ("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-")


@routeur.get("/universites", response_model=list[UniversitePublique])
def lister_universites_publiques(
    bdd: Session = Depends(obtenir_bdd),
) -> list[dict[str, object]]:
    liste = list(
        bdd.scalars(
            select(Universite)
            .options(selectinload(Universite.campus))
            .where(Universite.statut == StatutUniversite.ACTIVE)
            .order_by(func.lower(Universite.nom_complet))
        )
    )
    return [
        {
            "id_universite": universite.id_universite,
            "code_universite": universite.code_universite,
            "sigle": universite.sigle,
            "nom_complet": universite.nom_complet,
            "ville": universite.ville,
            "logo_url": universite.logo_url,
            "heure_limite_reservation_j1": universite.heure_limite_reservation_j1,
            "campus": [
                CampusPublic.model_validate(campus)
                for campus in universite.campus
                if campus.est_actif
            ],
        }
        for universite in liste
    ]


@routeur.get("/options-etudiant")
def options_profil_etudiant() -> dict[str, object]:
    return {
        "niveaux": list(NIVEAUX_ETUDE),
        "filieres_par_niveau": FILIERES_PAR_NIVEAU,
        "preferences_alimentaires": list(PREFERENCES_ALIMENTAIRES),
        "allergies": list(ALLERGIES_ALIMENTAIRES),
        "groupes_sanguins": list(GROUPES_SANGUINS),
    }


@routeur.get("/config")
def config_publique(bdd: Session = Depends(obtenir_bdd)) -> dict[str, object]:
    heure_limite = service_admin.obtenir_parametre(bdd, "HEURE_LIMITE_RESERVATION", "20:00")
    achats_directs = service_admin.obtenir_parametre(bdd, "ACHATS_DIRECTS_ACTIFS", "true")
    return {
        "heure_limite_reservation": heure_limite,
        "achats_directs_actifs": achats_directs.lower() == "true",
        "mode_simulation_actif": configuration.mode_simulation_autorise,
        "djamo_configure": configuration.djamo_configure,
    }


@routeur.get("/etablissements")
def lister_etablissements_publics(bdd: Session = Depends(obtenir_bdd)) -> list[dict[str, object]]:
    etabs = list(
        bdd.scalars(
            select(Etablissement)
            .where(Etablissement.est_actif.is_(True))
            .order_by(Etablissement.nom)
        )
    )
    return [
        {
            "id": e.id,
            "nom": e.nom,
            "code_cantine": e.code_cantine,
        }
        for e in etabs
    ]


@routeur.get("/menu", response_model=list[PlatPublicLecture])
def menu_public(
    id_universite: int | None = Query(default=None, gt=0),
    universite_id: int | None = Query(default=None, gt=0, deprecated=True),
    bdd: Session = Depends(obtenir_bdd),
) -> list[dict[str, object]]:
    if id_universite is not None and universite_id is not None and id_universite != universite_id:
        raise HTTPException(
            status_code=400,
            detail="Les filtres d'université ne peuvent pas être différents.",
        )
    filtre_universite = id_universite or universite_id
    aujourd_hui = date.today()
    requete = (
        select(
            Plat,
            Universite.id_universite,
            Universite.nom_complet,
            Universite.localisation,
            Universite.code_universite,
            Universite.sigle,
            HoraireServiceCantine.heure_debut,
            HoraireServiceCantine.heure_fin,
            ProfilCantine.nom_cantine,
        )
        .join(Universite, Universite.id_universite == Plat.universite_id)
        .outerjoin(
            HoraireServiceCantine,
            and_(
                HoraireServiceCantine.utilisateur_id == Plat.cree_par,
                HoraireServiceCantine.date_service == Plat.date_service,
            ),
        )
        .outerjoin(ProfilCantine, ProfilCantine.utilisateur_id == Plat.cree_par)
        .where(
            Plat.est_disponible.is_(True),
            Plat.date_service.in_((aujourd_hui, aujourd_hui + timedelta(days=1))),
            Plat.quantite_restante > Plat.quantite_reservee,
            Universite.statut == StatutUniversite.ACTIVE,
            or_(
                HoraireServiceCantine.id.is_(None),
                HoraireServiceCantine.est_ouvert.is_(True),
            ),
        )
        .order_by(Plat.date_service, Plat.categorie_id, Plat.nom)
    )
    if filtre_universite is not None:
        requete = requete.where(Plat.universite_id == filtre_universite)
    lignes = list(bdd.execute(requete))
    plats = [ligne[0] for ligne in lignes]
    if not plats:
        return []
    categories = {
        cat.id: cat.nom
        for cat in bdd.scalars(
            select(Categorie).where(Categorie.id.in_({plat.categorie_id for plat in plats}))
        )
    }
    return [
        {
            "id": plat.id,
            "categorie_id": plat.categorie_id,
            "nom_categorie": categories.get(plat.categorie_id),
            "nom_cantine": nom_cantine,
            "universite_id": id_universite,
            "id_universite": id_universite,
            "code_universite": code_universite,
            "sigle_universite": sigle_universite,
            "nom_universite": nom_universite,
            "localisation_universite": localisation,
            "heure_debut_service": heure_debut,
            "heure_fin_service": heure_fin,
            "nom": plat.nom,
            "description": plat.description,
            "url_image": plat.url_image,
            "prix": plat.prix,
            "reduction_pourcent": plat.reduction_pourcent,
            "prix_final": plat.prix_final,
            "date_service": plat.date_service,
            "quantite_restante": plat.quantite_restante - plat.quantite_reservee,
            "est_disponible": plat.est_disponible,
        }
        for (
            plat,
            id_universite,
            nom_universite,
            localisation,
            code_universite,
            sigle_universite,
            heure_debut,
            heure_fin,
            nom_cantine,
        ) in lignes
    ]
