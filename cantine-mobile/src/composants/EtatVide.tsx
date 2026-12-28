import { StyleSheet, Text, View } from "react-native";

import { Bouton } from "@/composants/Bouton";
import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";
import { couleurs, utiliserStylesThematisees } from "@/utilitaires/theme";

interface ProprietesEtatVide {
  icone: NomIcone;
  titre: string;
  description: string;
  actionTitre?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EtatVide({
  icone,
  titre,
  description,
  actionTitre,
  onAction,
  compact = false
}: ProprietesEtatVide) {
  const styles = utiliserStylesThematisees(stylesBase);

  return (
    <View style={[styles.conteneur, compact && styles.compact]}>
      <View style={styles.icone}>
        <IconeCantine nom={icone} taille={30} />
      </View>
      <Text style={styles.titre}>{titre}</Text>
      <Text style={styles.description}>{description}</Text>
      {actionTitre && onAction ? (
        <Bouton onPress={onAction} titre={actionTitre} variante="secondaire" />
      ) : null}
    </View>
  );
}

const stylesBase = StyleSheet.create({
  conteneur: {
    alignItems: "center",
    alignSelf: "stretch",
    flexGrow: 1,
    gap: 10,
    justifyContent: "center",
    minHeight: 210,
    paddingHorizontal: 20,
    paddingVertical: 24
  },
  compact: {
    flexGrow: 0,
    minHeight: 140,
    paddingVertical: 16
  },
  icone: {
    alignItems: "center",
    backgroundColor: couleurs.surfaceDouce,
    borderRadius: 28,
    height: 56,
    justifyContent: "center",
    width: 56
  },
  titre: {
    color: couleurs.encre,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center"
  },
  description: {
    color: couleurs.doux,
    fontSize: 13,
    lineHeight: 19,
    maxWidth: 320,
    textAlign: "center"
  }
});
