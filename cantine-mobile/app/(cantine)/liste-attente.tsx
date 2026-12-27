import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { BadgeTicket } from "@/composants/BadgeTicket";
import { messageErreur } from "@/services/clientApi";
import { listerAttente } from "@/services/serviceCantine";
import type { Commande } from "@/types";
import { dateService, formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns } from "@/utilitaires/theme";

type JourAttente = "AUJOURD_HUI" | "DEMAIN";

export default function ListeAttenteCantine() {
  const [jour, definirJour] = useState<JourAttente>("AUJOURD_HUI");
  const [commandes, definirCommandes] = useState<Commande[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");
  const dateCible = dateService(jour === "AUJOURD_HUI" ? 0 : 1);

  async function charger(rafraichir = false): Promise<void> {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try {
      definirCommandes(await listerAttente(dateCible));
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
      definirActualisation(false);
    }
  }

  useEffect(() => {
    void charger();
  }, [dateCible]);

  return (
    <ScrollView
      contentContainerStyle={stylesCommuns.contenu}
      refreshControl={
        <RefreshControl
          onRefresh={() => void charger(true)}
          refreshing={actualisation}
          tintColor={couleurs.feuille}
        />
      }
    >
      <Text style={stylesCommuns.titre}>Liste d'attente</Text>
      <Text style={stylesCommuns.sousTitre}>Commandes confirmées à préparer ou à remettre.</Text>
      <View style={styles.choix}>
        {(["AUJOURD_HUI", "DEMAIN"] as const).map((valeur) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: jour === valeur }}
            key={valeur}
            onPress={() => definirJour(valeur)}
            style={[styles.onglet, jour === valeur && styles.ongletActif]}
          >
            <Text style={[styles.texteOnglet, jour === valeur && styles.texteActif]}>
              {valeur === "AUJOURD_HUI" ? "Aujourd'hui" : "Demain"}
            </Text>
          </Pressable>
        ))}
      </View>
      {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
      {chargement ? (
        <ActivityIndicator color={couleurs.feuille} size="large" />
      ) : commandes.length ? (
        commandes.map((commande) => (
          <View key={commande.id} style={stylesCommuns.carte}>
            <View style={styles.entete}>
              <Text style={styles.nom}>{commande.nom_etudiant}</Text>
              <BadgeTicket statut={commande.statut} />
            </View>
            <Text style={stylesCommuns.texte}>
              {commande.articles.map((article) => `${article.nom_plat} × ${article.quantite}`).join(", ")}
            </Text>
            <View style={styles.entete}>
              <Text selectable style={styles.code}>{commande.code_ticket ?? "Paiement en attente"}</Text>
              <Text style={stylesCommuns.texte}>{formaterMonnaie(commande.montant_total)}</Text>
            </View>
          </View>
        ))
      ) : (
        <View style={stylesCommuns.carte}>
          <Text style={stylesCommuns.texte}>Aucune commande pour cette date.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  choix: {
    backgroundColor: "#EEE9E0",
    borderRadius: 14,
    flexDirection: "row",
    gap: 5,
    padding: 5
  },
  onglet: {
    alignItems: "center",
    borderRadius: 10,
    flex: 1,
    paddingVertical: 11
  },
  ongletActif: {
    backgroundColor: couleurs.surface
  },
  texteOnglet: {
    color: couleurs.doux,
    fontSize: 14,
    fontWeight: "700"
  },
  texteActif: {
    color: couleurs.encre
  },
  entete: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8
  },
  nom: {
    color: couleurs.encre,
    flex: 1,
    fontSize: 16,
    fontWeight: "800"
  },
  code: {
    color: couleurs.feuille,
    fontSize: 15,
    fontWeight: "800"
  }
});
