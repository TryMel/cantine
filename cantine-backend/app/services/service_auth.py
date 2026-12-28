import re
import secrets
import string
import unicodedata
from datetime import timedelta
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.depots import depot_utilisateur
from app.modeles.etablissement import Etablissement
from app.modeles.portefeuille import PortefeuilleCantine
from app.modeles.universite import CampusUniversitaire, StatutUniversite, Universite
from app.modeles.utilisateur import (
    ProfilCantine,
    ProfilEtudiant,
    RoleUtilisateur,
    Utilisateur,
)
from app.noyau.configuration import configuration
from app.noyau.securite import (
    creer_jetons,
    creer_token_jwt,
    decoder_token_jwt,
    hacher_mot_de_passe,
    verifier_mot_de_passe,
)
from app.schemas.authentification import ConnexionRequete, InscriptionCantineRequete, InscriptionRequete
from app.schemas.utilisateur import ModificationProfil
from app.utilitaires.normalisation import normaliser_telephone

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


def _verifier_telephone_unique(
    bdd: Session, telephone: str | None, utilisateur_id: int | None = None
) -> str | None:
    propre = normaliser_telephone(telephone)
    if propre is None:
        return None
    chiffres = re.sub(r"\D", "", propre)
    if len(chiffres) < 8 or len(chiffres) > 15:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Le numéro de téléphone est invalide.")
    existants = bdd.scalars(
        select(Utilisateur).where(
            Utilisateur.telephone.is_not(None),
            Utilisateur.id != utilisateur_id if utilisateur_id is not None else True,
        )
    )
    if any(normaliser_telephone(existant.telephone) == propre for existant in existants):
        raise HTTPException(status.HTTP_409_CONFLICT, "Ce numéro de téléphone est déjà utilisé.")
    return propre


