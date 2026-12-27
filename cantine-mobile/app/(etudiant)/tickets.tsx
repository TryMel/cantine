import { useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { BadgeTicket } from "@/composants/BadgeTicket";
import { Bouton } from "@/composants/Bouton";
import { messageErreur } from "@/services/clientApi";
import { listerMesTickets } from "@/services/serviceTicket";
import type { Commande } from "@/types";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns } from "@/utilitaires/theme";

export default function TicketsEtudiant() {
  const [tickets, definirTickets] = useState<Commande[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");

  async function chargerTickets(rafraichir = false): Promise<void> {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try {
      definirTickets(await listerMesTickets());
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
      definirActualisation(false);
    }
  }

  useEffect(() => {
    void chargerTickets();
  }, []);

  return (
    <ScrollView
      contentContainerStyle={stylesCommuns.contenu}
      refreshControl={
        <RefreshControl
          onRefresh={() => void chargerTickets(true)}
          refreshing={actualisation}
          tintColor={couleurs.feuille}
        />
      }
    >
      <Text style={stylesCommuns.titre}>Mes Tickets</Text>
      <Text style={stylesCommuns.sousTitre}>Présentez le code au comptoir pour retirer votre repas.</Text>
      {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
      {chargement ? (
        <ActivityIndicator color={couleurs.feuille} size="large" />
      ) : tickets.length ? (
        tickets.map((ticket) => (
          <View key={ticket.id} style={stylesCommuns.carte}>
            <View style={styles.entete}>
              <Text style={styles.plat}>{ticket.articles.map((article) => article.nom_plat).join(", ")}</Text>
              <BadgeTicket statut={ticket.statut} />
            </View>
            {ticket.code_ticket ? (
              <Text selectable style={styles.code}>{ticket.code_ticket}</Text>
            ) : (
              <Text style={stylesCommuns.sousTitre}>Code disponible après confirmation du paiement.</Text>
            )}
            <Text style={stylesCommuns.texte}>
              {ticket.date_service} · {formaterMonnaie(ticket.montant_total)}
            </Text>
          </View>
        ))
      ) : (
        <View style={stylesCommuns.carte}>
          <Text style={stylesCommuns.texte}>Aucun ticket pour le moment.</Text>
          <Bouton
            onPress={() => void chargerTickets(true)}
            titre="Actualiser"
            variante="secondaire"
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  entete: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10
  },
  plat: {
    color: couleurs.encre,
    fontSize: 17,
    fontWeight: "800"
  },
  code: {
    color: couleurs.feuille,
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 1
  }
});
