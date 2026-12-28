import { useMemo } from "react";
import {
  Appearance,
  StyleSheet,
  useColorScheme,
  type ImageStyle,
  type TextStyle,
  type ViewStyle
} from "react-native";

import { utiliserMagasinAuth } from "@/magasin/magasinAuth";

export type ThemePrefere = "CLAIR" | "SOMBRE" | "SYSTEME";

const paletteClaire = {
  fond: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceDouce: "#F4F4F5",
  encre: "#18181B",
  feuille: "#1F7A4C",
  safran: "#C84B20",
  bord: "#E4E4E7",
  doux: "#71717A",
  danger: "#BE2B3C",
  dangerFond: "#FFF1F2",
  succes: "#1F7A4C",
  succesFond: "#ECFDF5",
  alerteFond: "#FFFBEB",
  alerteTexte: "#92400E"
};

const paletteSombre = {
  ...paletteClaire,
  fond: "#1C1C1E",
  surface: "#2C2C2E",
  surfaceDouce: "#3A3A3C",
  encre: "#FAFAFA",
  bord: "#48484A",
  doux: "#AEAEB2",
  dangerFond: "#4C0519",
  succesFond: "#052E16",
  alerteFond: "#451A03",
  alerteTexte: "#FDE68A"
};

export const couleurs = paletteClaire;

const stylesCommunsClair = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: couleurs.fond
  },
  contenu: {
    backgroundColor: couleurs.fond,
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 36,
    gap: 14
  },
  titre: {
    color: couleurs.encre,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5
  },
  sousTitre: {
    color: couleurs.doux,
    fontSize: 14,
    lineHeight: 20
  },
  carte: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    padding: 16
  },
  champ: {
    backgroundColor: couleurs.surfaceDouce,
    borderColor: couleurs.bord,
    borderRadius: 12,
    borderWidth: 1,
    color: couleurs.encre,
    fontSize: 15,
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  label: {
    color: couleurs.encre,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 6
  },
  texte: {
    color: couleurs.encre,
    fontSize: 15
  },
  erreur: {
    backgroundColor: couleurs.dangerFond,
    borderColor: "#FECDD3",
    borderRadius: 12,
    borderWidth: 1,
    color: couleurs.danger,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 19,
    paddingHorizontal: 12,
    paddingVertical: 10
  }
});

type StylesApplication = typeof stylesCommunsClair;
export const stylesCommunsBase = stylesCommunsClair;
const stylesCommunsSombre = transformerStyles(stylesCommunsClair, "SOMBRE");

export const stylesCommuns = new Proxy(stylesCommunsClair, {
  get(cible, propriete) {
    if (typeof propriete !== "string" || !(propriete in cible)) {
      return Reflect.get(cible, propriete);
    }
    return obtenirModeTheme(
      utiliserMagasinAuth.getState().themeApplication,
      Appearance.getColorScheme()
    ) === "SOMBRE"
      ? stylesCommunsSombre[propriete as keyof StylesApplication]
      : cible[propriete as keyof StylesApplication];
  }
}) as StylesApplication;

export function obtenirModeTheme(
  themePrefere: ThemePrefere,
  themeSysteme: "light" | "dark" | null | undefined
): ThemePrefere {
  return themePrefere === "SYSTEME"
    ? themeSysteme === "dark" ? "SOMBRE" : "CLAIR"
    : themePrefere;
}

export function utiliserModeTheme(): ThemePrefere {
  const prefere = utiliserMagasinAuth((etat) => etat.themeApplication);
  return obtenirModeTheme(prefere, useColorScheme());
}

export function utiliserPalette() {
  return utiliserModeTheme() === "SOMBRE" ? paletteSombre : paletteClaire;
}

export function utiliserStylesThematisees<T extends StyleSheet.NamedStyles<T>>(
  stylesBase: T
): T {
  const mode = utiliserModeTheme();
  return useMemo(
    () => mode === "SOMBRE" ? transformerStyles(stylesBase, mode) : stylesBase,
    [mode, stylesBase]
  );
}

function transformerStyles<T extends StyleSheet.NamedStyles<T>>(
  stylesBase: T,
  mode: ThemePrefere
): T {
  if (mode !== "SOMBRE") return stylesBase;
  const correspondances: Record<string, string> = {
    [paletteClaire.fond]: paletteSombre.fond,
    [paletteClaire.surface]: paletteSombre.surface,
    [paletteClaire.surfaceDouce]: paletteSombre.surfaceDouce,
    [paletteClaire.encre]: paletteSombre.encre,
    [paletteClaire.bord]: paletteSombre.bord,
    [paletteClaire.doux]: paletteSombre.doux,
    [paletteClaire.dangerFond]: paletteSombre.dangerFond,
    [paletteClaire.succesFond]: paletteSombre.succesFond,
    [paletteClaire.alerteFond]: paletteSombre.alerteFond,
    [paletteClaire.alerteTexte]: paletteSombre.alerteTexte,
    "#FFFFFF": paletteSombre.surface,
    "#FFF9EC": "#27221A",
    "#FECDD3": "#881337",
    "#A7F3D0": "#14532D"
  };
  const fondsSombres: Record<string, string> = {
    ...correspondances,
    [paletteClaire.encre]: paletteSombre.surfaceDouce
  };
  const styles: Record<string, object> = {};
  for (const [nom, style] of Object.entries(stylesBase)) {
    const aplati = StyleSheet.flatten(style as ViewStyle | TextStyle | ImageStyle);
    const valeurs = Object.fromEntries(
      Object.entries(aplati).map(([cle, valeur]) => [
        cle,
        typeof valeur !== "string"
          ? valeur
          : cle === "color" && valeur.toUpperCase() === "#FFFFFF"
            ? valeur
            : (cle === "backgroundColor" ? fondsSombres : correspondances)[
              valeur.toUpperCase()
            ] ?? (cle === "backgroundColor" ? fondsSombres : correspondances)[valeur] ?? valeur
      ])
    );
    styles[nom] = valeurs;
  }
  return StyleSheet.create(styles) as T;
}
