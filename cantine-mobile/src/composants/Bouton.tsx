import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { couleurs } from "@/utilitaires/theme";

type VarianteBouton = "principal" | "secondaire" | "danger";

interface ProprietesBouton {
  titre: string;
  onPress: () => void;
  desactive?: boolean;
  chargement?: boolean;
  variante?: VarianteBouton;
}

const styles = StyleSheet.create({
  bouton: {
    alignItems: "center",
    borderRadius: 12,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  principal: {
    backgroundColor: couleurs.feuille
  },
  secondaire: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderWidth: 1
  },
  danger: {
    backgroundColor: couleurs.danger
  },
  texte: {
    color: couleurs.surface,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center"
  },
  texteSecondaire: {
    color: couleurs.encre
  },
  desactive: {
    opacity: 0.55
  }
});

export function Bouton({
  titre,
  onPress,
  desactive = false,
  chargement = false,
  variante = "principal"
}: ProprietesBouton) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desactive || chargement, busy: chargement }}
      disabled={desactive || chargement}
      onPress={onPress}
      style={({ pressed }) => [
        styles.bouton,
        styles[variante],
        (desactive || chargement) && styles.desactive,
        pressed && !desactive && !chargement ? styles.desactive : undefined
      ]}
    >
      {chargement ? (
        <ActivityIndicator color={variante === "secondaire" ? couleurs.feuille : couleurs.surface} />
      ) : (
        <Text style={[styles.texte, variante === "secondaire" && styles.texteSecondaire]}>
          {titre}
        </Text>
      )}
    </Pressable>
  );
}
