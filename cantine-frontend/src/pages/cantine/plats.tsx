import { FormEvent, useEffect, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { CartePlat } from "@/composants/CartePlat";
import { EtatChargement } from "@/composants/EtatChargement";
import {
  creerPlat,
  desactiverPlat,
  listerCategories,
  listerMesPlats,
  modifierPlat,
  televerserImage
} from "@/services/servicePlat";
import { messageErreur } from "@/services/clientApi";
import type { Categorie, Plat } from "@/types";

interface EditionPlat {
  plat: Plat;
  nom: string;
  description: string;
  prix: string;
  quantiteRestante: string;
  estDisponible: boolean;
}

function dateLocale(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function PlatsCantine() {
  const [categories, definirCategories] = useState<Categorie[]>([]);
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [nom, definirNom] = useState("");
  const [description, definirDescription] = useState("");
  const [prix, definirPrix] = useState("");
  const [categorieId, definirCategorieId] = useState("");
  const [dateService, definirDateService] = useState(dateLocale(new Date()));
  const [quantite, definirQuantite] = useState("1");
  const [image, definirImage] = useState<File | null>(null);
  const [erreur, definirErreur] = useState("");
  const [succes, definirSucces] = useState("");
  const [chargement, definirChargement] = useState(true);
  const [edition, definirEdition] = useState<EditionPlat | null>(null);

  async function actualiserPlats() {
    definirPlats(await listerMesPlats());
  }

  useEffect(() => {
    void Promise.all([listerCategories(), listerMesPlats()])
      .then(([listeCategories, listePlats]) => {
        definirCategories(listeCategories);
        definirPlats(listePlats);
        if (listeCategories[0]) definirCategorieId(String(listeCategories[0].id));
      })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)))
      .finally(() => definirChargement(false));
  }, []);

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    definirErreur("");
    definirSucces("");
    try {
      const urlImage = image ? await televerserImage(image) : undefined;
      await creerPlat({
        categorie_id: Number(categorieId),
        nom,
        description,
        prix: Number(prix),
        date_service: dateService,
        quantite_totale: Number(quantite),
        max_par_personne: 1,
        url_image: urlImage
      });
      definirNom("");
      definirDescription("");
      definirPrix("");
      definirImage(null);
      definirSucces("Le plat a été publié.");
      await actualiserPlats();
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  function commencerModification(plat: Plat) {
    definirEdition({
      plat,
      nom: plat.nom,
      description: plat.description ?? "",
      prix: plat.prix,
      quantiteRestante: String(plat.quantite_restante),
      estDisponible: plat.est_disponible
    });
    definirImage(null);
    definirErreur("");
    definirSucces("");
  }

  async function enregistrerModification(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    if (!edition) return;
    definirErreur("");
    definirSucces("");
    const stock = Number(edition.quantiteRestante);
    if (!Number.isInteger(stock) || stock < 0 || stock > edition.plat.quantite_totale) {
      definirErreur("Le stock restant doit être un nombre entier entre zéro et le stock total.");
      return;
    }
    try {
      const urlImage = image ? await televerserImage(image) : undefined;
      await modifierPlat(edition.plat.id, {
        nom: edition.nom.trim(),
        description: edition.description.trim() || null,
        prix: Number(edition.prix),
        quantite_restante: stock,
        est_disponible: edition.estDisponible && stock > 0,
        ...(urlImage ? { url_image: urlImage } : {})
      });
      await actualiserPlats();
      definirEdition(null);
      definirImage(null);
      definirSucces(`Le plat « ${edition.nom} » a été modifié.`);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function retirerDuMenu(plat: Plat) {
    if (!window.confirm(`Retirer « ${plat.nom} » du menu ?`)) return;
    try {
      await desactiverPlat(plat.id);
      await actualiserPlats();
      if (edition?.plat.id === plat.id) definirEdition(null);
      definirSucces(`Le plat « ${plat.nom} » a été retiré du menu.`);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  const aujourdhui = dateLocale(new Date());
  const demain = new Date();
  demain.setDate(demain.getDate() + 1);
  const datesDisponibles = [aujourdhui, dateLocale(demain)];

  return (
    <Coquille>
      <h1 className="titre-page">Mes plats</h1>
      <section className="mt-6 rounded-3xl bg-white p-6" id="formulaire-plat">
        <h2 className="text-xl font-bold">Publier un plat</h2>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(evenement) => void soumettre(evenement)}>
          <label className="champ">Nom<input onChange={(e) => definirNom(e.target.value)} required value={nom} /></label>
          <label className="champ">Catégorie<select onChange={(e) => definirCategorieId(e.target.value)} required value={categorieId}><option value="">Choisir…</option>{categories.map((categorie) => <option key={categorie.id} value={categorie.id}>{categorie.nom}</option>)}</select></label>
          <label className="champ">Prix<input min="1" onChange={(e) => definirPrix(e.target.value)} required step="1" type="number" value={prix} /></label>
          <label className="champ">Date de service<select onChange={(e) => definirDateService(e.target.value)} value={dateService}>{datesDisponibles.map((date) => <option key={date} value={date}>{date === aujourdhui ? "Aujourd'hui" : "Demain"}</option>)}</select></label>
          <label className="champ">Nombre de parts<input min="1" onChange={(e) => definirQuantite(e.target.value)} required type="number" value={quantite} /></label>
          <label className="champ">Photo (caméra ou galerie)<input accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(e) => definirImage(e.target.files?.[0] ?? null)} type="file" /></label>
          <label className="champ sm:col-span-2">Description<textarea onChange={(e) => definirDescription(e.target.value)} rows={3} value={description} /></label>
          {erreur && <p className="message-erreur sm:col-span-2">{erreur}</p>}
          <button className="bouton-primaire sm:col-span-2" type="submit">Publier le plat</button>
        </form>
      </section>
      {succes && <p className="message-succes mt-4">{succes}</p>}
      <h2 className="mt-9 text-xl font-bold" id="plats-publies">Plats publiés</h2>
      {chargement ? <div className="mt-4"><EtatChargement /></div> : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plats.map((plat) => (
            <CartePlat
              actions={
                <>
                  {!plat.est_disponible && <p className="text-center text-sm font-semibold text-corail">Indisponible</p>}
                  <div className="flex gap-2">
                    <button className="flex-1 rounded-xl border border-emerald-950/15 bg-white px-3 py-2 text-sm font-semibold" onClick={() => commencerModification(plat)} type="button">Modifier</button>
                    <button className="flex-1 rounded-xl px-3 py-2 text-sm font-semibold text-corail" onClick={() => void retirerDuMenu(plat)} type="button">Supprimer</button>
                  </div>
                  {edition?.plat.id === plat.id && (
                    <form className="space-y-3 rounded-2xl bg-white p-4 shadow-sm" onSubmit={(evenement) => void enregistrerModification(evenement)}>
                      <label className="champ">Nom<input onChange={(evenement) => definirEdition({ ...edition, nom: evenement.target.value })} required value={edition.nom} /></label>
                      <label className="champ">Description<textarea onChange={(evenement) => definirEdition({ ...edition, description: evenement.target.value })} rows={2} value={edition.description} /></label>
                      <label className="champ">Prix<input min="1" onChange={(evenement) => definirEdition({ ...edition, prix: evenement.target.value })} required step="1" type="number" value={edition.prix} /></label>
                      <label className="champ">Stock restant<input min="0" max={plat.quantite_totale} onChange={(evenement) => definirEdition({ ...edition, quantiteRestante: evenement.target.value })} required type="number" value={edition.quantiteRestante} /></label>
                      <label className="champ">Nouvelle photo<input accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(evenement) => definirImage(evenement.target.files?.[0] ?? null)} type="file" /></label>
                      <label className="flex items-center gap-2 text-sm font-semibold"><input checked={edition.estDisponible} onChange={(evenement) => definirEdition({ ...edition, estDisponible: evenement.target.checked })} type="checkbox" />Disponible à la commande</label>
                      {erreur && <p className="message-erreur">{erreur}</p>}
                      <div className="flex gap-2">
                        <button className="bouton-primaire flex-1" type="submit">Enregistrer</button>
                        <button className="flex-1 rounded-xl border border-emerald-950/15 px-3 py-2 text-sm font-semibold" onClick={() => definirEdition(null)} type="button">Annuler</button>
                      </div>
                    </form>
                  )}
                </>
              }
              key={plat.id}
              plat={plat}
            />
          ))}
        </div>
      )}
    </Coquille>
  );
}
