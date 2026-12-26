export function formaterMonnaie(valeur: number | string): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0
  }).format(Number(valeur));
}
