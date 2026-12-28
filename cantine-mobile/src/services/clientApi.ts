import axios, { type InternalAxiosRequestConfig } from "axios";

import { utiliserMagasinAuth } from "@/magasin/magasinAuth";

export const adresseApi = (
  process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.1.65:8000/api/v1"
).replace(/\/+$/, "");

export const origineApi = adresseApi.replace(/\/api\/v1$/, "");

export function urlImageComplete(chemin: string | null | undefined): string | null {
  if (!chemin) return null;
  if (chemin.startsWith("http://") || chemin.startsWith("https://")) return chemin;
  return `${origineApi}${chemin.startsWith("/") ? chemin : `/${chemin}`}`;
}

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
        .map((el) => {
          if (typeof el === "string") return el;
          if (typeof el === "object" && el !== null && "msg" in el) return String(el.msg);
          return "";
        })
        .filter(Boolean);
      return messages.join("\n") || "Les informations envoyées sont invalides.";
    }
    if (!erreur.response) {
      return `Impossible de joindre le serveur (${origineApi}). Vérifiez que le backend tourne et que votre téléphone est sur le même Wi-Fi.`;
    }
    return "Le service est momentanément indisponible.";
  }
  if (erreur instanceof Error) return erreur.message;
  return "Une erreur inattendue s'est produite.";
}
