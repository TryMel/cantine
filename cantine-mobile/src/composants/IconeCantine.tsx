import type { ReactNode } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

export type NomIcone =
  | "cantine"
  | "plat"
  | "assiette"
  | "panier"
  | "ticket"
  | "profil"
  | "etudiant"
  | "marchand"
  | "cuisiniere"
  | "file"
  | "cloche"
  | "valider"
  | "annuler"
  | "erreur"
  | "attente"
  | "horloge"
  | "solde"
  | "carte"
  | "promo"
  | "cadeau"
  | "parrainage"
  | "recherche"
  | "appareilPhoto"
  | "photo"
  | "copier"
  | "maj"
  | "sortir"
  | "plus"
  | "telephone";

const dessins: Record<NomIcone, ReactNode> = {
  cantine: (
    <>
      <Path d="M7 19a9 9 0 0 1 18 0Z" fill="#F59E0B" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M10.5 16.5a6.5 6.5 0 0 1 4-4.5" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <Circle cx="16" cy="8.5" r="2" fill="#C84B20" stroke="#18181B" strokeWidth={2} />
      <Rect x="4" y="19" width="24" height="4" rx="2" fill="#C84B20" stroke="#18181B" strokeWidth={2} />
      <Path d="M11 4.5c0-1.3 1.2-1.5 1.2-2.5M21 4.5c0-1.3 1.2-1.5 1.2-2.5" stroke="#C84B20" strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </>
  ),
  plat: (
    <>
      <Path d="M5 15h22c0 6-4.5 10-11 10S5 21 5 15Z" fill="#C84B20" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M7 15a9 9 0 0 1 18 0" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} />
      <Circle cx="13" cy="12" r="2" fill="#F59E0B" />
      <Circle cx="18.5" cy="11.5" r="2.2" fill="#F59E0B" />
      <Path d="M3.5 15h25" stroke="#18181B" strokeWidth={2} strokeLinecap="round" />
      <Path d="M12 6.5c0-1.2 1-1.5 1-2.5M16 5.5c0-1.2 1-1.5 1-2.5M20 6.5c0-1.2 1-1.5 1-2.5" stroke="#C84B20" strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </>
  ),
  assiette: (
    <>
      <Circle cx="16" cy="16" r="10.5" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} />
      <Circle cx="16" cy="16" r="6.5" fill="#F4F4F5" stroke="#18181B" strokeWidth={1.8} />
      <Path d="M5 9v14" stroke="#18181B" strokeWidth={2} strokeLinecap="round" />
      <Path d="M27 7v16" stroke="#18181B" strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  panier: (
    <>
      <Path d="M5 12h22l-2.2 11H7.2L5 12Z" fill="#F59E0B" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M10.5 12 13 6M21.5 12 19 6" stroke="#18181B" strokeWidth={2} strokeLinecap="round" />
      <Rect x="3.5" y="10" width="25" height="3.5" rx="1.7" fill="#C84B20" stroke="#18181B" strokeWidth={2} />
      <Path d="M12 16v4M16 16v4M20 16v4" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" />
    </>
  ),
  ticket: (
    <>
      <Path d="M4 9a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v4a3 3 0 0 0 0 6v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4a3 3 0 0 0 0-6V9Z" fill="#F59E0B" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M11 7v18" stroke="#18181B" strokeWidth={1.8} strokeDasharray="2.5,2.5" />
      <Rect x="14.5" y="12.5" width="9" height="2.2" rx="1" fill="#FFFFFF" />
      <Rect x="14.5" y="17" width="6.5" height="2.2" rx="1" fill="#FFFFFF" />
    </>
  ),
  profil: (
    <>
      <Circle cx="16" cy="11" r="5" fill="#F59E0B" stroke="#18181B" strokeWidth={2} />
      <Path d="M6.5 26a9.5 9.5 0 0 1 19 0Z" fill="#C84B20" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
    </>
  ),
  etudiant: (
    <>
      <Path d="M3 13 16 6l13 7-13 7-13-7Z" fill="#F59E0B" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M8.5 16v6.5c0 1.8 3.4 3.5 7.5 3.5s7.5-1.7 7.5-3.5V16" fill="#F59E0B" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M27 14v8" stroke="#C84B20" strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx="27" cy="23" r="1.8" fill="#C84B20" />
    </>
  ),
  marchand: (
    <>
      <Path d="m5 12 2.5-7h17L27 12v2a4 4 0 0 1-7 2.6A4 4 0 0 1 13 16a4 4 0 0 1-8-2v-2Z" fill="#F59E0B" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M7 16v11h18V16M12 27v-7h6v7" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M5 12h22" stroke="#18181B" strokeWidth={2} />
    </>
  ),
  cuisiniere: (
    <>
      <Path d="M9 17V14a5 5 0 0 1-2-9.5A5.5 5.5 0 0 1 16 3a5.5 5.5 0 0 1 9 1.5 5 5 0 0 1-2 9.5v3H9Z" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Rect x="9" y="17" width="14" height="5" rx="2" fill="#C84B20" stroke="#18181B" strokeWidth={2} />
      <Path d="M12 22v5M20 22v5M9 27h14" stroke="#18181B" strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  file: (
    <>
      <Rect x="7" y="6" width="18" height="21" rx="3" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} />
      <Rect x="11.5" y="3.5" width="9" height="5" rx="1.5" fill="#F59E0B" stroke="#18181B" strokeWidth={2} />
      <Path d="M11 13h10M11 17.5h10M11 22h6" stroke="#1F7A4C" strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  cloche: (
    <>
      <Path d="M25 22H7c2.3-2.2 3-4.2 3-8a6 6 0 0 1 12 0c0 3.8.7 5.8 3 8Z" fill="#F59E0B" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M13 25a3 3 0 0 0 6 0M14 5a2 2 0 0 1 4 0" stroke="#C84B20" strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  valider: (
    <>
      <Circle cx="16" cy="16" r="12" fill="#1F7A4C" stroke="#18181B" strokeWidth={2} />
      <Path d="m10.5 16.5 3.8 3.8L22 12" stroke="#FFFFFF" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  annuler: (
    <>
      <Circle cx="16" cy="16" r="12" fill="#BE2B3C" stroke="#18181B" strokeWidth={2} />
      <Path d="m11.5 11.5 9 9m0-9-9 9" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" />
    </>
  ),
  erreur: (
    <>
      <Path d="M16 4 29 26H3L16 4Z" fill="#F59E0B" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M16 12v6" stroke="#18181B" strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx="16" cy="22" r="1.4" fill="#18181B" />
    </>
  ),
  attente: (
    <>
      <Path d="M8 5h16M8 27h16" stroke="#18181B" strokeWidth={2} strokeLinecap="round" />
      <Path d="M10 5v4l6 7-6 7v4h12v-4l-6-7 6-7V5H10Z" fill="#F59E0B" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
    </>
  ),
  horloge: (
    <>
      <Circle cx="16" cy="16" r="11" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} />
      <Circle cx="16" cy="16" r="8" fill="#FEF3C7" />
      <Path d="M16 11v5.5l4 2.5" stroke="#18181B" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  solde: (
    <>
      <Rect x="4" y="8" width="24" height="18" rx="3.5" fill="#1F7A4C" stroke="#18181B" strokeWidth={2} />
      <Rect x="19" y="14.5" width="9.5" height="6" rx="2" fill="#F59E0B" stroke="#18181B" strokeWidth={2} />
      <Circle cx="22.5" cy="17.5" r="1.1" fill="#18181B" />
    </>
  ),
  carte: (
    <>
      <Rect x="3.5" y="7" width="25" height="18" rx="3.5" fill="#3B6E8C" stroke="#18181B" strokeWidth={2} />
      <Rect x="3.5" y="11.5" width="25" height="4" fill="#18181B" />
      <Rect x="7" y="19" width="7" height="2.8" rx="1" fill="#F59E0B" />
      <Circle cx="23.5" cy="20.4" r="2" fill="#C84B20" />
    </>
  ),
  promo: (
    <>
      <Path d="M16 4h11v11L14.5 27.5 3.5 16.5 16 4Z" fill="#1F7A4C" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Circle cx="22" cy="9.5" r="1.9" fill="#FFFFFF" stroke="#18181B" strokeWidth={1.6} />
      <Path d="m11 19.5 6-6" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" />
    </>
  ),
  cadeau: (
    <>
      <Rect x="5" y="13" width="22" height="14" rx="2.5" fill="#C84B20" stroke="#18181B" strokeWidth={2} />
      <Rect x="3.5" y="9" width="25" height="4.5" rx="1.5" fill="#F59E0B" stroke="#18181B" strokeWidth={2} />
      <Path d="M16 9v18" stroke="#FFFFFF" strokeWidth={3} />
    </>
  ),
  parrainage: (
    <>
      <Circle cx="11" cy="11" r="4" fill="#F59E0B" stroke="#18181B" strokeWidth={2} />
      <Circle cx="21.5" cy="12" r="3.5" fill="#1F7A4C" stroke="#18181B" strokeWidth={2} />
      <Path d="M3.5 25.5a7.5 7.5 0 0 1 15 0Z" fill="#C84B20" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M17.5 25.5a6.2 6.2 0 0 1 11 0Z" fill="#3B6E8C" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
    </>
  ),
  recherche: (
    <>
      <Circle cx="14" cy="14" r="8" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} />
      <Path d="m20.5 20.5 6.5 6.5" stroke="#C84B20" strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  photo: (
    <>
      <Path d="M4 11a2 2 0 0 1 2-2h4l2-3h8l2 3h4a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V11Z" fill="#3B6E8C" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Circle cx="16" cy="17.5" r="5" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} />
      <Circle cx="16" cy="17.5" r="2.5" fill="#F59E0B" />
    </>
  ),
  appareilPhoto: (
    <>
      <Path d="M4 10a2 2 0 0 1 2-2h4l2-3h8l2 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10Z" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
      <Circle cx="16" cy="17" r="6" fill="#C84B20" stroke="#18181B" strokeWidth={2} />
      <Circle cx="16" cy="17" r="2.5" fill="#FFFFFF" />
      <Circle cx="24" cy="11" r="1.3" fill="#F59E0B" />
    </>
  ),
  copier: (
    <>
      <Rect x="10" y="9" width="16" height="19" rx="2.5" fill="#FEF3C7" stroke="#18181B" strokeWidth={2} />
      <Rect x="6" y="4" width="16" height="19" rx="2.5" fill="#FFFFFF" stroke="#18181B" strokeWidth={2} />
      <Path d="M10 10h8M10 14h8M10 18h5" stroke="#C84B20" strokeWidth={1.8} strokeLinecap="round" />
    </>
  ),
  maj: (
    <>
      <Path d="M26 16a10 10 0 1 1-3-7.1" stroke="#1F7A4C" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      <Path d="M26 5v6h-6" stroke="#1F7A4C" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  sortir: (
    <>
      <Path d="M12 5H6a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h6" stroke="#18181B" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M13 16h14m0 0-5-5m5 5-5 5" stroke="#BE2B3C" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  plus: (
    <>
      <Circle cx="16" cy="16" r="11" fill="#C84B20" stroke="#18181B" strokeWidth={2} />
      <Path d="M16 10.5v11M10.5 16h11" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" />
    </>
  ),
  telephone: (
    <Path d="M7 5h5l2 6-3 2a13 13 0 0 0 8 8l2-3 6 2v5a2 2 0 0 1-2 2C13 27 5 19 5 7a2 2 0 0 1 2-2Z" fill="#1F7A4C" stroke="#18181B" strokeWidth={2} strokeLinejoin="round" />
  )
};

interface Proprietes {
  nom: NomIcone;
  taille?: number;
  opacite?: number;
}

export function IconeCantine({ nom, taille = 22, opacite = 1 }: Proprietes) {
  return (
    <Svg fill="none" height={taille} opacity={opacite} viewBox="0 0 32 32" width={taille}>
      {dessins[nom]}
    </Svg>
  );
}
