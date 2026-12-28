import type { GetServerSideProps } from "next";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { DonneesStructurees } from "@/components/DonneesStructurees/DonneesStructurees";
import { Seo } from "@/components/Seo/Seo";
import { IconeCantine } from "@/composants/IconeCantine";
import { clientApi, messageErreur } from "@/services/clientApi";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";
import type { EtablissementPublic } from "@/types";

interface PlatPublic {
  id: number;
  categorie_id: number;
  nom_categorie?: string | null;
  nom: string;
  description: string | null;
  url_image: string | null;
  prix: string | number;
  reduction_pourcent?: number;
  prix_final?: string | number | null;
  date_service: string;
  quantite_restante: number;
  est_disponible: boolean;
}

interface Proprietes {
  plats: PlatPublic[];
  universites: EtablissementPublic[];
  universiteInitiale: number | null;
  erreur: string | null;
}

const adresseApi = process.env.API_URL_INTERNE ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const adresseSite = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const getServerSideProps: GetServerSideProps<Proprietes> = async ({ res, query }) => {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  const valeurUniversite = typeof query.id_universite === "string" ? Number(query.id_universite) : NaN;
  const universiteInitiale = Number.isInteger(valeurUniversite) && valeurUniversite > 0 ? valeurUniversite : null;
  try {
    const [reponseMenu, reponseUniversites] = await Promise.all([
      fetch(`${adresseApi}/api/v1/public/menu${universiteInitiale ? `?id_universite=${universiteInitiale}` : ""}`),
      fetch(`${adresseApi}/api/v1/public/universites`)
    ]);
    const plats = reponseMenu.ok ? (await reponseMenu.json()) as PlatPublic[] : [];
    const universites = reponseUniversites.ok ? (await reponseUniversites.json()) as EtablissementPublic[] : [];
    return {
      props: {
        plats,
        universites,
        universiteInitiale,
        erreur: reponseMenu.ok ? null : "Le menu est momentanément indisponible."
      }
    };
  } catch {
    return { props: { plats: [], universites: [], universiteInitiale, erreur: "Le menu est momentanément indisponible." } };
  }
};

