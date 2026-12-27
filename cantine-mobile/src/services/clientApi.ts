import axios, { type InternalAxiosRequestConfig } from "axios";

import { utiliserMagasinAuth } from "@/magasin/magasinAuth";

const adresseApi =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export const clientApi = axios.create({
  baseURL: adresseApi,
  timeout: 15000,
  headers: { Accept: "application/json" }
});

interface RequeteRetentable extends InternalAxiosRequestConfig {
  jetonActualise?: boolean;
}

interface ReponseActualisation {
  jeton_acces: string;
}

clientApi.interceptors.request.use((requete) => {
  const jeton = utiliserMagasinAuth.getState().jetonAcces;
  if (jeton) requete.headers.set("Authorization", `Bearer ${jeton}`);
  return requete;
});

clientApi.interceptors.response.use(
  (reponse) => reponse,
  async (erreur: unknown) => {
    if (!axios.isAxiosError(erreur)) return Promise.reject(erreur);
    const requete = erreur.config as RequeteRetentable | undefined;
    const chemin = requete?.url ?? "";
    if (
      erreur.response?.status !== 401 ||
      !requete ||
      requete.jetonActualise ||
      chemin.includes("/auth/connexion") ||
      chemin.includes("/auth/actualisation")
    ) {
      return Promise.reject(erreur);
    }

    const magasin = utiliserMagasinAuth.getState();
    if (!magasin.jetonActualisation) {
      await magasin.deconnecter();
      return Promise.reject(erreur);
    }

    requete.jetonActualise = true;
    try {
      const { data } = await axios.post<ReponseActualisation>(
        `${adresseApi}/auth/actualisation`,
        { jeton_actualisation: magasin.jetonActualisation },
        { timeout: 15000 }
      );
      await utiliserMagasinAuth.getState().definirJetonAcces(data.jeton_acces);
      requete.headers.set("Authorization", `Bearer ${data.jeton_acces}`);
      return await clientApi(requete);
    } catch (cause) {
      await utiliserMagasinAuth.getState().deconnecter();
      return Promise.reject(cause);
    }
  }
);

interface DetailErreur {
  detail?: unknown;
}

export function messageErreur(erreur: unknown): string {
  if (axios.isAxiosError<DetailErreur>(erreur)) {
    const detail = erreur.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((element) => {
          if (typeof element === "string") return element;
          if (typeof element === "object" && element !== null && "msg" in element) {
            return String(element.msg);
          }
          return "";
        })
        .filter(Boolean);
      return messages.join("\n") || "Les informations envoyées sont invalides.";
    }
    if (!erreur.response) {
      return "Impossible de joindre le serveur. Vérifiez l'adresse API et le réseau.";
    }
    return "Le service est momentanément indisponible.";
  }
  if (erreur instanceof Error) return erreur.message;
  return "Une erreur inattendue s'est produite.";
}
