import csv
import io
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.commande import Commande, StatutCommande
from app.modeles.etablissement import Etablissement
from app.modeles.journal_audit import JournalAudit
from app.modeles.paiement import Paiement, StatutTransaction
from app.modeles.plat import Plat
from app.modeles.portefeuille import PortefeuilleCantine
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur
from app.noyau.permissions import exiger_role
from app.schemas.portefeuille import ReversementCreation, TransactionPortefeuillePublic
from app.schemas.horaire_service import (
    DemandeReversementAction,
    DemandeReversementLecture,
)
from app.schemas.utilisateur import (
    ModificationActivation,
    UtilisateurAdministration,
    UtilisateurPublic,
)
from app.services import service_admin, service_portefeuille, service_reversement
from app.services.service_paiement import rembourser_paiement_djamo

routeur = APIRouter(prefix="/admin", tags=["Administration"])
exiger_admin = exiger_role(RoleUtilisateur.ADMIN)


class HeureLimiteModification(BaseModel):
    heure: str = Field(pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")


class ActivationAchatsDirects(BaseModel):
    actif: bool


@routeur.get("/resume")
def resume(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
) -> dict[str, object]:
    del utilisateur
    nb_utilisateurs = bdd.scalar(select(func.count(Utilisateur.id))) or 0
    nb_etablissements = bdd.scalar(select(func.count(Etablissement.id))) or 0
    nb_etudiants_actifs = (
        bdd.scalar(
            select(func.count(Utilisateur.id)).where(
                Utilisateur.role == RoleUtilisateur.ETUDIANT,
                Utilisateur.est_actif.is_(True),
            )
        )
        or 0
    )
    nb_commandes_servies = (
        bdd.scalar(select(func.count(Commande.id)).where(Commande.statut == StatutCommande.SERVI))
        or 0
    )
    nb_commandes_attente = (
        bdd.scalar(
            select(func.count(Commande.id)).where(Commande.statut == StatutCommande.EN_ATTENTE)
        )
        or 0
    )
    volume_paye = (
        bdd.scalar(
            select(func.coalesce(func.sum(Paiement.montant), 0)).where(
                Paiement.statut == StatutTransaction.REUSSI
            )
        )
        or 0
    )
    solde_valide_total = (
        bdd.scalar(select(func.coalesce(func.sum(PortefeuilleCantine.solde_valide), 0)))
        or Decimal("0.00")
    )
    solde_attente_total = (
        bdd.scalar(select(func.coalesce(func.sum(PortefeuilleCantine.solde_en_attente), 0)))
        or Decimal("0.00")
    )
    nb_plats_actifs = (
        bdd.scalar(select(func.count(Plat.id)).where(Plat.est_disponible.is_(True))) or 0
    )
    return {
        "nb_utilisateurs": nb_utilisateurs,
        "nb_etablissements": nb_etablissements,
        "nb_etudiants_actifs": nb_etudiants_actifs,
        "nb_commandes_servies": nb_commandes_servies,
        "nb_commandes_attente": nb_commandes_attente,
        "nb_plats_actifs": nb_plats_actifs,
        "volume_paye": str(volume_paye),
        "solde_valide_total": str(solde_valide_total),
        "solde_attente_total": str(solde_attente_total),
    }


@routeur.get("/etablissements")
def lister_etablissements(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
) -> list[dict[str, object]]:
    del utilisateur
    etabs = list(bdd.scalars(select(Etablissement).order_by(Etablissement.id.desc())))
    if not etabs:
        return []
    utilisateurs_liste = list(
        bdd.scalars(
            select(Utilisateur).where(Utilisateur.etablissement_id.in_([e.id for e in etabs]))
        )
    )
    resultat: list[dict[str, object]] = []
    for etab in etabs:
        membres = [u for u in utilisateurs_liste if u.etablissement_id == etab.id]
        cantines = [u for u in membres if u.role == RoleUtilisateur.DAME_CANTINE]
        etudiants = [u for u in membres if u.role == RoleUtilisateur.ETUDIANT]
        resultat.append(
            {
                "id": etab.id,
                "nom": etab.nom,
                "code_cantine": etab.code_cantine,
                "telephone": etab.telephone,
                "est_actif": etab.est_actif,
                "idcantine": cantines[0].id if cantines else None,
                "nom_vendeuse": cantines[0].nom_complet if cantines else None,
                "ids_etudiants": [e.id for e in etudiants],
                "nb_etudiants": len(etudiants),
                "cree_le": etab.cree_le.isoformat(),
            }
        )
    return resultat


@routeur.get("/utilisateurs", response_model=list[UtilisateurPublic])
def utilisateurs(
    role: RoleUtilisateur | None = None,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    del utilisateur
    return service_admin.lister_utilisateurs(bdd, role)


@routeur.post("/comptes-cantine", response_model=UtilisateurPublic, status_code=201)
def creer_compte_cantine(
    donnees: UtilisateurAdministration,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    del utilisateur
    return service_admin.creer_compte_cantine(bdd, donnees)


@routeur.patch("/utilisateurs/{utilisateur_id}/activation", response_model=UtilisateurPublic)
def activer_utilisateur(
    utilisateur_id: int,
    donnees: ModificationActivation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    if utilisateur_id == utilisateur.id and not donnees.est_actif:
        raise HTTPException(400, "Vous ne pouvez pas désactiver votre propre compte.")
    return service_admin.modifier_activation(bdd, utilisateur_id, donnees.est_actif)


@routeur.get("/heure-limite")
def heure_limite(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    del utilisateur
    return {"heure": service_admin.obtenir_parametre(bdd, "HEURE_LIMITE_RESERVATION", "20:00")}


@routeur.put("/heure-limite")
def modifier_heure_limite(
    donnees: HeureLimiteModification,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return service_admin.modifier_parametre(
        bdd, "HEURE_LIMITE_RESERVATION", donnees.heure, utilisateur.id
    )


@routeur.get("/achats-directs")
def achats_directs(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    del utilisateur
    valeur = service_admin.obtenir_parametre(bdd, "ACHATS_DIRECTS_ACTIFS", "true")
    return {"actif": valeur.lower() == "true"}


@routeur.put("/achats-directs")
def modifier_achats_directs(
    donnees: ActivationAchatsDirects,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return service_admin.modifier_achats_directs(bdd, donnees.actif, utilisateur.id)


@routeur.get("/paiements")
def lister_paiements(
    limite: int = 100,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    del utilisateur
    limite = min(max(limite, 1), 200)
    return list(bdd.scalars(select(Paiement).order_by(Paiement.cree_le.desc()).limit(limite)))


@routeur.get("/export-paiements")
def exporter_paiements_csv(
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    del utilisateur
    paiements = list(bdd.scalars(select(Paiement).order_by(Paiement.cree_le.desc()).limit(5000)))

    def generer():
        tampon = io.StringIO()
        ecrivain = csv.writer(tampon, delimiter=";")
        ecrivain.writerow(
            ["ID", "Commande ID", "Reference", "Operateur", "Montant FCFA", "Statut", "Statut Djamo", "Date"]
        )
        yield tampon.getvalue()
        tampon.seek(0)
        tampon.truncate(0)
        for p in paiements:
            ecrivain.writerow(
                [
                    p.id,
                    p.commande_id,
                    p.reference_externe,
                    p.operateur,
                    p.montant,
                    p.statut.value,
                    p.statut_djamo,
                    p.cree_le.isoformat(),
                ]
            )
            yield tampon.getvalue()
            tampon.seek(0)
            tampon.truncate(0)

    return StreamingResponse(
        generer(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="paiements-cantine.csv"'},
    )


@routeur.post("/paiements/{id_paiement}/rembourser")
async def rembourser_paiement(
    id_paiement: int,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return await rembourser_paiement_djamo(bdd, id_paiement, utilisateur.id)


@routeur.post("/reversements", response_model=TransactionPortefeuillePublic, status_code=201)
def reversement(
    donnees: ReversementCreation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return service_portefeuille.enregistrer_reversement(
        bdd, donnees.personnel_id, donnees.montant, donnees.description, admin_id=utilisateur.id
    )


@routeur.get(
    "/demandes-reversement",
    response_model=list[DemandeReversementLecture],
)
def demandes_reversement(
    statut: str | None = None,
    limite: int = 100,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    del utilisateur
    limite = min(max(limite, 1), 200)
    return service_reversement.lister_demandes_admin(bdd, statut, limite)


@routeur.patch(
    "/demandes-reversement/{demande_id}",
    response_model=DemandeReversementLecture,
)
def traiter_demande_reversement(
    demande_id: int,
    donnees: DemandeReversementAction,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
):
    return service_reversement.traiter_demande(
        bdd, demande_id, utilisateur.id, donnees
    )


@routeur.get("/journaux-audit")
def journaux_audit(
    limite: int = 50,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_admin),
) -> list[dict[str, object]]:
    del utilisateur
    limite = min(max(limite, 1), 200)
    lignes = list(
        bdd.scalars(select(JournalAudit).order_by(JournalAudit.cree_le.desc()).limit(limite))
    )
    if not lignes:
        return []
    ids = {ligne.utilisateur_id for ligne in lignes if ligne.utilisateur_id is not None}
    noms = (
        {
            uid: nom
            for uid, nom in bdd.execute(
                select(Utilisateur.id, Utilisateur.nom_complet).where(Utilisateur.id.in_(ids))
            )
        }
        if ids
        else {}
    )
    return [
        {
            "id": ligne.id,
            "action": ligne.action,
            "details": ligne.details,
            "utilisateur": noms.get(ligne.utilisateur_id, "Système"),
            "cree_le": ligne.cree_le.isoformat(),
        }
        for ligne in lignes
    ]
