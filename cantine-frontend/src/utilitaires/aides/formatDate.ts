export function formaterDate(valeur: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium"
  }).format(new Date(`${valeur}T12:00:00`));
}
