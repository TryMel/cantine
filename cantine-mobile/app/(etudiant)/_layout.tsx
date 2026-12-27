import { Redirect, Tabs } from "expo-router";

import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { couleurs } from "@/utilitaires/theme";

export default function DispositionEtudiant() {
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  if (!utilisateur) return <Redirect href="/connexion" />;
  if (utilisateur.role !== "ETUDIANT") return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: couleurs.feuille,
        tabBarInactiveTintColor: couleurs.doux,
        tabBarLabelStyle: { fontSize: 12, fontWeight: "700" },
        tabBarStyle: {
          backgroundColor: couleurs.surface,
          borderTopColor: couleurs.bord,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6
        }
      }}
    >
      <Tabs.Screen name="menu" options={{ title: "Menu" }} />
      <Tabs.Screen name="tickets" options={{ title: "Mes Tickets" }} />
      <Tabs.Screen name="profil" options={{ title: "Profil" }} />
    </Tabs>
  );
}