def _generer_matricule_etudiant(
    bdd: Session, nom_complet: str, id_universite: int
) -> str:
    ascii_nom = unicodedata.normalize("NFKD", nom_complet).encode("ascii", "ignore").decode()
    mots = re.findall(r"[A-Z]+", ascii_nom.upper())
    prefixe = "".join(mot[0] for mot in mots[:2])
    if len(prefixe) < 2:
        lettres = "".join(mots)
        prefixe = (lettres[:2] or "ET").ljust(2, "X")
    alphabet = string.ascii_uppercase + string.digits
    for _ in range(50):
        matricule = prefixe + "".join(secrets.choice(alphabet) for _ in range(3))
        if bdd.scalar(
            select(Utilisateur.id).where(
                Utilisateur.matricule_etudiant == matricule,
                Utilisateur.id_universite == id_universite,
            )
        ) is None:
            return matricule
    raise HTTPException(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "Impossible de générer un matricule disponible. Réessayez.",
    )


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
        universite = bdd.get(Universite, etablissement.universite_id)
    else:
        universite = (
            bdd.get(Universite, donnees.id_universite)
            if donnees.id_universite is not None
            else None
        )
        if universite is None and donnees.id_universite is None:
            universite = bdd.scalar(
                select(Universite)
                .where(Universite.statut == StatutUniversite.ACTIVE)
                .order_by(Universite.id_universite)
                .limit(1)
            )
            if universite is None:
                universite = Universite(
                    code_universite="UNIV-DEFAUT",
                    nom_complet="Université principale",
                    sigle="UNIV",
                    ville="Abidjan",
                    statut=StatutUniversite.ACTIVE,
                )
                bdd.add(universite)
                bdd.flush()
    if donnees.id_universite is not None and universite is not None:
        if universite.id_universite != donnees.id_universite:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "La cantine sélectionnée ne correspond pas à cette université.",
            )
    if universite is None or universite.statut != StatutUniversite.ACTIVE:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Université introuvable ou inactive.")
    campus = None
    if donnees.id_campus is not None:
        campus = bdd.get(CampusUniversitaire, donnees.id_campus)
        if (
            campus is None
            or not campus.est_actif
            or campus.universite_id != universite.id_universite
        ):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Le campus ne correspond pas à l'université.")
    if (
        universite.domaine_email_etudiant
        and donnees.email
        and str(donnees.email).lower().rsplit("@", 1)[-1]
        != universite.domaine_email_etudiant.lower().lstrip("@")
    ):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "L'adresse e-mail doit appartenir au domaine de cette université.",
        )

    if code_cantine_propre:
        if (
            etablissement.universite_id is not None
            and etablissement.universite_id != universite.id
        ):
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "La cantine sélectionnée ne correspond pas à cette université.",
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
            select(Utilisateur.id).where(
                Utilisateur.matricule_etudiant == matricule_stocke,
                Utilisateur.id_universite == universite.id_universite,
            )
        )
        if existe is not None:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "Ce matricule étudiant existe déjà.",
            )
    else:
        matricule_stocke = _generer_matricule_etudiant(
            bdd, donnees.nom_complet.strip(), universite.id_universite
        )

    email_final = (
        str(donnees.email).lower()
        if donnees.email
        else _email_interne("etu", matricule_stocke or donnees.telephone or donnees.nom_complet)
    )
    if depot_utilisateur.obtenir_par_email(bdd, email_final):
        raise HTTPException(status.HTTP_409_CONFLICT, "Cette adresse courriel est déjà utilisée.")
    telephone = _verifier_telephone_unique(bdd, donnees.telephone)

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
        mot_de_passe_hash=hacher_mot_de_passe(
            donnees.mot_de_passe or secrets.token_urlsafe(32)
        ),
        role=RoleUtilisateur.ETUDIANT,
        matricule_etudiant=matricule_stocke,
        telephone=telephone,
        photo_url=donnees.photo_url,
        etablissement_id=etablissement.id if etablissement else None,
        universite_id=universite.id_universite,
        campus_id=campus.id_campus if campus else None,
        code_parrainage=_generer_code_parrainage(bdd),
        parraine_par_id=parrain.id if parrain else None,
    )
    bdd.add(ProfilEtudiant(utilisateur_id=utilisateur.id))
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

    universite = (
        bdd.get(Universite, donnees.id_universite)
        if donnees.id_universite is not None
        else bdd.scalar(
            select(Universite).where(
                func.lower(Universite.nom_complet) == donnees.nom_etablissement.strip().lower()
            )
        )
    )
    if universite is None and donnees.id_universite is None:
        nom_universite = donnees.nom_etablissement.strip()
        code_base = re.sub(r"[^A-Z0-9]", "", unicodedata.normalize(
            "NFKD", nom_universite
        ).encode("ascii", "ignore").decode().upper())[:20] or "UNIV"
        code_universite = f"LEG-{code_base}"
        sigle = (code_base[:30] or "UNIV")
        universite = Universite(
            code_universite=code_universite,
            nom_complet=nom_universite,
            sigle=sigle,
            ville="Abidjan",
            statut=StatutUniversite.ACTIVE,
            localisation=(
                donnees.localisation_universite.strip()
                if donnees.localisation_universite
                else None
            ),
        )
        bdd.add(universite)
        bdd.flush()
    elif universite is not None and donnees.localisation_universite:
        universite.localisation = donnees.localisation_universite.strip()
    if universite is None or universite.statut != StatutUniversite.ACTIVE:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Université introuvable ou inactive.")
    campus = None
    if donnees.id_campus is not None:
        campus = bdd.get(CampusUniversitaire, donnees.id_campus)
        if (
            campus is None
            or not campus.est_actif
            or campus.universite_id != universite.id_universite
        ):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Le campus ne correspond pas à l'université.")
    telephone = _verifier_telephone_unique(bdd, donnees.telephone)
    nom_cantine = donnees.nom_cantine.strip()
    if nom_cantine.lower() == universite.nom_complet.lower():
        nom_cantine = donnees.nom_complet.strip()
        nom_etablissement_affiche = universite.nom_complet
    else:
        nom_etablissement_affiche = nom_cantine
    if bdd.scalar(
        select(ProfilCantine.id_profil_cantine).where(
            func.lower(ProfilCantine.nom_cantine) == nom_cantine.lower()
        )
    ):
        raise HTTPException(status.HTTP_409_CONFLICT, "Ce nom de cantine est déjà utilisé.")

    etablissement = Etablissement(
        nom=nom_etablissement_affiche,
        code_cantine=code_propre,
        telephone=telephone,
        universite_id=universite.id_universite,
        campus_id=campus.id_campus if campus else None,
    )
    bdd.add(etablissement)
    bdd.flush()

    utilisateur = depot_utilisateur.creer(
        bdd,
        nom_complet=donnees.nom_complet.strip(),
        email=email_final,
        mot_de_passe_hash=hacher_mot_de_passe(
            donnees.mot_de_passe or secrets.token_urlsafe(32)
        ),
        role=RoleUtilisateur.DAME_CANTINE,
        telephone=telephone,
        code_cantine=code_propre,
        etablissement_id=etablissement.id,
        universite_id=universite.id_universite,
        campus_id=campus.id_campus if campus else None,
    )
    bdd.add(ProfilCantine(utilisateur_id=utilisateur.id, nom_cantine=nom_cantine))
    bdd.add(PortefeuilleCantine(personnel_id=utilisateur.id))
    bdd.commit()
    bdd.refresh(utilisateur)
    return utilisateur, creer_jetons(utilisateur.id)


