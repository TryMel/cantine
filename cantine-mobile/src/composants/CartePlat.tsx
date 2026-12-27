import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import type { Plat } from "@/types";
import { couleurs } from "@/utilitaires/theme";
import { formaterMonnaie } from "@/utilitaires/format";

interface ProprietesCartePlat {
  plat: Plat;
  selectionne: boolean;
  onPress: () => void;
}

const styles = StyleSheet.create({
  carte: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    overflow: "hidden"
  },
  image: {
    backgroundColor: couleurs.fond,
    height: 170,
    width: "100%"
  },
  sansImage: {
    alignItems: "center",
    backgroundColor: couleurs.fond,
    height: 100,
    justifyContent: "center"
  },
  emoji: {
    fontSize: 40
  },
  corps: {
    gap: 8,
    padding: 14
  },
  ligne: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8
  },
  nom: {
    color: couleurs.encre,
    flex: 1,
    fontSize: 18,
    fontWeight: "800"
  },
  prix: {
    color: couleurs.feuille,
    fontSize: 17,
    fontWeight: "800"
  },
  description: {
    color: couleurs.doux,
    fontSize: 14,
    lineHeight: 20
  },
  stock: {
    color: couleurs.doux,
    fontSize: 13
  },
  action: {
    alignItems: "center",
    backgroundColor: couleurs.feuille,
    borderRadius: 10,
    minHeight: 42,
    justifyContent: "center",
    marginTop: 4,
    paddingHorizontal: 12
  },
  actionChoisie: {
    backgroundColor: couleurs.fond,
    borderColor: couleurs.bord,
    borderWidth: 1
  },
  actionTexte: {
    color: couleurs.surface,
    fontSize: 14,
    fontWeight: "700"
  },
  actionTexteChoisie: {
    color: couleurs.encre
  }
});

export function CartePlat({ plat, selectionne, onPress }: ProprietesCartePlat) {
  const prix = plat.prix_final ?? plat.prix;
  const stock = plat.quantite_disponible ?? plat.quantite_restante;
  return (
    <View style={styles.carte}>
      {plat.url_image ? (
        <Image
          accessibilityLabel={`Photo du plat ${plat.nom}`}
          source={{ uri: plat.url_image }}
          style={styles.image}
        />
      ) : (
        <View style={styles.sansImage}>
          <Text accessibilityLabel="Aucune photo" style={styles.emoji}>🍲</Text>
        </View>
      )}
      <View style={styles.corps}>
        <View style={styles.ligne}>
          <Text style={styles.nom}>{plat.nom}</Text>
          <Text style={styles.prix}>{formaterMonnaie(prix)}</Text>
        </View>
        {plat.description ? <Text style={styles.description}>{plat.description}</Text> : null}
        <Text style={styles.stock}>{stock} part(s) disponible(s)</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectionne }}
          onPress={onPress}
          style={[styles.action, selectionne && styles.actionChoisie]}
        >
          <Text style={[styles.actionTexte, selectionne && styles.actionTexteChoisie]}>
            {selectionne ? "Retirer du panier" : "Ajouter au panier"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
