import type { AppProps } from "next/app";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect } from "react";

import { ZoneToasts } from "@/composants/ZoneToasts";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";
import { utiliserMagasinPanier } from "@/magasins/magasinPanier";
import { synchroniserThemeInterface } from "@/utilitaires/theme";
import "@/styles/globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap"
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-jetbrains",
  display: "swap"
});

export default function Application({ Component, pageProps }: AppProps) {
  const routeur = useRouter();
  const pagePrivee =
    ["/etudiant/", "/cantine/", "/admin/", "/paiement/"].some((prefixe) =>
      routeur.pathname.startsWith(prefixe)
    ) || ["/connexion", "/inscription"].includes(routeur.pathname);

  useEffect(() => {
    const desabonnerTheme = synchroniserThemeInterface();
    void utiliserMagasinAuth.persist.rehydrate();
    void utiliserMagasinPanier.persist.rehydrate();
    if (!("serviceWorker" in navigator)) return desabonnerTheme;
    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((enregistrements) =>
          Promise.all(enregistrements.map((enregistrement) => enregistrement.unregister()))
        );
      return desabonnerTheme;
    }
    void navigator.serviceWorker.register("/sw.js");
    return desabonnerTheme;
  }, []);

  return (
    <div className={`${jakarta.variable} ${jetbrains.variable} font-sans`}>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#18181B" />
        <meta name="robots" content={pagePrivee ? "noindex, nofollow" : "index, follow"} />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/icons/cantine.svg" type="image/svg+xml" />
        <title>Cantine</title>
      </Head>
      <Component {...pageProps} />
      <ZoneToasts />
    </div>
  );
}

