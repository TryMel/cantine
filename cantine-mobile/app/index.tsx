import AsyncStorage from "@react-native-async-storage/async-storage";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Bouton } from "@/composants/Bouton";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { CLE_ONBOARDING } from "@/utilitaires/onboarding";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function AccueilMobile() {
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const styles = utiliserStylesThematisees(stylesBase);
  const [etatOnboarding, definirEtatOnboarding] = useState<"chargement" | "a_faire" | "termine" | "erreur">("chargement");
  const [erreur, definirErreur] = useState("");
  const [tentative, definirTentative] = useState(0);

  useEffect(() => {
    if (utilisateur) return;
    let actif = true;
    void AsyncStorage.getItem(CLE_ONBOARDING)
      .then((valeur) => {
        if (actif) definirEtatOnboarding(valeur === "termine" ? "termine" : "a_faire");
      })
      .catch((cause: unknown) => {
        if (!actif) return;
        definirErreur(cause instanceof Error ? cause.message : "Impossible de vérifier l’introduction.");
        definirEtatOnboarding("erreur");
      });
    return () => {
      actif = false;
    };
  }, [utilisateur, tentative]);

  if (!utilisateur) {
    if (etatOnboarding === "chargement") {
      return (
        <View style={stylesCommuns.ecran}>
          <ActivityIndicator color={couleurs.safran} size="large" />
          <Text style={styles.texte}>Préparation de Cantine…</Text>
        </View>
      );
    }
    if (etatOnboarding === "erreur") {
      return (
        <View style={stylesCommuns.ecran}>
          <IconeCantine nom="erreur" taille={40} />
          <Text style={styles.titre}>Introduction indisponible</Text>
          <Text style={styles.texte}>{erreur}</Text>
          <Bouton onPress={() => definirTentative((valeur) => valeur + 1)} titre="Réessayer" />
        </View>
      );
    }
    if (etatOnboarding === "a_faire") return <Redirect href="/onboarding" />;
    return <Redirect href="/connexion" />;
  }

  if (utilisateur.role === "ETUDIANT") {
    return <Redirect href="/(etudiant)" />;
  }
  if (utilisateur.role === "DAME_CANTINE") {
    return <Redirect href="/(cantine)" />;
  }
  return <Redirect href="/connexion" />;
}

const stylesBase = StyleSheet.create({
  titre: { color: couleurs.encre, fontSize: 21, fontWeight: "900", textAlign: "center" },
  texte: { color: couleurs.doux, fontSize: 14, lineHeight: 21, textAlign: "center" }
});
