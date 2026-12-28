import { StyleSheet, Text, View } from "react-native";

import { IconeCantine } from "@/composants/IconeCantine";
import type { StatutCommande } from "@/types";
import { couleurs, utiliserStylesThematisees } from "@/utilitaires/theme";

const libelles: Record<StatutCommande, string> = {
  ATTENTE_PAIEMENT: "En cours",
  EN_ATTENTE: "Prêt à retirer",
  SERVI: "Servi",
  ANNULE: "Annulé"
};

export function BadgeTicket({ statut }: { statut: StatutCommande }) {
  const styles = utiliserStylesThematisees(stylesBase);
  const annule = statut === "ANNULE";
  const servi = statut === "SERVI";
  return (
    <View style={[styles.badge, annule && styles.annule, servi && styles.servi]}>
      <IconeCantine nom={annule ? "annuler" : servi ? "valider" : "ticket"} taille={13} />
      <Text style={[styles.texte, annule && styles.texteAnnule]}>{libelles[statut] ?? statut}</Text>
    </View>
  );
}

const stylesBase = StyleSheet.create({
  badge: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: couleurs.surfaceDouce,
    borderRadius: 99,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  servi: { backgroundColor: couleurs.succesFond },
  annule: { backgroundColor: couleurs.dangerFond },
  texte: { color: couleurs.encre, fontSize: 12, fontWeight: "700" },
  texteAnnule: { color: couleurs.danger }
});
