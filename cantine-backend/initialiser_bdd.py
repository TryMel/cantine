from sqlalchemy import select

from app.bdd.session import SessionLocale
from app.modeles import (
    Categorie,
    ParametreSysteme,
    PortefeuilleCantine,
    RoleUtilisateur,
    StatutUniversite,
    TypeEtablissement,
    Universite,
    Utilisateur,
)
from app.noyau.configuration import configuration
from app.noyau.securite import hacher_mot_de_passe

CATEGORIES_DEFAUT = ("Plats principaux", "Accompagnements", "Boissons", "Desserts")
UNIVERSITES_PUBLIQUES_DEFAUT = (
    ("UNIV-ABO-01", "Université Alassane Ouattara", "UAO", "Bouaké"),
    ("UNIV-MAN-01", "Université de Man", "UMan", "Man"),
    ("UNIV-FHB-01", "Université Félix Houphouët-Boigny", "UFHB", "Abidjan"),
    ("UNIV-JLG-01", "Université Jean Lorougnon Guédé", "UJLoG", "Daloa"),
    ("UNIV-NA-01", "Université Nangui Abrogoua", "UNA", "Abidjan"),
    ("UNIV-PGC-01", "Université Peleforo Gon Coulibaly", "UPGC", "Korhogo"),
    ("UNIV-UVCI-01", "Université Virtuelle de Côte d'Ivoire", "UVCI", "Abidjan"),
)


def initialiser_bdd() -> None:
    with SessionLocale.begin() as bdd:
        for code, nom, sigle, ville in UNIVERSITES_PUBLIQUES_DEFAUT:
            existante = bdd.scalar(
                select(Universite).where(
                    (Universite.code_universite == code)
                    | (Universite.nom_complet == nom)
                )
            )
            if existante is None:
                bdd.add(
                    Universite(
                        code_universite=code,
                        nom_complet=nom,
                        sigle=sigle,
                        type_etablissement=TypeEtablissement.PUBLIQUE,
                        ville=ville,
                        statut=StatutUniversite.ACTIVE,
                    )
                )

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
