import type { AppProps } from "next/app";
import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect } from "react";

import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { utiliserMagasinPanier } from "@/magasins/magasinPanier";
import "@/styles/globals.css";

export default function Application({ Component, pageProps }: AppProps) {
  const routeur = useRouter();
  const pagePrivee = [
    "/etudiant/",
    "/cantine/",
    "/admin/",
    "/paiement/"
  ].some((prefixe) => routeur.pathname.startsWith(prefixe))
    || ["/connexion", "/inscription"].includes(routeur.pathname);

  useEffect(() => {
    void utiliserMagasinAuth.persist.rehydrate();
    void utiliserMagasinPanier.persist.rehydrate();
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker.getRegistrations().then((enregistrements) =>
        Promise.all(enregistrements.map((enregistrement) => enregistrement.unregister()))
      );
      return;
    }
    void navigator.serviceWorker.register("/sw.js");
  }, []);

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#18332d" />
        <meta name="robots" content={pagePrivee ? "noindex, nofollow" : "index, follow"} />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/icons/cantine.svg" type="image/svg+xml" />
        <title>Cantine</title>
      </Head>
      <Component {...pageProps} />
    </>
  );
}