def modifier_profil(
    bdd: Session, utilisateur_id: int, donnees: ModificationProfil
) -> Utilisateur:
    utilisateur = bdd.get(Utilisateur, utilisateur_id)
    if utilisateur is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Utilisateur introuvable.")

    valeurs = donnees.model_dump(exclude_unset=True)
    if not valeurs:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Aucune information à modifier.")
    if "nom_complet" in valeurs:
        nom = (valeurs["nom_complet"] or "").strip()
        if len(nom) < 2:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Le nom doit contenir au moins 2 caractères.")
        valeurs["nom_complet"] = nom
    if "email" in valeurs:
        if donnees.email is None:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "L'adresse e-mail ne peut pas être vide.")
        email = str(donnees.email).lower()
        courriel_existant = bdd.scalar(
            select(Utilisateur.id).where(
                Utilisateur.email == email,
                Utilisateur.id != utilisateur.id,
            )
        )
        if courriel_existant is not None:
            raise HTTPException(status.HTTP_409_CONFLICT, "Cette adresse courriel est déjà utilisée.")
        valeurs["email"] = email
    if "telephone" in valeurs:
        valeurs["telephone"] = _verifier_telephone_unique(
            bdd, valeurs["telephone"], utilisateur.id
        )
    if "photo_url" in valeurs:
        photo_url = (valeurs["photo_url"] or "").strip()
        valeurs["photo_url"] = photo_url or None
    for cle, valeur in valeurs.items():
        setattr(utilisateur, cle, valeur)
    bdd.commit()
    bdd.refresh(utilisateur)
    return utilisateur


def authentifier(bdd: Session, email: str, mot_de_passe: str) -> tuple[Utilisateur, dict[str, str]]:
    utilisateur = depot_utilisateur.obtenir_par_email(bdd, email.lower())
    if utilisateur is not None and utilisateur.role == RoleUtilisateur.DAME_CANTINE:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Les cantines se connectent uniquement avec leur matricule cantine.",
        )
    if (
        utilisateur is None
        or not utilisateur.est_actif
        or not verifier_mot_de_passe(mot_de_passe, utilisateur.mot_de_passe_hash)
    ):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Adresse courriel ou mot de passe incorrect.")
    if utilisateur.role == RoleUtilisateur.ETUDIANT:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Les étudiants se connectent uniquement avec leur matricule.",
        )
    return utilisateur, _creer_session_unique(bdd, utilisateur)


