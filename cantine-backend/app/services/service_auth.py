import re
import secrets
import string
from datetime import timedelta
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.depots import depot_utilisateur
from app.modeles.etablissement import Etablissement
from app.modeles.portefeuille import PortefeuilleCantine
from app.modeles.utilisateur import RoleUtilisateur, Utilisateur
from app.noyau.configuration import configuration
from app.noyau.securite import (
    creer_jetons,
    creer_token_jwt,
    decoder_token_jwt,
    hacher_mot_de_passe,
    verifier_mot_de_passe,
)
from app.schemas.authentification import ConnexionRequete, InscriptionCantineRequete, InscriptionRequete

BONUS_PARRAIN = Decimal("200.00")
BONUS_FILLEUL = Decimal("100.00")


def _normaliser_code(valeur: str) -> str:
    propre = re.sub(r"[^A-Z0-9-]", "", valeur.strip().upper())
    return propre


def _generer_code_parrainage(bdd: Session) -> str:
    alphabet = string.ascii_uppercase + string.digits
    for _ in range(12):
        code = "PAR-" + "".join(secrets.choice(alphabet) for _ in range(5))
        if depot_utilisateur.obtenir_par_code_parrainage(bdd, code) is None:
            return code
    return "PAR-" + secrets.token_hex(3).upper()


def _email_interne(prefixe: str, identifiant: str) -> str:
    slug = re.sub(r"[^a-z0-9]", "", identifiant.lower()) or secrets.token_hex(4)
    return f"{prefixe}.{slug}.{secrets.token_hex(2)}@cantine.app"


def inscrire_etudiant(bdd: Session, donnees: InscriptionRequete) -> Utilisateur:
    etablissement: Etablissement | None = None
    code_cantine_propre = _normaliser_code(donnees.code_cantine) if donnees.code_cantine else ""
    if code_cantine_propre:
        etablissement = bdd.scalar(
            select(Etablissement).where(Etablissement.code_cantine == code_cantine_propre)
        )
        if etablissement is None:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                f"Aucune cantine trouvée avec le code « {code_cantine_propre} ».",
            )

    matricule_brut = donnees.matricule_etudiant.strip().upper() if donnees.matricule_etudiant else None
    matricule_stocke = None
    if matricule_brut:
        # Si un tag cantine est fourni et non déjà présent, on garde le matricule lisible unique
        if code_cantine_propre and "@" not in matricule_brut:
            matricule_stocke = f"{matricule_brut}@{code_cantine_propre}"
        else:
            matricule_stocke = matricule_brut
        existe = bdd.scalar(
            select(Utilisateur.id).where(Utilisateur.matricule_etudiant == matricule_stocke)
        )
        if existe is not None:
            raise HTTPException(status.HTTP_409_CONFLICT, "Ce matricule est déjà utilisé.")

    email_final = (
        str(donnees.email).lower()
        if donnees.email
        else _email_interne("etu", matricule_stocke or donnees.telephone or donnees.nom_complet)
    )
    if depot_utilisateur.obtenir_par_email(bdd, email_final):
        raise HTTPException(status.HTTP_409_CONFLICT, "Cette adresse courriel est déjà utilisée.")

    parrain: Utilisateur | None = None
    if donnees.code_parrainage_utilise and donnees.code_parrainage_utilise.strip():
        code_p = donnees.code_parrainage_utilise.strip().upper()
        parrain = depot_utilisateur.obtenir_par_code_parrainage(bdd, code_p)
        if parrain is None:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND, "Code de parrainage introuvable."
            )

    utilisateur = depot_utilisateur.creer(
        bdd,
        nom_complet=donnees.nom_complet.strip(),
        email=email_final,
        mot_de_passe_hash=hacher_mot_de_passe(donnees.mot_de_passe),
        role=RoleUtilisateur.ETUDIANT,
        matricule_etudiant=matricule_stocke,
        telephone=donnees.telephone.strip() if donnees.telephone else None,
        photo_url=donnees.photo_url,
        etablissement_id=etablissement.id if etablissement else None,
        code_parrainage=_generer_code_parrainage(bdd),
        parraine_par_id=parrain.id if parrain else None,
    )
    if parrain is not None:
        parrain.bonus_parrainage = (parrain.bonus_parrainage or Decimal("0.00")) + BONUS_PARRAIN
        utilisateur.bonus_parrainage = BONUS_FILLEUL

    bdd.commit()
    bdd.refresh(utilisateur)
    return utilisateur


def inscrire_cantine(bdd: Session, donnees: InscriptionCantineRequete) -> tuple[Utilisateur, dict[str, str]]:
    code_propre = _normaliser_code(donnees.code_cantine)
    if len(code_propre) < 2:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Le code cantine marchand doit contenir au moins 2 lettres ou chiffres.",
        )
    if bdd.scalar(select(Etablissement.id).where(Etablissement.code_cantine == code_propre)) is not None:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"Le code cantine « {code_propre} » est déjà utilisé.",
        )
    email_final = (
        str(donnees.email).lower()
        if donnees.email
        else _email_interne("cantine", code_propre)
    )
    if depot_utilisateur.obtenir_par_email(bdd, email_final):
        raise HTTPException(status.HTTP_409_CONFLICT, "Cette adresse courriel est déjà utilisée.")

    etablissement = Etablissement(
        nom=donnees.nom_etablissement.strip(),
        code_cantine=code_propre,
        telephone=donnees.telephone.strip(),
    )
    bdd.add(etablissement)
    bdd.flush()

    utilisateur = depot_utilisateur.creer(
        bdd,
        nom_complet=donnees.nom_complet.strip(),
        email=email_final,
        mot_de_passe_hash=hacher_mot_de_passe(donnees.mot_de_passe),
        role=RoleUtilisateur.DAME_CANTINE,
        telephone=donnees.telephone.strip(),
        code_cantine=code_propre,
        etablissement_id=etablissement.id,
    )
    bdd.add(PortefeuilleCantine(personnel_id=utilisateur.id))
    bdd.commit()
    bdd.refresh(utilisateur)
    return utilisateur, creer_jetons(utilisateur.id)


