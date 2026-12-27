import { Stack } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { verifierEtAppliquerOta } from "@/utilitaires/miseAJourOta";
import { couleurs } from "@/utilitaires/theme";

export default function DispositionRacine() {
  const initialiser = utiliserMagasinAuth((etat) => etat.initialiser);
  const initialisationTerminee = utiliserMagasinAuth((etat) => etat.initialisationTerminee);
  const erreur = utiliserMagasinAuth((etat) => etat.erreurInitialisation);

  useEffect(() => {
    void initialiser();
    void verifierEtAppliquerOta();
  }, [initialiser]);

  if (!initialisationTerminee) {
    return (
      <View style={styles.ecran}>
        <ActivityIndicator color={couleurs.feuille} size="large" />
        <Text style={styles.texte}>Préparation de Cantine…</Text>
      </View>
    );
  }

  if (erreur) {
    return (
      <View style={styles.ecran}>
        <Text style={styles.titre}>Session indisponible</Text>
        <Text style={styles.texte}>{erreur}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void initialiser()}
          style={styles.bouton}
        >
          <Text style={styles.texteBouton}>Réessayer</Text>
        </Pressable>
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  ecran: {
    alignItems: "center",
    backgroundColor: couleurs.fond,
    flex: 1,
    gap: 14,
    justifyContent: "center",
    padding: 24
  },
  titre: {
    color: couleurs.encre,
    fontSize: 22,
    fontWeight: "800"
  },
  texte: {
    color: couleurs.doux,
    fontSize: 15,
    textAlign: "center"
  },
  bouton: {
    backgroundColor: couleurs.feuille,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12
  },
  texteBouton: {
    color: couleurs.surface,
    fontWeight: "700"
  }
});
