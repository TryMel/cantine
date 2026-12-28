from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependances import obtenir_bdd
from app.modeles.utilisateur import RoleUtilisateur
from app.noyau.permissions import exiger_role
from app.schemas.commande import CommandeCreation, CommandePublic
from app.schemas.utilisateur import UtilisateurPublic
from app.services import service_commande, service_serialisation

routeur = APIRouter(prefix="/commandes", tags=["Commandes"])


@routeur.post("/", response_model=CommandePublic, status_code=201)
def creer(
    donnees: CommandeCreation,
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ETUDIANT)),
):
    commande = service_commande.creer_commande_payee(
        bdd,
        utilisateur.id,
        donnees.type_commande,
        [(article.plat_id, article.quantite) for article in donnees.articles],
        donnees.operateur,
        est_cadeau=donnees.est_cadeau,
        alias_destinataire=donnees.alias_destinataire,
        destinataire_nom=donnees.destinataire_nom,
        destinataire_contact=donnees.destinataire_contact,
        message_cadeau=donnees.message_cadeau,
        utiliser_bonus=donnees.utiliser_bonus,
    )
    return service_serialisation.serialiser_commande(bdd, commande)


@routeur.get("/mes-tickets", response_model=list[CommandePublic])
def mes_tickets(
    limite: int = Query(default=100, ge=1, le=200),
    avant_id: int | None = Query(default=None, gt=0),
    bdd: Session = Depends(obtenir_bdd),
    utilisateur: UtilisateurPublic = Depends(exiger_role(RoleUtilisateur.ETUDIANT)),
):
    commandes = service_commande.lister_commandes_etudiant(
        bdd, utilisateur.id, limite, avant_id
    )
    return service_serialisation.serialiser_commandes(bdd, commandes)