def authentifier(bdd: Session, email: str, mot_de_passe: str) -> tuple[Utilisateur, dict[str, str]]:
    utilisateur = depot_utilisateur.obtenir_par_email(bdd, email.lower())
    if (
        utilisateur is None
        or not utilisateur.est_actif
        or not verifier_mot_de_passe(mot_de_passe, utilisateur.mot_de_passe_hash)
    ):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Adresse courriel ou mot de passe incorrect.")
    return utilisateur, creer_jetons(utilisateur.id)


def authentifier_flexible(bdd: Session, donnees: ConnexionRequete) -> tuple[Utilisateur, dict[str, str]]:
    # 1. Connexion classique par email (Admin / rétrocompatibilité)
    if donnees.email and "@" in donnees.email and not donnees.matricule_etudiant:
        return authentifier(bdd, donnees.email, donnees.mot_de_passe)

    # 2. Connexion étudiant : matricule école réduit + tag cantine
    if donnees.matricule_etudiant and donnees.matricule_etudiant.strip():
        mat = donnees.matricule_etudiant.strip().upper()
        tag = _normaliser_code(donnees.code_cantine) if donnees.code_cantine else ""
        if "@" in mat and not tag:
            utilisateur = depot_utilisateur.obtenir_par_matricule(bdd, mat)
        elif tag:
            etab = bdd.scalar(select(Etablissement).where(Etablissement.code_cantine == tag))
            utilisateur = depot_utilisateur.obtenir_par_matricule(bdd, f"{mat}@{tag}")
            if utilisateur is None and etab is not None:
                utilisateur = depot_utilisateur.obtenir_par_matricule(bdd, mat, etab.id)
        else:
            utilisateur = depot_utilisateur.obtenir_par_matricule(bdd, mat)
        if (
            utilisateur is None
            or not utilisateur.est_actif
            or not verifier_mot_de_passe(donnees.mot_de_passe, utilisateur.mot_de_passe_hash)
        ):
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED,
                "Matricule, code cantine ou mot de passe incorrect.",
            )
        return utilisateur, creer_jetons(utilisateur.id)

    # 3. Connexion vendeuse / cantine : code cantine marchand
    if donnees.code_cantine and donnees.code_cantine.strip():
        code_propre = _normaliser_code(donnees.code_cantine)
        utilisateur = depot_utilisateur.obtenir_par_code_cantine(bdd, code_propre)
        if (
            utilisateur is None
            or not utilisateur.est_actif
            or not verifier_mot_de_passe(donnees.mot_de_passe, utilisateur.mot_de_passe_hash)
        ):
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED,
                "Code cantine marchand ou mot de passe incorrect.",
            )
        return utilisateur, creer_jetons(utilisateur.id)

    raise HTTPException(
        status.HTTP_400_BAD_REQUEST,
        "Renseignez votre email, votre code cantine marchand ou votre matricule + tag cantine.",
    )


def obtenir_infos_parrainage(bdd: Session, utilisateur_id: int) -> dict[str, object]:
    utilisateur = bdd.get(Utilisateur, utilisateur_id)
    if utilisateur is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Utilisateur introuvable.")
    if not utilisateur.code_parrainage:
        utilisateur.code_parrainage = _generer_code_parrainage(bdd)
        bdd.commit()
        bdd.refresh(utilisateur)
    filleuls = list(
        bdd.scalars(
            select(Utilisateur)
            .where(Utilisateur.parraine_par_id == utilisateur.id)
            .order_by(Utilisateur.cree_le.desc())
            .limit(50)
        )
    )
    return {
        "code_parrainage": utilisateur.code_parrainage,
        "bonus_parrainage": str(utilisateur.bonus_parrainage or Decimal("0.00")),
        "nb_filleuls": len(filleuls),
        "filleuls": [
            {"nom": f.nom_complet, "cree_le": f.cree_le.isoformat()}
            for f in filleuls
        ],
    }


def actualiser_jeton(bdd: Session, jeton: str) -> dict[str, str]:
    try:
        donnees = decoder_token_jwt(jeton)
        if donnees.get("type") != "actualisation":
            raise ValueError("Type de jeton incorrect.")
        utilisateur_id = int(donnees["sub"])
    except (ValueError, KeyError, TypeError):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Jeton d'actualisation invalide.")
    utilisateur = bdd.get(Utilisateur, utilisateur_id)
    if utilisateur is None or not utilisateur.est_actif:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Compte inactif ou introuvable.")
    jeton_acces = creer_token_jwt(
        str(utilisateur.id),
        "acces",
        timedelta(minutes=configuration.duree_token_acces_minutes),
    )
    return {"jeton_acces": jeton_acces, "type_jeton": "bearer"}

