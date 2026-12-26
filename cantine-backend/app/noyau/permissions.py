from collections.abc import Callable

from fastapi import Depends

from app.modeles.utilisateur import RoleUtilisateur
from app.api.dependances import obtenir_utilisateur_courant
from app.schemas.utilisateur import UtilisateurPublic
from app.noyau.exceptions import AccesInterdit


def exiger_role(*roles: RoleUtilisateur) -> Callable[..., UtilisateurPublic]:
    def verifier_role(
        utilisateur: UtilisateurPublic = Depends(obtenir_utilisateur_courant),
    ) -> UtilisateurPublic:
        if utilisateur.role not in roles:
            raise AccesInterdit("Votre rôle ne permet pas cette opération.")
        return utilisateur

    return verifier_role
