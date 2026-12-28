from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.modeles.commande import ArticleCommande, Commande, StatutPaiement


def obtenir_par_ticket(bdd: Session, code_ticket: str, verrouiller: bool = False) -> Commande | None:
    requete = select(Commande).where(Commande.code_ticket == code_ticket)
    if verrouiller:
        requete = requete.with_for_update()
    return bdd.scalar(requete)


def lister_etudiant(
    bdd: Session, etudiant_id: int, limite: int, avant_id: int | None
) -> list[Commande]:
    requete = select(Commande).where(
        or_(
            Commande.etudiant_id == etudiant_id,
            (Commande.destinataire_id == etudiant_id)
            & (Commande.statut_paiement == StatutPaiement.PAYE),
        )
    )
    if avant_id is not None:
        requete = requete.where(Commande.id < avant_id)
    return list(bdd.scalars(requete.order_by(Commande.id.desc()).limit(limite)))


def obtenir_articles(bdd: Session, commande_id: int) -> list[ArticleCommande]:
    return list(bdd.scalars(select(ArticleCommande).where(ArticleCommande.commande_id == commande_id)))
