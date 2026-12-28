import type { ReactNode } from "react";

export type NomIcone =
  | "cantine"
  | "plat"
  | "assiette"
  | "panier"
  | "ticket"
  | "profil"
  | "etudiant"
  | "cuisiniere"
  | "ecole"
  | "accueil"
  | "file"
  | "valider"
  | "annuler"
  | "erreur"
  | "attente"
  | "horloge"
  | "verrou"
  | "solde"
  | "carte"
  | "promo"
  | "cadeau"
  | "parrainage"
  | "recherche"
  | "photo"
  | "copier"
  | "reglages"
  | "stats"
  | "export"
  | "audit"
  | "plus"
  | "modifier"
  | "telephone"
  | "email"
  | "eclair"
  | "flamme"
  | "horsligne"
  | "fete"
  | "aide";

const trait = {
  stroke: "#1F1A17",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const
};

const dessins: Record<NomIcone, ReactNode> = {
  cantine: (
    <>
      <path d="M6 19h20" {...trait} />
      <path d="M7 19a9 9 0 0 1 18 0Z" fill="#F59E0B" {...trait} />
      <path d="M10.5 16.5a6.5 6.5 0 0 1 4-4.5" stroke="#FFF8EE" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <circle cx="16" cy="8.5" r="2" fill="#C84B20" {...trait} />
      <rect x="4" y="19" width="24" height="4" rx="2" fill="#C84B20" {...trait} />
      <path d="M11 4.5c0-1.3 1.2-1.5 1.2-2.5M21 4.5c0-1.3 1.2-1.5 1.2-2.5" stroke="#C84B20" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </>
  ),
  plat: (
    <>
      <path d="M5 15h22c0 6-4.5 10-11 10S5 21 5 15Z" fill="#C84B20" {...trait} />
      <path d="M7 15a9 9 0 0 1 18 0" fill="#FFF8EE" {...trait} />
      <circle cx="13" cy="12" r="2" fill="#F59E0B" />
      <circle cx="18.5" cy="11.5" r="2.2" fill="#F59E0B" />
      <path d="M3.5 15h25" {...trait} />
      <path d="M12 6.5c0-1.2 1-1.5 1-2.5M16 5.5c0-1.2 1-1.5 1-2.5M20 6.5c0-1.2 1-1.5 1-2.5" stroke="#C84B20" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </>
  ),
  assiette: (
    <>
      <circle cx="16" cy="16" r="10.5" fill="#FFF8EE" {...trait} />
      <circle cx="16" cy="16" r="6.5" fill="#F2ECE2" {...trait} />
      <path d="M5 9v14M5 9c0-2 2-3 2-3v7H5" fill="#C84B20" {...trait} />
      <path d="M27 7v16M25 7v5a2 2 0 0 0 4 0V7" fill="none" {...trait} />
    </>
  ),
  panier: (
    <>
      <path d="M5 12h22l-2.2 11H7.2L5 12Z" fill="#F59E0B" {...trait} />
      <path d="M10.5 12 13 6M21.5 12 19 6" {...trait} />
      <rect x="3.5" y="10" width="25" height="3.5" rx="1.7" fill="#C84B20" {...trait} />
      <path d="M12 16v4M16 16v4M20 16v4" stroke="#FFF8EE" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  ticket: (
    <>
      <path d="M4 9a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v4a3 3 0 0 0 0 6v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4a3 3 0 0 0 0-6V9Z" fill="#F59E0B" {...trait} />
      <path d="M11 7v18" stroke="#1F1A17" strokeWidth="1.8" strokeDasharray="2.5 2.5" />
      <rect x="14.5" y="12.5" width="9" height="2.2" rx="1" fill="#FFF8EE" />
      <rect x="14.5" y="17" width="6.5" height="2.2" rx="1" fill="#FFF8EE" />
    </>
  ),
  profil: (
    <>
      <circle cx="16" cy="11" r="5" fill="#F59E0B" {...trait} />
      <path d="M6.5 26a9.5 9.5 0 0 1 19 0Z" fill="#C84B20" {...trait} />
    </>
  ),
  etudiant: (
    <>
      <path d="M3 13 16 6l13 7-13 7-13-7Z" fill="#F59E0B" {...trait} />
      <path d="M8.5 16v6.5c0 1.8 3.4 3.5 7.5 3.5s7.5-1.7 7.5-3.5V16" fill="#F59E0B" {...trait} />
      <path d="M27 14v8" stroke="#C84B20" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="27" cy="23" r="1.8" fill="#C84B20" />
    </>
  ),
  cuisiniere: (
    <>
      <path d="M9 17V14a5 5 0 0 1-2-9.5A5.5 5.5 0 0 1 16 3a5.5 5.5 0 0 1 9 1.5 5 5 0 0 1-2 9.5v3H9Z" fill="#FFF8EE" {...trait} />
      <rect x="9" y="17" width="14" height="5" rx="2" fill="#C84B20" {...trait} />
      <path d="M12 22v5M20 22v5M9 27h14" {...trait} />
    </>
  ),
  ecole: (
    <>
      <path d="M4 13 16 5l12 8H4Z" fill="#C84B20" {...trait} />
      <rect x="6" y="13" width="20" height="14" fill="#FFF8EE" {...trait} />
      <rect x="13" y="19" width="6" height="8" fill="#F59E0B" {...trait} />
      <rect x="8.5" y="16" width="3" height="3" fill="#3B6E8C" />
      <rect x="20.5" y="16" width="3" height="3" fill="#3B6E8C" />
      <path d="M3 27h26" {...trait} />
    </>
  ),
  accueil: (
    <>
      <path d="M4 15 16 5l12 10" fill="none" {...trait} />
      <path d="M7 13v13h18V13L16 5 7 13Z" fill="#FFF8EE" {...trait} />
      <rect x="13" y="18" width="6" height="8" fill="#C84B20" {...trait} />
    </>
  ),
  file: (
    <>
      <rect x="7" y="6" width="18" height="21" rx="3" fill="#FFF8EE" {...trait} />
      <rect x="11.5" y="3.5" width="9" height="5" rx="1.5" fill="#F59E0B" {...trait} />
      <path d="M11 13h10M11 17.5h10M11 22h6" stroke="#1F7A4C" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  valider: (
    <>
      <circle cx="16" cy="16" r="12" fill="#1F7A4C" {...trait} />
      <path d="m10.5 16.5 3.8 3.8L22 12" stroke="#FFF8EE" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  annuler: (
    <>
      <circle cx="16" cy="16" r="12" fill="#D9534F" {...trait} />
      <path d="m11.5 11.5 9 9m0-9-9 9" stroke="#FFF8EE" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  erreur: (
    <>
      <path d="M16 4 29 26H3L16 4Z" fill="#F59E0B" {...trait} />
      <path d="M16 12v6" stroke="#1F1A17" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="16" cy="22" r="1.4" fill="#1F1A17" />
    </>
  ),
  attente: (
    <>
      <path d="M8 5h16M8 27h16" {...trait} />
      <path d="M10 5v4l6 7-6 7v4h12v-4l-6-7 6-7V5H10Z" fill="#F59E0B" {...trait} />
    </>
  ),
  horloge: (
    <>
      <circle cx="16" cy="16.5" r="11" fill="#FFF8EE" {...trait} />
      <circle cx="16" cy="16.5" r="8" fill="#FDE68A" />
      <path d="M16 11v6l4 2.5" fill="none" {...trait} />
      <path d="M7 5 4 8M25 5l3 3" {...trait} />
    </>
  ),
  verrou: (
    <>
      <path d="M10 14v-3a6 6 0 0 1 12 0v3" fill="none" {...trait} />
      <rect x="6.5" y="14" width="19" height="13" rx="3" fill="#D9534F" {...trait} />
      <circle cx="16" cy="20.5" r="2" fill="#FFF8EE" />
    </>
  ),
  solde: (
    <>
      <rect x="4" y="8" width="24" height="18" rx="3.5" fill="#1F7A4C" {...trait} />
      <path d="M4 12.5h24" stroke="#FFF8EE" strokeWidth="1.6" strokeOpacity="0.4" />
      <rect x="19" y="14.5" width="9.5" height="6" rx="2" fill="#F59E0B" {...trait} />
      <circle cx="22.5" cy="17.5" r="1.1" fill="#1F1A17" />
    </>
  ),
  carte: (
    <>
      <rect x="3.5" y="7" width="25" height="18" rx="3.5" fill="#3B6E8C" {...trait} />
      <rect x="3.5" y="11.5" width="25" height="4" fill="#1F1A17" />
      <rect x="7" y="19" width="7" height="2.8" rx="1" fill="#F59E0B" />
      <circle cx="23.5" cy="20.4" r="2" fill="#C84B20" />
    </>
  ),
  promo: (
    <>
      <path d="M16 4h11v11L14.5 27.5 3.5 16.5 16 4Z" fill="#1F7A4C" {...trait} />
      <circle cx="22" cy="9.5" r="1.9" fill="#FFF8EE" {...trait} />
      <path d="m11 19.5 6-6" stroke="#FFF8EE" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="11.5" cy="14" r="1.3" fill="#FFF8EE" />
      <circle cx="16.5" cy="19" r="1.3" fill="#FFF8EE" />
    </>
  ),
  cadeau: (
    <>
      <rect x="5" y="13" width="22" height="14" rx="2.5" fill="#C84B20" {...trait} />
      <rect x="3.5" y="9" width="25" height="4.5" rx="1.5" fill="#F59E0B" {...trait} />
      <path d="M16 9v18" stroke="#FFF8EE" strokeWidth="3.2" />
      <path d="M16 9c-2.5-5-8-4.5-6.5-.5S16 9 16 9Zm0 0c2.5-5 8-4.5 6.5-.5S16 9 16 9Z" fill="#FDE68A" {...trait} />
    </>
  ),
  parrainage: (
    <>
      <circle cx="11" cy="11" r="4" fill="#F59E0B" {...trait} />
      <circle cx="21.5" cy="12" r="3.5" fill="#1F7A4C" {...trait} />
      <path d="M3.5 25.5a7.5 7.5 0 0 1 15 0Z" fill="#C84B20" {...trait} />
      <path d="M17.5 25.5a6.2 6.2 0 0 1 11 0Z" fill="#3B6E8C" {...trait} />
    </>
  ),
  recherche: (
    <>
      <circle cx="14" cy="14" r="8" fill="#FFF8EE" {...trait} />
      <circle cx="14" cy="14" r="5" fill="#DCEAF2" />
      <path d="m20.5 20.5 6.5 6.5" stroke="#C84B20" strokeWidth="3.2" strokeLinecap="round" />
    </>
  ),
  photo: (
    <>
      <path d="M4 11a2 2 0 0 1 2-2h4l2-3h8l2 3h4a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V11Z" fill="#3B6E8C" {...trait} />
      <circle cx="16" cy="17.5" r="5" fill="#FFF8EE" {...trait} />
      <circle cx="16" cy="17.5" r="2.5" fill="#F59E0B" />
    </>
  ),
  copier: (
    <>
      <rect x="10" y="9" width="16" height="19" rx="2.5" fill="#FDE68A" {...trait} />
      <rect x="6" y="4" width="16" height="19" rx="2.5" fill="#FFF8EE" {...trait} />
      <path d="M10 10h8M10 14h8M10 18h5" stroke="#C84B20" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  reglages: (
    <>
      <circle cx="16" cy="16" r="10" fill="#F2ECE2" {...trait} />
      <circle cx="16" cy="16" r="4.5" fill="#C84B20" {...trait} />
      <path d="M16 3v3M16 26v3M3 16h3M26 16h3M6.8 6.8l2.1 2.1M23.1 23.1l2.1 2.1M25.2 6.8l-2.1 2.1M8.9 23.1l-2.1 2.1" {...trait} />
    </>
  ),
  stats: (
    <>
      <rect x="4" y="18" width="6" height="9" rx="1.5" fill="#F59E0B" {...trait} />
      <rect x="13" y="11" width="6" height="16" rx="1.5" fill="#C84B20" {...trait} />
      <rect x="22" y="5" width="6" height="22" rx="1.5" fill="#1F7A4C" {...trait} />
    </>
  ),
  export: (
    <>
      <path d="M6 20v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5" fill="none" {...trait} />
      <path d="M16 5v15m0 0-5-5m5 5 5-5" stroke="#1F7A4C" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  audit: (
    <>
      <path d="M7 4h18v24l-3-2-3 2-3-2-3 2-3-2-3 2V4Z" fill="#FFF8EE" {...trait} />
      <path d="M11 10h10M11 15h10M11 20h6" stroke="#C84B20" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  plus: (
    <>
      <circle cx="16" cy="16" r="11" fill="#C84B20" {...trait} />
      <path d="M16 10.5v11M10.5 16h11" stroke="#FFF8EE" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  modifier: (
    <>
      <path d="M5 27h6l15-15-6-6L5 21v6Z" fill="#F59E0B" {...trait} />
      <path d="m17.5 8.5 6 6" {...trait} />
    </>
  ),
  telephone: (
    <>
      <path d="M7 5h5l2 6-3 2a13 13 0 0 0 8 8l2-3 6 2v5a2 2 0 0 1-2 2C13 27 5 19 5 7a2 2 0 0 1 2-2Z" fill="#1F7A4C" {...trait} />
    </>
  ),
  email: (
    <>
      <rect x="4" y="7" width="24" height="18" rx="3" fill="#FFF8EE" {...trait} />
      <path d="m5 8 11 9 11-9" fill="#F59E0B" {...trait} />
    </>
  ),
  eclair: (
    <>
      <path d="M18 3 6 18h8l-2 11 14-16h-8l0-10Z" fill="#F59E0B" {...trait} />
    </>
  ),
  flamme: (
    <>
      <path d="M16 3c2 5 8 7 8 14a8 8 0 0 1-16 0c0-4 2-7 4-9 0 3 2 4 2 4 0-4 2-6 2-9Z" fill="#D9534F" {...trait} />
      <path d="M16 25a3.5 3.5 0 0 1-3.5-3.5c0-2.5 3.5-5.5 3.5-5.5s3.5 3 3.5 5.5A3.5 3.5 0 0 1 16 25Z" fill="#FDE68A" />
    </>
  ),
  horsligne: (
    <>
      <path d="M5 13a16 16 0 0 1 22 0M9 17.5a10 10 0 0 1 14 0M13 22a4 4 0 0 1 6 0" fill="none" stroke="#9A8F86" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M6 26 26 6" stroke="#D9534F" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  fete: (
    <>
      <path d="m5 27 6-18 12 12-18 6Z" fill="#F59E0B" {...trait} />
      <circle cx="22" cy="7" r="2" fill="#C84B20" />
      <circle cx="27" cy="14" r="1.8" fill="#1F7A4C" />
      <circle cx="15" cy="5" r="1.6" fill="#3B6E8C" />
    </>
  ),
  aide: (
    <>
      <circle cx="16" cy="16" r="12" fill="#3B6E8C" {...trait} />
      <path d="M12.5 12.5a3.5 3.5 0 1 1 5.2 3c-1 .6-1.7 1.2-1.7 2.5" stroke="#FFF8EE" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle cx="16" cy="22.5" r="1.4" fill="#FFF8EE" />
    </>
  )
};

interface Proprietes {
  nom: NomIcone;
  taille?: number;
  className?: string;
}

export function IconeCantine({ nom, taille = 20, className = "" }: Proprietes) {
  return (
    <svg
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
      fill="none"
      height={taille}
      viewBox="0 0 32 32"
      width={taille}
    >
      {dessins[nom]}
    </svg>
  );
}
