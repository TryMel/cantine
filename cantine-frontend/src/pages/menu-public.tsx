import Image from "next/image";
import Link from "next/link";
import type { GetServerSideProps } from "next";

import { DonneesStructurees } from "@/components/DonneesStructurees/DonneesStructurees";
import { Seo } from "@/components/Seo/Seo";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

interface PlatPublic {
  id: number;
  nom: string;
  description: string | null;
  url_image: string | null;
  prix: string | number;
  date_service: string;
  quantite_restante: number;
  est_disponible: boolean;
}

interface Proprietes {
  plats: PlatPublic[];
  erreur: string | null;
}

const adresseApi = process.env.API_URL_INTERNE ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const adresseSite = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const getServerSideProps: GetServerSideProps<Proprietes> = async ({ res }) => {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  try {
    const reponse = await fetch(`${adresseApi}/api/v1/public/menu`);
    if (!reponse.ok) {
      return { props: { plats: [], erreur: "Le menu est momentanément indisponible." } };
    }
    const plats = await reponse.json() as PlatPublic[];
    return { props: { plats, erreur: null } };
  } catch {
    return { props: { plats: [], erreur: "Le menu est momentanément indisponible." } };
  }
};

export default function MenuPublic({ plats, erreur }: Proprietes) {
  const menuStructure = {
    "@context": "https://schema.org",
    "@type": "Menu",
    name: "Menu de la cantine",
    url: new URL("/menu-public", adresseSite).toString(),
    hasMenuItem: plats.map((plat) => ({
      "@type": "MenuItem",
      name: plat.nom,
      description: plat.description ?? "",
      offers: {
        "@type": "Offer",
        price: Number(plat.prix).toFixed(0),
        priceCurrency: "XOF",
        availability: plat.est_disponible && plat.quantite_restante > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock"
      }
    }))
  };

  return (
    <main className="min-h-screen bg-creme text-encre">
      <Seo
        titre="Menu public de la cantine"
        description="Consultez les plats disponibles aujourd'hui et demain, leurs descriptions et leurs prix en FCFA."
        motsCles="menu cantine, plats du jour, repas étudiant, prix FCFA"
        cheminCanonique="/menu-public"
      />
      <DonneesStructurees donnees={menuStructure} />
      <header className="border-b border-emerald-950/10 bg-white">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link className="text-xl font-black" href="/">Cantine<span className="text-feuille">.</span></Link>
          <div className="flex gap-4 text-sm font-semibold">
            <Link href="/faq">FAQ</Link>
            <Link href="/connexion">Connexion</Link>
          </div>
        </nav>
      </header>
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="titre-page">Menu public</h1>
        <p className="mt-3 max-w-2xl text-encre/65">
          Plats actifs et portions disponibles, sans connexion. La réservation du lendemain reste soumise à l&apos;heure limite.
        </p>
        {erreur ? (
          <p className="message-erreur mt-8">{erreur}</p>
        ) : plats.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-white p-6 text-encre/65">Aucun plat disponible aujourd&apos;hui ou demain.</p>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {plats.map((plat) => {
              const image = plat.url_image
                ? `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}${plat.url_image}`
                : null;
              return (
                <article className="overflow-hidden rounded-3xl bg-white shadow-sm" key={plat.id}>
                  {image ? (
                    <Image
                      alt={`Plat : ${plat.nom}`}
                      className="h-48 w-full object-cover"
                      height={192}
                      loading="lazy"
                      unoptimized
                      src={image}
                      width={480}
                    />
                  ) : (
                    <div aria-label={`Aucune image pour ${plat.nom}`} className="flex h-48 items-center justify-center bg-emerald-50 text-5xl">🍲</div>
                  )}
                  <div className="space-y-3 p-5">
                    <div className="flex justify-between gap-3">
                      <h2 className="font-bold">{plat.nom}</h2>
                      <span className="whitespace-nowrap font-bold text-feuille">{formaterMonnaie(plat.prix)}</span>
                    </div>
                    {plat.description && <p className="text-sm text-encre/65">{plat.description}</p>}
                    <p className="text-sm text-encre/60">
                      {new Date(`${plat.date_service}T12:00:00`).toLocaleDateString("fr-FR", {
                        weekday: "long", day: "numeric", month: "long"
                      })} · {plat.quantite_restante} portion(s) disponible(s)
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <Link className="mt-8 inline-flex font-semibold text-feuille" href="/faq">Voir les règles et horaires →</Link>
      </section>
    </main>
  );
}