export default function MenuPublic({ plats: platsInitiaux, universites, universiteInitiale, erreur: erreurInitiale }: Proprietes) {
  const [plats, definirPlats] = useState(platsInitiaux);
  const [universiteActive, definirUniversiteActive] = useState(universiteInitiale ? String(universiteInitiale) : "");
  const [erreurMenu, definirErreurMenu] = useState(erreurInitiale);
  const [menuEnCours, definirMenuEnCours] = useState(false);
  const [recherche, definirRecherche] = useState("");
  const [categorieActive, definirCategorieActive] = useState("TOUTES");

  useEffect(() => {
    void (async () => {
      definirMenuEnCours(true);
      definirErreurMenu("");
      try {
        const { data } = await clientApi.get<PlatPublic[]>("/api/v1/public/menu", {
          params: universiteActive ? { id_universite: Number(universiteActive) } : {}
        });
        definirPlats(data);
      } catch (cause) {
        definirErreurMenu(messageErreur(cause));
      } finally {
        definirMenuEnCours(false);
      }
    })();
  }, [universiteActive]);

  const categories = useMemo(
    () => Array.from(new Set(plats.map((p) => p.nom_categorie).filter((n): n is string => Boolean(n)))),
    [plats]
  );

  const platsFiltres = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    return plats.filter((plat) => {
      const okCat = categorieActive === "TOUTES" || plat.nom_categorie === categorieActive;
      const okTexte = !terme || plat.nom.toLowerCase().includes(terme) || (plat.description ?? "").toLowerCase().includes(terme);
      return okCat && okTexte;
    });
  }, [plats, recherche, categorieActive]);

  const menuStructure = {
    "@context": "https://schema.org",
    "@type": "Menu",
    name: "Menu de la cantine",
    url: new URL("/menu-public", adresseSite).toString(),
    hasMenuItem: plats.map((plat) => ({
      "@type": "MenuItem", name: plat.nom, description: plat.description ?? "",
      offers: { "@type": "Offer", price: Number(plat.prix_final ?? plat.prix).toFixed(0), priceCurrency: "XOF", availability: plat.est_disponible && plat.quantite_restante > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" }
    }))
  };

  return (
    <div className="min-h-screen text-encre">
      <Seo titre="Menu public | Cantine" description="Plats disponibles aujourd'hui et demain, prix en FCFA et promotions." cheminCanonique="/menu-public" />
      <DonneesStructurees donnees={menuStructure} />
      <header className="border-b border-bord bg-white">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <Link className="flex items-center gap-2 text-lg font-extrabold" href="/"><IconeCantine nom="cantine" taille={26} /> Cantine</Link>
          <div className="flex items-center gap-3 text-sm font-semibold">
            <Link className="text-encre/70 hover:text-encre" href="/faq">FAQ</Link>
            <Link className="bouton-primaire !px-4 !py-2" href="/connexion">Commander</Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="titre-page flex items-center gap-2.5"><IconeCantine nom="plat" taille={32} /> Menu du jour & demain</h1>
        <p className="mt-2 text-sm text-encre/65">Consultez les plats disponibles sans compte. Connectez-vous pour commander.</p>
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <label className="champ min-w-[220px] flex-1">
            Université
            <select onChange={(e) => { definirUniversiteActive(e.target.value); definirCategorieActive("TOUTES"); }} value={universiteActive}>
              <option value="">Toutes les universités</option>
              {universites.map((universite) => <option key={universite.id_universite} value={universite.id_universite}>{universite.sigle} — {universite.nom_complet}</option>)}
            </select>
          </label>
          <label className="relative min-w-[200px] flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"><IconeCantine nom="recherche" taille={16} /></span>
            <input aria-label="Rechercher un plat" className="w-full rounded-xl border border-bord bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-safran" onChange={(e) => definirRecherche(e.target.value)} placeholder="Rechercher un plat…" type="search" value={recherche} />
          </label>
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button className={`onglet ${categorieActive === "TOUTES" ? "onglet-actif" : "border border-bord bg-white"}`} onClick={() => definirCategorieActive("TOUTES")} type="button">Toutes</button>
              {categories.map((cat) => (
                <button className={`onglet ${categorieActive === cat ? "onglet-actif" : "border border-bord bg-white"}`} key={cat} onClick={() => definirCategorieActive(cat)} type="button">{cat}</button>
              ))}
            </div>
          )}
        </div>
        {erreurMenu ? (
          <p className="message-erreur mt-6">{erreurMenu}</p>
        ) : menuEnCours ? (
          <p className="carte mt-6 p-6 text-center text-sm text-encre/60" role="status">Chargement du menu…</p>
        ) : platsFiltres.length === 0 ? (
          <div className="carte mt-6 flex flex-col items-center gap-2 p-10 text-center text-sm text-encre/60">
            <IconeCantine nom="assiette" taille={44} /> Aucun plat disponible pour le moment.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {platsFiltres.map((plat) => {
              const image = plat.url_image ? `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}${plat.url_image}` : null;
              const red = plat.reduction_pourcent ?? 0;
              return (
                <article className="carte overflow-hidden" key={plat.id}>
                  <div className="relative aspect-[16/10] bg-sable">
                    {image ? (
                      <Image alt={`Plat : ${plat.nom}`} className="h-full w-full object-cover" height={260} loading="lazy" unoptimized src={image} width={420} />
                    ) : (
                      <div className="flex h-full items-center justify-center"><IconeCantine nom="plat" taille={58} /></div>
                    )}
                    {red > 0 && (
                      <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-basilic px-2 py-0.5 text-xs font-bold text-white">
                        <IconeCantine nom="promo" taille={14} /> -{red}%
                      </span>
                    )}
                  </div>
                  <div className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-bold">{plat.nom}</h2>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-sm font-bold text-safran tabular-nums">{formaterMonnaie(plat.prix_final ?? plat.prix)}</p>
                        {red > 0 && <p className="font-mono text-[11px] text-encre/40 line-through">{formaterMonnaie(plat.prix)}</p>}
                      </div>
                    </div>
                    {plat.description && <p className="line-clamp-2 text-xs text-encre/65">{plat.description}</p>}
                    <p className="text-xs font-medium text-encre/55">
                      {new Date(`${plat.date_service}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} · {plat.quantite_restante} part(s)
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
