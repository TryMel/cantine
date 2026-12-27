import { clientApi } from "@/services/clientApi";
import type { Commande } from "@/types";

export async function listerMesTickets(): Promise<Commande[]> {
  const { data } = await clientApi.get<Commande[]>("/commandes/mes-tickets");
  return data;
}