def _creer_session_unique(
    bdd: Session, utilisateur: Utilisateur
) -> dict[str, str]:
    bdd.execute(
        update(Utilisateur)
        .where(Utilisateur.id == utilisateur.id)
        .values(version_session=Utilisateur.version_session + 1)
        .execution_options(synchronize_session=False)
    )
    bdd.refresh(utilisateur, attribute_names=["version_session"])
    jetons = creer_jetons(utilisateur.id, utilisateur.version_session)
    bdd.commit()
    return jetons


def authentifier_flexible(bdd: Session, donnees: ConnexionRequete) -> tuple[Utilisateur, dict[str, str]]:
    # 1. Connexion classique par email (Admin / rétrocompatibilité)
    if donnees.email and "@" in donnees.email and not donnees.matricule_etudiant:
        if not donnees.mot_de_passe:
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED,
                "Un mot de passe est requis pour ce compte.",
            )
        return authentifier(bdd, donnees.email, donnees.mot_de_passe)

    # 2. Connexion étudiant par matricule, avec compatibilité du tag historique
    if donnees.matricule_etudiant and donnees.matricule_etudiant.strip():
        mat = donnees.matricule_etudiant.strip().upper()
        correspondances = list(
            bdd.scalars(
                select(Utilisateur).where(
                    Utilisateur.role == RoleUtilisateur.ETUDIANT,
                    func.upper(Utilisateur.matricule_etudiant) == mat,
                )
            )
        )
        if not correspondances and "@" not in mat:
            correspondances = list(
                bdd.scalars(
                    select(Utilisateur).where(
                        Utilisateur.role == RoleUtilisateur.ETUDIANT,
                        Utilisateur.matricule_etudiant.like(f"{mat}@%"),
                    )
                )
            )
        if len(correspondances) > 1:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "Ce matricule correspond à plusieurs étudiants. Contactez l'administration.",
            )
        utilisateur = correspondances[0] if correspondances else None
        if utilisateur is None or not utilisateur.est_actif:
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED,
                "Matricule étudiant incorrect ou compte inactif.",
            )
        return utilisateur, _creer_session_unique(bdd, utilisateur)

    # 3. Connexion cantine : identifiant personnel, distinct du code marchand.
    if donnees.identifiant_unique and donnees.identifiant_unique.strip():
        identifiant = donnees.identifiant_unique.strip().upper()
        utilisateur = bdd.scalar(
            select(Utilisateur).where(
                Utilisateur.role == RoleUtilisateur.DAME_CANTINE,
                func.upper(Utilisateur.identifiant_unique) == identifiant,
            )
        )
        if utilisateur is None or not utilisateur.est_actif:
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED,
                "Matricule cantine incorrect ou compte inactif.",
            )
        return utilisateur, _creer_session_unique(bdd, utilisateur)

    # 4. Le code marchand reste public et ne peut pas servir d'identifiant secret.
    if donnees.code_cantine and donnees.code_cantine.strip():
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Utilisez votre matricule cantine, pas le code marchand.",
        )

    raise HTTPException(
        status.HTTP_400_BAD_REQUEST,
        "Renseignez votre e-mail administrateur, votre matricule étudiant ou votre matricule cantine.",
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
    version_session = donnees.get("version_session")
    if type(version_session) is not int or version_session != utilisateur.version_session:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Cette session a été remplacée par une connexion sur un autre appareil.",
        )
    jeton_acces = creer_token_jwt(
        str(utilisateur.id),
        "acces",
        timedelta(minutes=configuration.duree_token_acces_minutes),
        utilisateur.version_session,
    )
    return {"jeton_acces": jeton_acces, "type_jeton": "bearer"}

