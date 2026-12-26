from fastapi import HTTPException, status


class ErreurMetier(HTTPException):
    def __init__(self, detail: str, code: int = status.HTTP_400_BAD_REQUEST) -> None:
        super().__init__(status_code=code, detail=detail)


class RessourceIntrouvable(ErreurMetier):
    def __init__(self, detail: str = "Ressource introuvable.") -> None:
        super().__init__(detail, status.HTTP_404_NOT_FOUND)


class AccesInterdit(ErreurMetier):
    def __init__(self, detail: str = "Accès interdit.") -> None:
        super().__init__(detail, status.HTTP_403_FORBIDDEN)
