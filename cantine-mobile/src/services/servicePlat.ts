import { clientApi } from "@/services/clientApi";
import type { Categorie, CreationPlat, ModificationPlat, Plat } from "@/types";

export async function listerMenuPublic(universiteId?: number | null): Promise<Plat[]> {
  const { data } = await clientApi.get<Plat[]>("/public/menu", {
    params: universiteId ? { universite_id: universiteId } : undefined
  });
  return data;
}

export async function listerMesPlats(): Promise<Plat[]> {
  const { data } = await clientApi.get<Plat[]>("/plats/mes-plats");
  return data;
}

export async function listerCategories(): Promise<Categorie[]> {
  const { data } = await clientApi.get<Categorie[]>("/plats/categories");
  return data;
}

export async function creerPlat(donnees: CreationPlat): Promise<Plat> {
  const { data } = await clientApi.post<Plat>("/plats/", donnees);
  return data;
}

export async function modifierPlat(id: number, donnees: ModificationPlat): Promise<Plat> {
  const { data } = await clientApi.patch<Plat>(`/plats/${id}`, donnees);
  return data;
}

export async function televerserPhoto(uri: string): Promise<string> {
  const extension = uri.split(".").pop()?.toLowerCase() ?? "jpg";
  const typeMime =
    extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
  const formulaire = new FormData();
  formulaire.append("fichier", {
    uri,
    name: `plat.${extension}`,
    type: typeMime
  } as never);
  const { data } = await clientApi.post<{ url_image: string }>(
    "/plats/image",
    formulaire
  );
  return data.url_image;
}
