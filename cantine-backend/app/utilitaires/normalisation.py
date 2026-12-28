import re


def normaliser_telephone(telephone: str | None) -> str | None:
    if telephone is None:
        return None
    brut = telephone.strip()
    chiffres = re.sub(r"\D", "", brut)
    if not chiffres:
        return None
    if brut.startswith("+"):
        return "+" + chiffres
    if brut.startswith("00"):
        return "+" + chiffres[2:]
    if chiffres.startswith("225"):
        return "+" + chiffres
    return "+225" + chiffres
