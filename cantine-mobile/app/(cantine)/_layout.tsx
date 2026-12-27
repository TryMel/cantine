import { Redirect, Tabs } from "expo-router";

import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { couleurs } from "@/utilitaires/theme";

export default function DispositionCantine() {
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  if (!utilisateur) return <Redirect href="/connexion" />;
  if (utilisateur.role !== "DAME_CANTINE") return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: couleurs.feuille,
        tabBarInactiveTintColor: couleurs.doux,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
        tabBarStyle: {
          backgroundColor: couleurs.surface,
          borderTopColor: couleurs.bord,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6
        }
      }}
    >
      <Tabs.Screen name="validation" options={{ title: "Valider Ticket" }} />
      <Tabs.Screen name="liste-attente" options={{ title: "Liste d'attente" }} />
      <Tabs.Screen name="plats" options={{ title: "Plats" }} />
      <Tabs.Screen name="solde" options={{ title: "Solde" }} />
    </Tabs>
  );
}
