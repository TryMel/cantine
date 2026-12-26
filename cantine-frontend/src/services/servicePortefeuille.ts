import { clientApi } from "./clientApi";
import type { SoldeCantine, TransactionPortefeuille } from "@/types";

export async function obtenirSolde(): Promise<SoldeCantine> {
  const { data } = await clientApi.get<SoldeCantine>("/api/v1/cantine/solde");
  return data;
}

export async function listerTransactions(): Promise<TransactionPortefeuille[]> {
  const { data } = await clientApi.get<TransactionPortefeuille[]>("/api/v1/cantine/transactions");
  return data;
}
