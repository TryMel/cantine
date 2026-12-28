import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import { couleurs, utiliserStylesThematisees } from "@/utilitaires/theme";

export function RetourAccueilCantine() {
  const routeur = useRouter();
  const styles = utiliserStylesThematisees(stylesBase);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Retour à l'accueil cantine"
      onPress={() => routeur.replace("/(cantine)")}
      style={styles.bouton}
    >
      <Text style={styles.texte}>‹ Accueil</Text>
    </Pressable>
  );
}

const stylesBase = StyleSheet.create({
  bouton: { alignSelf: "flex-start", backgroundColor: couleurs.surfaceDouce, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  texte: { color: couleurs.encre, fontSize: 13, fontWeight: "800" }
});
