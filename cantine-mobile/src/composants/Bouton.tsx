import { useRef } from "react";
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text } from "react-native";

import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";
import { couleurs, utiliserPalette, utiliserStylesThematisees } from "@/utilitaires/theme";

type VarianteBouton = "principal" | "sombre" | "secondaire" | "danger";

interface ProprietesBouton {
  titre: string;
  onPress: () => void;
  desactive?: boolean;
  chargement?: boolean;
  variante?: VarianteBouton;
  icone?: NomIcone;
}

const stylesBase = StyleSheet.create({
  bouton: {
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 18,
    paddingVertical: 12
  },
  principal: { backgroundColor: couleurs.safran },
  sombre: { backgroundColor: couleurs.encre },
  secondaire: { backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderWidth: 1 },
  danger: { backgroundColor: couleurs.danger },
  texte: { color: couleurs.surface, fontSize: 15, fontWeight: "700" },
  texteSecondaire: { color: couleurs.encre },
  desactive: { opacity: 0.5 }
});

export function Bouton({
  titre,
  onPress,
  desactive = false,
  chargement = false,
  variante = "principal",
  icone
}: ProprietesBouton) {
  const styles = utiliserStylesThematisees(stylesBase);
  const palette = utiliserPalette();
  const echelle = useRef(new Animated.Value(1)).current;
  const bloque = desactive || chargement;

  const animer = (valeur: number) => {
    Animated.spring(echelle, {
      toValue: valeur,
      friction: 6,
      tension: 200,
      useNativeDriver: true
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: echelle }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: bloque, busy: chargement }}
        disabled={bloque}
        onPress={onPress}
        onPressIn={() => animer(0.97)}
        onPressOut={() => animer(1)}
        style={[styles.bouton, styles[variante], bloque && styles.desactive]}
      >
        {chargement ? (
          <ActivityIndicator color={variante === "secondaire" ? palette.encre : "#FFFFFF"} />
        ) : (
          <>
            {icone ? <IconeCantine nom={icone} taille={18} /> : null}
            <Text style={[styles.texte, variante === "secondaire" && styles.texteSecondaire]}>
              {titre}
            </Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}
