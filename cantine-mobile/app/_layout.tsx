import { Stack } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, AppState, Appearance, StatusBar, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Bouton } from "@/composants/Bouton";
import { IconeCantine } from "@/composants/IconeCantine";
import { LogoCantine } from "@/composants/LogoCantine";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { obtenirProfil } from "@/services/serviceAuth";
import { verifierEtAppliquerOta } from "@/utilitaires/miseAJourOta";
import {
  couleurs,
  utiliserModeTheme,
  utiliserPalette,
  utiliserStylesThematisees
} from "@/utilitaires/theme";

export default function DispositionRacine() {
  const initialiser = utiliserMagasinAuth((etat) => etat.initialiser);
  const initialisationTerminee = utiliserMagasinAuth((etat) => etat.initialisationTerminee);
  const erreur = utiliserMagasinAuth((etat) => etat.erreurInitialisation);
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const mettreAJourUtilisateur = utiliserMagasinAuth((etat) => etat.mettreAJourUtilisateur);
  const themeApplication = utiliserMagasinAuth((etat) => etat.themeApplication);
  const modeTheme = utiliserModeTheme();
  const palette = utiliserPalette();
  const styles = utiliserStylesThematisees(stylesBase);
  const etatApp = useRef(AppState.currentState);

  useEffect(() => {
    void initialiser();
    void verifierEtAppliquerOta(true);
    const sub = AppState.addEventListener("change", (suivant) => {
      if (etatApp.current.match(/inactive|background/) && suivant === "active") {
        void verifierEtAppliquerOta(true);
      }
      etatApp.current = suivant;
    });
    return () => sub.remove();
  }, [initialiser]);

  useEffect(() => {
    Appearance.setColorScheme(
      themeApplication === "SYSTEME"
        ? null
        : themeApplication === "SOMBRE" ? "dark" : "light"
    );
  }, [themeApplication]);

  useEffect(() => {
    if (!initialisationTerminee || utilisateur?.role !== "ETUDIANT") return;
    let actif = true;
    void obtenirProfil()
      .then(async (profil) => {
        if (actif) {
          await mettreAJourUtilisateur({
            ...profil,
            photo_url: profil.profil_etudiant?.photo_profil_url ?? profil.photo_url ?? null
          });
        }
      })
      .catch((cause: unknown) => {
        console.warn("Impossible de synchroniser le profil étudiant.", cause);
      });
    return () => {
      actif = false;
    };
  }, [initialisationTerminee, utilisateur?.id, utilisateur?.role, mettreAJourUtilisateur]);

  return (
    <SafeAreaProvider>
      <StatusBar backgroundColor={palette.fond} barStyle={modeTheme === "SOMBRE" ? "light-content" : "dark-content"} />
      {!initialisationTerminee ? (
        <View style={styles.ecran}>
          <LogoCantine taille={52} />
          <ActivityIndicator color={palette.safran} size="small" />
          <Text style={styles.texte}>Chargement…</Text>
        </View>
      ) : erreur ? (
        <View style={styles.ecran}>
          <IconeCantine nom="erreur" taille={40} />
          <Text style={styles.titre}>Session indisponible</Text>
          <Text style={styles.texte}>{erreur}</Text>
          <Bouton onPress={() => void initialiser()} titre="Réessayer" />
        </View>
      ) : (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.fond }, animation: "fade" }} />
      )}
    </SafeAreaProvider>
  );
}

const stylesBase = StyleSheet.create({
  ecran: {
    alignItems: "center",
    backgroundColor: couleurs.fond,
    flex: 1,
    gap: 14,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 24
  },
  titre: { color: couleurs.encre, fontSize: 22, fontWeight: "800", textAlign: "center" },
  texte: { color: couleurs.doux, fontSize: 15, lineHeight: 22, textAlign: "center" }
});
