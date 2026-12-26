import axios, { type InternalAxiosRequestConfig } from "axios";

import { utiliserMagasinAuth } from "@/magasins/magasinAuth";

const adresseApi = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const clientApi = axios.create({
  baseURL: adresseApi,
  timeout: 10000,
  headers: { "Content-Type": "application/json" }
});

clientApi.interceptors.request.use((requete) => {
  if (typeof window !== "undefined") {
    const stockage = localStorage.getItem("cantine-auth");
    if (stockage) {
      const etat = JSON.parse(stockage) as { state?: { jetonAcces?: string } };
      if (etat.state?.jetonAcces) {
        requete.headers.Authorization = `Bearer ${etat.state.jetonAcces}`;
      }
    }
  }
  return requete;
});

interface RequeteRetentable extends InternalAxiosRequestConfig {
  dejaActualisee?: boolean;
}

clientApi.interceptors.response.use((reponse) => reponse, async (erreur: unknown) => {
  if (!axios.isAxiosError(erreur)) return Promise.reject(erreur);
  const requete = erreur.config as RequeteRetentable | undefined;
  const chemin = requete?.url ?? "";
  if (
    erreur.response?.status !== 401 ||
    !requete ||
    requete.dejaActualisee ||
    chemin.includes("/auth/connexion") ||
    chemin.includes("/auth/actualisation")
  ) {
    return Promise.reject(erreur);
  }

  const jetonActualisation = utiliserMagasinAuth.getState().jetonActualisation;
  if (!jetonActualisation) return Promise.reject(erreur);
  requete.dejaActualisee = true;
  try {
    const { data } = await axios.post<{ jeton_acces: string }>(
      `${adresseApi}/api/v1/auth/actualisation`,
      { jeton_actualisation: jetonActualisation },
      { timeout: 10000 }
    );
    utiliserMagasinAuth.getState().definirJetonAcces(data.jeton_acces);
    requete.headers.Authorization = `Bearer ${data.jeton_acces}`;
    return await clientApi(requete);
  } catch (cause) {
    utiliserMagasinAuth.getState().deconnecter();
    return Promise.reject(cause);
  }
});

export function messageErreur(erreur: unknown): string {
  if (axios.isAxiosError<{ detail?: unknown }>(erreur)) {
    const detail = erreur.response?.data.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return "Les informations saisies sont invalides. Vérifiez les champs et réessayez.";
    }
    return "Le service est momentanément indisponible.";
  }
  return "Une erreur inattendue s'est produite.";
}
