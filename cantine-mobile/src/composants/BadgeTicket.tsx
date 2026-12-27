import { StyleSheet, Text, View } from "react-native";

import type { StatutCommande } from "@/types";
import { couleurs } from "@/utilitaires/theme";

const libelles: Record<StatutCommande, string> = {
  ATTENTE_PAIEMENT: "Paiement en attente",
  EN_ATTENTE: "En attente",
  SERVI: "Servi",
  ANNULE: "Annulé"
};

interface ProprietesBadgeTicket {
  statut: StatutCommande;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#E8F3EC",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  texte: {
    color: couleurs.succes,
    fontSize: 12,
    fontWeight: "700"
  },
  annule: {
    backgroundColor: "#F9E9E7"
  },
  texteAnnule: {
    color: couleurs.danger
  }
});

export function BadgeTicket({ statut }: ProprietesBadgeTicket) {
  const annule = statut === "ANNULE";
  return (
    <View style={[styles.badge, annule && styles.annule]}>
      <Text style={[styles.texte, annule && styles.texteAnnule]}>
        {libelles[statut] ?? statut}
      </Text>
    </View>
  );
}
