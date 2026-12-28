import { useRef } from "react";
import { Animated, Image, Pressable, StyleSheet, Text, View } from "react-native";

import { IconeCantine } from "@/composants/IconeCantine";
import { urlImageComplete } from "@/services/clientApi";
import type { Plat } from "@/types";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, utiliserStylesThematisees } from "@/utilitaires/theme";

interface ProprietesCartePlat {
  plat: Plat;
  selectionne: boolean;
  onPress: () => void;
}

export function CartePlat({ plat, selectionne, onPress }: ProprietesCartePlat) {
  const styles = utiliserStylesThematisees(stylesBase);
  const echelle = useRef(new Animated.Value(1)).current;
  const prix = plat.prix_final ?? plat.prix;
  const red = Number(plat.reduction_pourcent ?? 0);
  const stock = plat.quantite_disponible ?? plat.quantite_restante;
  const uri = urlImageComplete(plat.url_image);
  const uriLogoCantine = urlImageComplete(plat.logo_cantine_url);

  const animer = (v: number) => {
    Animated.spring(echelle, { toValue: v, friction: 6, tension: 200, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={[styles.carte, selectionne && styles.carteSelectionnee, { transform: [{ scale: echelle }] }]}>
      <View style={styles.media}>
        {uri ? (
          <Image accessibilityLabel={`Photo de ${plat.nom}`} source={{ uri }} style={styles.image} />
        ) : (
          <View style={styles.sansImage}>
            <IconeCantine nom="plat" taille={48} />
          </View>
        )}
        {red > 0 ? (
          <View style={styles.badgePromo}>
            <IconeCantine nom="promo" taille={13} />
            <Text style={styles.textePromo}>-{red}%</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.corps}>
        {plat.nom_cantine ? (
          <View style={styles.cantine}>
            {uriLogoCantine ? (
              <Image accessibilityLabel={`Logo de ${plat.nom_cantine}`} source={{ uri: uriLogoCantine }} style={styles.logoCantine} />
            ) : (
              <IconeCantine nom="cantine" taille={18} />
            )}
            <Text numberOfLines={1} style={styles.nomCantine}>{plat.nom_cantine}</Text>
          </View>
        ) : null}
        <View style={styles.ligne}>
          <Text style={styles.nom}>{plat.nom}</Text>
          <View style={styles.blocPrix}>
            <Text style={styles.prix}>{formaterMonnaie(prix)}</Text>
            {red > 0 ? <Text style={styles.prixBarre}>{formaterMonnaie(plat.prix)}</Text> : null}
          </View>
        </View>
        {plat.description ? <Text numberOfLines={1} style={styles.description}>{plat.description}</Text> : null}
        {plat.heure_debut_service && plat.heure_fin_service ? (
          <View style={styles.horaire}>
            <IconeCantine nom="horloge" taille={14} />
            <Text style={styles.horaireTexte}>Service {plat.heure_debut_service.slice(0, 5)}–{plat.heure_fin_service.slice(0, 5)}</Text>
          </View>
        ) : null}
        <View style={styles.bas}>
          <Text style={styles.stock}>{stock > 0 ? `${stock} part(s) dispo` : "Épuisé"}</Text>
          <Pressable
            accessibilityRole="button"
            disabled={stock < 1 && !selectionne}
            onPress={onPress}
            onPressIn={() => animer(0.98)}
            onPressOut={() => animer(1)}
            style={[styles.action, selectionne && styles.actionChoisie]}
          >
            <IconeCantine nom={selectionne ? "valider" : "panier"} taille={16} />
            <Text style={[styles.actionTexte, selectionne && styles.actionTexteChoisie]}>
              {selectionne ? "Dans le panier" : "Ajouter"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

const stylesBase = StyleSheet.create({
  carte: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden"
  },
  carteSelectionnee: {
    borderColor: couleurs.feuille,
    borderWidth: 1.5
  },
  media: {
    backgroundColor: couleurs.surfaceDouce,
    position: "relative"
  },
  image: {
    height: 118,
    width: "100%"
  },
  sansImage: {
    alignItems: "center",
    height: 82,
    justifyContent: "center"
  },
  badgePromo: {
    alignItems: "center",
    backgroundColor: couleurs.feuille,
    borderRadius: 8,
    flexDirection: "row",
    gap: 4,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    position: "absolute",
    top: 10
  },
  textePromo: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800"
  },
  corps: {
    gap: 6,
    padding: 12
  },
  cantine: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7
  },
  logoCantine: {
    borderRadius: 10,
    height: 22,
    width: 22
  },
  nomCantine: {
    color: couleurs.doux,
    flex: 1,
    fontSize: 12,
    fontWeight: "700"
  },
  ligne: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between"
  },
  nom: {
    color: couleurs.encre,
    flex: 1,
    fontSize: 15,
    fontWeight: "800"
  },
  blocPrix: {
    alignItems: "flex-end"
  },
  prix: {
    color: couleurs.safran,
    fontSize: 15,
    fontWeight: "800"
  },
  prixBarre: {
    color: couleurs.doux,
    fontSize: 11,
    textDecorationLine: "line-through"
  },
  description: {
    color: couleurs.doux,
    fontSize: 13,
    lineHeight: 18
  },
  horaire: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5
  },
  horaireTexte: { color: couleurs.doux, fontSize: 11, fontWeight: "700" },
  bas: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 2
  },
  stock: {
    color: couleurs.doux,
    fontSize: 11,
    fontWeight: "600"
  },
  action: {
    alignItems: "center",
    backgroundColor: couleurs.safran,
    borderRadius: 10,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7
  },
  actionChoisie: {
    backgroundColor: couleurs.succesFond,
    borderColor: "#A7F3D0",
    borderWidth: 1
  },
  actionTexte: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700"
  },
  actionTexteChoisie: {
    color: couleurs.feuille
  }
});
