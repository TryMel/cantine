from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.dependances import obtenir_bdd
from app.modeles.commande import Commande, StatutPaiement
from app.modeles.universite import CampusUniversitaire, StatutUniversite, Universite
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur
from app.noyau.permissions import exiger_role
from app.schemas.universite import (
    CampusCreation,
    CampusPublic,
    UniversiteAdministration,
    UniversiteCreation,
    UniversiteModification,
    UniversiteStatutModification,
)
from app.schemas.utilisateur import UtilisateurPublic

routeur = APIRouter(prefix="/admin/universites", tags=["Administration des universités"])
exiger_admin = exiger_role(RoleUtilisateur.ADMIN)


def _universite_ou_404(bdd: Session, id_universite: int) -> Universite:
    universite = bdd.scalar(
        select(Universite)
        .options(selectinload(Universite.campus))
        .where(Universite.id_universite == id_universite)
    )
    if universite is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Université introuvable.")
    return universite


@routeur.post("", response_model=UniversiteAdministration, status_code=status.HTTP_201_CREATED)
def creer_universite(
    donnees: UniversiteCreation,
    bdd: Session = Depends(obtenir_bdd),
    _: UtilisateurPublic = Depends(exiger_admin),
) -> Universite:
    code = donnees.code_universite.strip().upper()
    if bdd.scalar(select(Universite.id_universite).where(Universite.code_universite == code)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Ce code université est déjà utilisé.")
    valeurs = donnees.model_dump(exclude={"campus"})
    valeurs["code_universite"] = code
    universite = Universite(**valeurs)
    universite.campus = [
        CampusUniversitaire(**campus.model_dump())
        for campus in donnees.campus
    ]
    bdd.add(universite)
    bdd.commit()
    return _universite_ou_404(bdd, universite.id_universite)


@routeur.get("", response_model=list[UniversiteAdministration])
def lister_universites(
    statut_filtre: StatutUniversite | None = Query(default=None, alias="statut"),
    ville: str | None = None,
    type_etablissement: str | None = None,
    recherche: str | None = None,
    bdd: Session = Depends(obtenir_bdd),
    _: UtilisateurPublic = Depends(exiger_admin),
) -> list[Universite]:
    requete = select(Universite).options(selectinload(Universite.campus))
    if statut_filtre is not None:
        requete = requete.where(Universite.statut == statut_filtre)
    if ville:
        requete = requete.where(func.lower(Universite.ville) == ville.strip().lower())
    if type_etablissement:
        requete = requete.where(Universite.type_etablissement == type_etablissement)
    if recherche:
        terme = f"%{recherche.strip().lower()}%"
        requete = requete.where(
            func.lower(Universite.nom_complet).like(terme)
            | func.lower(Universite.sigle).like(terme)
        )
    return list(bdd.scalars(requete.order_by(Universite.nom_complet)))


@routeur.get("/{id_universite}", response_model=UniversiteAdministration)
def obtenir_universite(
    id_universite: int,
    bdd: Session = Depends(obtenir_bdd),
    _: UtilisateurPublic = Depends(exiger_admin),
) -> Universite:
    return _universite_ou_404(bdd, id_universite)


@routeur.put("/{id_universite}", response_model=UniversiteAdministration)
def modifier_universite(
    id_universite: int,
    donnees: UniversiteModification,
    bdd: Session = Depends(obtenir_bdd),
    _: UtilisateurPublic = Depends(exiger_admin),
) -> Universite:
    universite = _universite_ou_404(bdd, id_universite)
    valeurs = donnees.model_dump(exclude_unset=True)
    if "code_universite" in valeurs and valeurs["code_universite"] is not None:
        code = valeurs["code_universite"].strip().upper()
        existante = bdd.scalar(
            select(Universite.id_universite).where(
                Universite.code_universite == code,
                Universite.id_universite != id_universite,
            )
        )
        if existante is not None:
            raise HTTPException(status.HTTP_409_CONFLICT, "Ce code université est déjà utilisé.")
        valeurs["code_universite"] = code
    for nom, valeur in valeurs.items():
        setattr(universite, nom, valeur)
    bdd.commit()
    return _universite_ou_404(bdd, id_universite)


@routeur.patch("/{id_universite}/statut", response_model=UniversiteAdministration)
def modifier_statut_universite(
    id_universite: int,
    donnees: UniversiteStatutModification,
    bdd: Session = Depends(obtenir_bdd),
    _: UtilisateurPublic = Depends(exiger_admin),
) -> Universite:
    universite = _universite_ou_404(bdd, id_universite)
    universite.statut = donnees.statut
    bdd.commit()
    return _universite_ou_404(bdd, id_universite)


@routeur.post(
    "/{id_universite}/campus",
    response_model=CampusPublic,
    status_code=status.HTTP_201_CREATED,
)
def ajouter_campus(
    id_universite: int,
    donnees: CampusCreation,
    bdd: Session = Depends(obtenir_bdd),
    _: UtilisateurPublic = Depends(exiger_admin),
) -> CampusUniversitaire:
    universite = _universite_ou_404(bdd, id_universite)
    campus = CampusUniversitaire(universite_id=universite.id_universite, **donnees.model_dump())
    bdd.add(campus)
    bdd.commit()
    bdd.refresh(campus)
    return campus


@routeur.get("/{id_universite}/statistiques")
def statistiques_universite(
    id_universite: int,
    bdd: Session = Depends(obtenir_bdd),
    _: UtilisateurPublic = Depends(exiger_admin),
) -> dict[str, int | str]:
    _universite_ou_404(bdd, id_universite)
    etudiants = bdd.scalar(
        select(func.count(Utilisateur.id)).where(
            Utilisateur.id_universite == id_universite,
            Utilisateur.role == RoleUtilisateur.ETUDIANT,
        )
    ) or 0
    cantines = bdd.scalar(
        select(func.count(Utilisateur.id)).where(
            Utilisateur.id_universite == id_universite,
            Utilisateur.role == RoleUtilisateur.DAME_CANTINE,
        )
    ) or 0
    commandes = bdd.scalar(
        select(func.count(Commande.id)).where(
            Commande.id_universite == id_universite,
            Commande.date_service == date.today(),
        )
    ) or 0
    chiffre_affaires = bdd.scalar(
        select(func.coalesce(func.sum(Commande.montant_total), 0)).where(
            Commande.id_universite == id_universite,
            Commande.statut_paiement == StatutPaiement.PAYE,
        )
    ) or Decimal("0.00")
    return {
        "nb_etudiants": etudiants,
        "nb_cantines": cantines,
        "commandes_du_jour": commandes,
        "chiffre_affaires_total": str(chiffre_affaires),
    }
