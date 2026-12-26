import { FormEvent, useEffect, useState } from "react";

import { CartePlat } from "@/composants/CartePlat";
import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import { creerPlat, desactiverPlat, listerCategories, listerMesPlats, modifierPlat, televerserImage } from "@/services/servicePlat";
import type { Categorie, Plat } from "@/types";

interface EditionPlat { plat: Plat; nom: string; description: string; prix: string; reduction: number; quantiteRestante: string; estDisponible: boolean; }
function dateLocale(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
const PROMOS = [0, 10, 20, 30];

export default function PlatsCantine() {
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [categories, definirCategories] = useState<Categorie[]>([]);
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [nom, definirNom] = useState("");
  const [description, definirDescription] = useState("");
  const [prix, definirPrix] = useState("");
  const [reduction, definirReduction] = useState(0);
  const [categorieId, definirCategorieId] = useState("");
  const [dateService, definirDateService] = useState(dateLocale(new Date()));
  const [quantite, definirQuantite] = useState("20");
  const [image, definirImage] = useState<File | null>(null);
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(true);
  const [edition, definirEdition] = useState<EditionPlat | null>(null);

  async function actualiserPlats() { definirPlats(await listerMesPlats()); }

  useEffect(() => {
    void Promise.all([listerCategories(), listerMesPlats()])
      .then(([cats, liste]) => { definirCategories(cats); definirPlats(liste); if (cats[0]) definirCategorieId(String(cats[0].id)); })
      .catch((cause: unknown) => definirErreur(messageErreur(cause)))
      .finally(() => definirChargement(false));
  }, []);

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault(); definirErreur("");
    try {
      const urlImage = image ? await televerserImage(image) : undefined;
      await creerPlat({ categorie_id: Number(categorieId), nom, description, prix: Number(prix), reduction_pourcent: reduction, date_service: dateService, quantite_totale: Number(quantite), max_par_personne: 2, url_image: urlImage });
      definirNom(""); definirDescription(""); definirPrix(""); definirReduction(0); definirImage(null);
      notifier("Plat publié !", "succes"); await actualiserPlats();
    } catch (cause) { definirErreur(messageErreur(cause)); }
  }

  async function appliquerPromoRapide(plat: Plat, pct: number) {
    try { await modifierPlat(plat.id, { reduction_pourcent: pct }); await actualiserPlats(); notifier(pct > 0 ? `Promo -${pct}% activée` : "Prix normal rétabli", "succes"); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }

  function commencerModification(plat: Plat) {
    definirEdition({ plat, nom: plat.nom, description: plat.description ?? "", prix: plat.prix, reduction: plat.reduction_pourcent ?? 0, quantiteRestante: String(plat.quantite_restante), estDisponible: plat.est_disponible });
    definirImage(null); definirErreur("");
  }

  async function enregistrerModification(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault(); if (!edition) return; definirErreur("");
    const stock = Number(edition.quantiteRestante);
    if (!Number.isInteger(stock) || stock < 0 || stock > edition.plat.quantite_totale) { definirErreur("Stock restant invalide."); return; }
    try {
      const urlImage = image ? await televerserImage(image) : undefined;
      await modifierPlat(edition.plat.id, { nom: edition.nom.trim(), description: edition.description.trim() || null, prix: Number(edition.prix), reduction_pourcent: edition.reduction, quantite_restante: stock, est_disponible: edition.estDisponible && stock > 0, ...(urlImage ? { url_image: urlImage } : {}) });
      await actualiserPlats(); definirEdition(null); definirImage(null); notifier("Plat mis à jour", "succes");
    } catch (cause) { definirErreur(messageErreur(cause)); }
  }

  async function retirerDuMenu(plat: Plat) {
    if (!window.confirm(`Retirer « ${plat.nom} » du menu ?`)) return;
    try { await desactiverPlat(plat.id); await actualiserPlats(); notifier("Plat retiré du menu", "info"); }
    catch (cause) { definirErreur(messageErreur(cause)); }
  }

  const aujourdhui = dateLocale(new Date());
  const demain = new Date(); demain.setDate(demain.getDate() + 1);
  const datesDisponibles = [aujourdhui, dateLocale(demain)];

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="plat" taille={30} /> Mes plats & réductions</h1>
      <section className="carte mt-5 p-5" id="formulaire-plat">
        <h2 className="flex items-center gap-2 font-bold"><IconeCantine nom="plus" taille={18} /> Publier un plat</h2>
        <form className="mt-4 grid gap-3.5 sm:grid-cols-2" onSubmit={(e) => void soumettre(e)}>
          <label className="champ">Nom<input onChange={(e) => definirNom(e.target.value)} placeholder="Ex : Riz gras poulet" required value={nom} /></label>
          <label className="champ">Catégorie<select onChange={(e) => definirCategorieId(e.target.value)} required value={categorieId}><option value="">Choisir…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}</select></label>
          <label className="champ">Prix (FCFA)<input min="1" onChange={(e) => definirPrix(e.target.value)} placeholder="1500" required step="1" type="number" value={prix} /></label>
          <label className="champ">Parts disponibles<input min="1" onChange={(e) => definirQuantite(e.target.value)} required type="number" value={quantite} /></label>
          <label className="champ">Service<select onChange={(e) => definirDateService(e.target.value)} value={dateService}>{datesDisponibles.map((d) => <option key={d} value={d}>{d === aujourdhui ? "Aujourd'hui" : "Demain (J-1)"}</option>)}</select></label>
          <label className="champ"><span className="inline-flex items-center gap-1.5">Photo <IconeCantine nom="photo" taille={15} /></span><input accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(e) => definirImage(e.target.files?.[0] ?? null)} type="file" /></label>
          <div className="sm:col-span-2">
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"><IconeCantine nom="promo" taille={16} /> Réduction promo</p>
            <div className="flex flex-wrap gap-2">
              {PROMOS.map((pct) => (
                <button className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${reduction === pct ? "border-basilic bg-basilic text-white" : "border-bord bg-white hover:bg-sable"}`} key={pct} onClick={() => definirReduction(pct)} type="button">{pct === 0 ? "Sans promo" : `-${pct}%`}</button>
              ))}
            </div>
          </div>
          <label className="champ sm:col-span-2">Description<textarea onChange={(e) => definirDescription(e.target.value)} rows={2} value={description} /></label>
          {erreur && <p className="message-erreur sm:col-span-2">{erreur}</p>}
          <button className="bouton-primaire sm:col-span-2" type="submit">Publier le plat</button>
        </form>
      </section>
      <h2 className="mt-8 text-lg font-extrabold" id="plats-publies">Plats publiés</h2>
      {chargement ? <div className="mt-4"><EtatChargement nombre={3} variante="cartes" /></div> : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plats.map((plat) => (
            <CartePlat
              actions={
                <>
                  <div>
                    <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase text-encre/50"><IconeCantine nom="promo" taille={13} /> Promo rapide</p>
                    <div className="flex gap-1.5">
                      {PROMOS.map((pct) => {
                        const actif = (plat.reduction_pourcent ?? 0) === pct;
                        return <button className={`flex-1 rounded-lg border py-1 text-xs font-bold ${actif ? "border-basilic bg-basilic text-white" : "border-bord bg-creme hover:bg-sable"}`} key={pct} onClick={() => void appliquerPromoRapide(plat, pct)} type="button">{pct === 0 ? "0%" : `-${pct}%`}</button>;
                      })}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="bouton-contour flex-1 !py-2 text-xs" onClick={() => commencerModification(plat)} type="button"><IconeCantine nom="modifier" taille={14} /> Modifier</button>
                    <button className="flex-1 rounded-xl px-3 py-2 text-xs font-semibold text-corail hover:bg-rose-50" onClick={() => void retirerDuMenu(plat)} type="button">Retirer</button>
                  </div>
                  {edition?.plat.id === plat.id && (
                    <form className="space-y-2.5 rounded-xl bg-creme p-3.5" onSubmit={(e) => void enregistrerModification(e)}>
                      <label className="champ">Nom<input onChange={(e) => definirEdition({ ...edition, nom: e.target.value })} required value={edition.nom} /></label>
                      <label className="champ">Prix<input min="1" onChange={(e) => definirEdition({ ...edition, prix: e.target.value })} required step="1" type="number" value={edition.prix} /></label>
                      <label className="champ">Réduction (%)<input max="80" min="0" onChange={(e) => definirEdition({ ...edition, reduction: Number(e.target.value) })} type="number" value={edition.reduction} /></label>
                      <label className="champ">Stock restant<input max={plat.quantite_totale} min="0" onChange={(e) => definirEdition({ ...edition, quantiteRestante: e.target.value })} required type="number" value={edition.quantiteRestante} /></label>
                      <label className="flex items-center gap-2 text-xs font-semibold"><input checked={edition.estDisponible} onChange={(e) => definirEdition({ ...edition, estDisponible: e.target.checked })} type="checkbox" />Disponible</label>
                      <div className="flex gap-2">
                        <button className="bouton-primaire flex-1 !py-2 text-xs" type="submit">Enregistrer</button>
                        <button className="bouton-contour flex-1 !py-2 text-xs" onClick={() => definirEdition(null)} type="button">Annuler</button>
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
