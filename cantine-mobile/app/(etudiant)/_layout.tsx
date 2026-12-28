import { Redirect, Stack } from "expo-router";

import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { utiliserPalette } from "@/utilitaires/theme";

export default function DispositionEtudiant() {
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const palette = utiliserPalette();
  if (!utilisateur) return <Redirect href="/connexion" />;
  if (utilisateur.role !== "ETUDIANT") return <Redirect href="/" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.fond }
      }}
    />
  );
}
