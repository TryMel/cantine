import Head from "next/head";

interface Proprietes {
  titre: string;
  description: string;
  motsCles?: string;
  image?: string;
  cheminCanonique: string;
  public?: boolean;
}

const adresseSite = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export function Seo({
  titre,
  description,
  motsCles = "cantine, menu, réservation de repas",
  image = "/icons/cantine.svg",
  cheminCanonique,
  public: estPublic = true
}: Proprietes) {
  const canonique = new URL(cheminCanonique, adresseSite).toString();
  const imageAbsolue = new URL(image, adresseSite).toString();

  return (
    <Head>
      <title>{titre}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={motsCles} />
      <meta name="robots" content={estPublic ? "index, follow" : "noindex, nofollow"} />
      <link rel="canonical" href={canonique} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={titre} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={imageAbsolue} />
      <meta property="og:url" content={canonique} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={titre} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageAbsolue} />
    </Head>
  );
}
