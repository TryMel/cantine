import { clientApi } from "@/services/clientApi";

export interface HoraireService {
  id: number;
  date_service: string;
  est_ouvert: boolean;
  heure_debut: string | null;
  heure_fin: string | null;
}

export interface DonneesHoraireService {
  date_service: string;
  est_ouvert: boolean;
  heure_debut: string | null;
  heure_fin: string | null;
}

export async function listerHoraires(annee: number, mois: number): Promise<HoraireService[]> {
  const { data } = await clientApi.get<HoraireService[]>("/cantine/horaires/", {
    params: { annee, mois }
  });
  return data;
}

export async function enregistrerHoraire(
  donnees: DonneesHoraireService
): Promise<HoraireService> {
  const { data } = await clientApi.put<HoraireService>("/cantine/horaires/", donnees);
  return data;
}
