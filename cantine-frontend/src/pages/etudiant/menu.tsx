import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { CartePlat, prixPlatEffectif } from "@/composants/CartePlat";
import { CompteAReboursJ1 } from "@/composants/CompteAReboursJ1";
import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinPanier } from "@/magasins/magasinPanier";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import { listerCategories, listerPlats } from "@/services/servicePlat";
import { obtenirConfigPublique } from "@/services/servicePublic";
import type { Categorie, ConfigPublique, Plat } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

function dateLocale(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function MenuEtudiant() {
  const [demain, definirDemain] = useState(false);
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [categories, definirCategories] = useState<Categorie[]>([]);
  const [config, definirConfig] = useState<ConfigPublique | null>(null);
  const [categorieId, definirCategorieId] = useState<number | "TOUTES">("TOUTES");
  const [recherche, definirRecherche] = useState("");
  const [chargement, definirChargement] = useState(true);
  const [erreur, definirErreur] = useState("");
  const articles = utiliserMagasinPanier((etat) => etat.articles);
  const ajouter = utiliserMagasinPanier((etat) => etat.ajouter);
  const definirType = utiliserMagasinPanier((etat) => etat.definirType);
  const notifier = utiliserMagasinToast((etat) => etat.notifier);

  const dateService = useMemo(() => {
    const d = new Date();
    if (demain) d.setDate(d.getDate() + 1);
    return dateLocale(d);
  }, [demain]);

  useEffect(() => {
    void Promise.all([listerCategories(), obtenirConfigPublique()])
      .then(([cats, cfg]) => { definirCategories(cats); definirConfig(cfg); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let actif = true;
    definirChargement(true); definirErreur("");
    void listerPlats(dateService)
      .then((res) => { if (actif) definirPlats(res); })
      .catch((cause: unknown) => { if (actif) definirErreur(messageErreur(cause)); })
      .finally(() => { if (actif) definirChargement(false); });
    return () => { actif = false; };
  }, [dateService]);

  const mapCategories = useMemo(() => new Map(categories.map((c) => [c.id, c.nom])), [categories]);
  const qtePanier = useMemo(() => new Map(articles.map((a) => [a.plat.id, a.quantite])), [articles]);
  const platsFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return plats.filter((p) => (categorieId === "TOUTES" || p.categorie_id === categorieId) && (!q || p.nom.toLowerCase().includes(q) || (p.description ?? "").toLowerCase().includes(q)));
  }, [plats, categorieId, recherche]);

  const nbTotal = articles.reduce((s, a) => s + a.quantite, 0);
  const montantTotal = articles.reduce((s, a) => s + prixPlatEffectif(a.plat) * a.quantite, 0);

  function ajouterAuPanier(plat: Plat) {
    if (definirType(demain ? "RESERVATION_J1" : "ACHAT_DIRECT_JOUR_J")) notifier("Panier vidé pour changer de date.", "info");
    const res = ajouter(plat);
    notifier(res.ok ? `Ajouté : ${plat.nom}` : "Stock max atteint.", res.ok ? "succes" : "info");
  }

  return (
    <Coquille>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="plat" taille={30} /> Menu</h1>
          {config && <CompteAReboursJ1 heureLimite={config.heure_limite_reservation} />}
        </div>
        <div className="inline-flex rounded-xl border border-bord bg-white p-1">
          <button className={`onglet ${!demain ? "onglet-actif" : ""}`} onClick={() => definirDemain(false)} type="button">Aujourd&apos;hui</button>
          <button className={`onglet ${demain ? "onglet-actif" : ""}`} onClick={() => definirDemain(true)} type="button">Demain (J-1)</button>
        </div>
      </div>

      {!demain && config && !config.achats_directs_actifs && (
        <p className="mb-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          <IconeCantine nom="erreur" taille={18} /> Achats du jour en pause. Passez sur « Demain (J-1) ».
        </p>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        <label className="relative min-w-[200px] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"><IconeCantine nom="recherche" taille={16} /></span>
          <input aria-label="Rechercher un plat" className="w-full rounded-xl border border-bord bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-safran" onChange={(e) => definirRecherche(e.target.value)} placeholder="Rechercher un plat…" type="search" value={recherche} />
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button className={`onglet ${categorieId === "TOUTES" ? "onglet-actif" : "border border-bord bg-white"}`} onClick={() => definirCategorieId("TOUTES")} type="button">Toutes</button>
          {categories.map((cat) => (
            <button className={`onglet ${categorieId === cat.id ? "onglet-actif" : "border border-bord bg-white"}`} key={cat.id} onClick={() => definirCategorieId(cat.id)} type="button">{cat.nom}</button>
          ))}
        </div>
      </div>

      {erreur && <p className="message-erreur mb-5">{erreur}</p>}

      {chargement ? <EtatChargement nombre={6} variante="cartes" /> : platsFiltres.length === 0 ? (
        <div className="carte flex flex-col items-center gap-2 p-10 text-center text-sm text-encre/60">
          <IconeCantine nom="assiette" taille={44} /> Aucun plat disponible pour cette date.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {platsFiltres.map((plat) => (
            <CartePlat action={() => ajouterAuPanier(plat)} key={plat.id} nomCategorie={mapCategories.get(plat.categorie_id)} plat={plat} quantiteDansPanier={qtePanier.get(plat.id) ?? 0} />
          ))}
        </div>
      )}

      {nbTotal > 0 && (
        <div className="fixed bottom-20 left-4 right-4 z-30 mx-auto max-w-md md:bottom-5">
          <Link className="flex items-center justify-between rounded-2xl bg-encre px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#332B26]" href="/etudiant/panier">
            <span className="inline-flex items-center gap-2"><IconeCantine nom="panier" taille={18} /> {nbTotal} article(s) · {formaterMonnaie(montantTotal)}</span>
            <span className="font-bold text-amber-300">Payer →</span>
          </Link>
        </div>
      )}
    </Coquille>
  );
}
