from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modeles.commande import ArticleCommande, Commande
from app.modeles.plat import Plat
from app.modeles.utilisateur import Utilisateur


def serialiser_commandes(
    bdd: Session, commandes: list[Commande]
) -> list[dict[str, object]]:
    if not commandes:
        return []
    identifiants = [commande.id for commande in commandes]
    lignes_par_commande: dict[int, list[ArticleCommande]] = {}
    lignes = list(
        bdd.scalars(
            select(ArticleCommande)
            .where(ArticleCommande.commande_id.in_(identifiants))
            .order_by(ArticleCommande.commande_id, ArticleCommande.id)
        )
    )
    for ligne in lignes:
        lignes_par_commande.setdefault(ligne.commande_id, []).append(ligne)
    tous_les_articles = [ligne for liste in lignes_par_commande.values() for ligne in liste]
    plats = {
        plat.id: plat.nom
        for plat in bdd.scalars(
            select(Plat).where(Plat.id.in_({ligne.plat_id for ligne in tous_les_articles}))
        )
    } if tous_les_articles else {}
    utilisateurs = {
        utilisateur_id: nom_complet
        for utilisateur_id, nom_complet in bdd.execute(
            select(Utilisateur.id, Utilisateur.nom_complet).where(
                Utilisateur.id.in_({commande.etudiant_id for commande in commandes})
            )
        )
    }
    return [
        {
            "id": commande.id,
            "code_ticket": commande.code_ticket,
            "etudiant_id": commande.etudiant_id,
            "destinataire_id": commande.destinataire_id,
            "nom_etudiant": utilisateurs[commande.etudiant_id],
            "type_commande": commande.type_commande,
            "date_service": commande.date_service,
            "montant_total": commande.montant_total,
            "remise_parrainage": commande.remise_parrainage,
            "est_cadeau": commande.est_cadeau,
            "destinataire_nom": commande.destinataire_nom,
            "destinataire_contact": commande.destinataire_contact,
            "message_cadeau": commande.message_cadeau,
            "statut_paiement": commande.statut_paiement,
            "statut": commande.statut,
            "valide_par": commande.valide_par,
            "valide_le": commande.valide_le,
            "cree_le": commande.cree_le,
            "articles": [
                {
                    "plat_id": ligne.plat_id,
                    "nom_plat": plats[ligne.plat_id],
                    "quantite": ligne.quantite,
                    "prix_unitaire": ligne.prix_unitaire,
                }
                for ligne in lignes_par_commande.get(commande.id, [])
            ],
        }
        for commande in commandes
    ]


def serialiser_commande(bdd: Session, commande: Commande) -> dict[str, object]:
    return serialiser_commandes(bdd, [commande])[0]
