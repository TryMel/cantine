import secrets
import string


def generer_code_ticket() -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "CANT-" + "".join(secrets.choice(alphabet) for _ in range(7))
