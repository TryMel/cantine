export function formaterMonnaie(valeur: number | string): string {
  const montant = Number(valeur);
  return `${Number.isFinite(montant) ? montant.toLocaleString("fr-FR") : "0"} FCFA`;
}

export function dateService(decalage: number): string {
  const date = new Date();
  date.setDate(date.getDate() + decalage);
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, "0");
  const jour = String(date.getDate()).padStart(2, "0");
  return `${annee}-${mois}-${jour}`;
}
