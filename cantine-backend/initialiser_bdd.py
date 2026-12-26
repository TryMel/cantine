from sqlalchemy import select

from app.bdd.session import SessionLocale
from app.modeles import Categorie, ParametreSysteme, PortefeuilleCantine, RoleUtilisateur, Utilisateur
from app.noyau.configuration import configuration
from app.noyau.securite import hacher_mot_de_passe

CATEGORIES_DEFAUT = ("Plats principaux", "Accompagnements", "Boissons", "Desserts")


def initialiser_bdd() -> None:
    with SessionLocale.begin() as bdd:
        comptes = (
            (
                configuration.admin_nom,
                str(configuration.admin_email).lower(),
                configuration.admin_mot_de_passe.get_secret_value(),
                RoleUtilisateur.ADMIN,
            ),
            (
                configuration.dame_nom,
                str(configuration.dame_email).lower(),
                configuration.dame_mot_de_passe.get_secret_value(),
                RoleUtilisateur.DAME_CANTINE,
            ),
        )
        for nom, email, mot_de_passe, role in comptes:
            utilisateur = bdd.scalar(select(Utilisateur).where(Utilisateur.email == email))
            if utilisateur is None:
                utilisateur = Utilisateur(
                    nom_complet=nom,
                    email=email,
                    mot_de_passe_hash=hacher_mot_de_passe(mot_de_passe),
                    role=role,
                    est_actif=True,
                )
                bdd.add(utilisateur)
                bdd.flush()
            if role == RoleUtilisateur.DAME_CANTINE:
                portefeuille = bdd.scalar(
                    select(PortefeuilleCantine).where(
                        PortefeuilleCantine.personnel_id == utilisateur.id
                    )
                )
                if portefeuille is None:
                    bdd.add(PortefeuilleCantine(personnel_id=utilisateur.id))

        for nom in CATEGORIES_DEFAUT:
            if bdd.scalar(select(Categorie.id).where(Categorie.nom == nom)) is None:
                bdd.add(Categorie(nom=nom))

        for cle, valeur in (
            ("HEURE_LIMITE_RESERVATION", "20:00"),
            ("ACHATS_DIRECTS_ACTIFS", "true"),
        ):
            if bdd.scalar(select(ParametreSysteme.id).where(ParametreSysteme.cle == cle)) is None:
                bdd.add(ParametreSysteme(cle=cle, valeur=valeur))


if __name__ == "__main__":
    initialiser_bdd()
    print("Base initialisée. Les identifiants sont définis dans le fichier .env.")
