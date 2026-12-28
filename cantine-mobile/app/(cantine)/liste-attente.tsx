import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { BadgeTicket } from "@/composants/BadgeTicket";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilCantine } from "@/composants/RetourAccueilCantine";
import { messageErreur } from "@/services/clientApi";
import { listerAttente } from "@/services/serviceCantine";
import type { Commande } from "@/types";
import { dateService, formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

type JourAttente = "AUJOURD_HUI" | "DEMAIN";

export default function ListeAttenteCantine() {
  const styles = utiliserStylesThematisees(stylesBase);
  const [jour, definirJour] = useState<JourAttente>("AUJOURD_HUI");
  const [commandes, definirCommandes] = useState<Commande[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");
  const dateCible = dateService(jour === "AUJOURD_HUI" ? 0 : 1);

  async function charger(rafraichir = false) {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try { definirCommandes(await listerAttente(dateCible)); }
    catch (cause) { definirErreur(messageErreur(cause)); }
    finally { definirChargement(false); definirActualisation(false); }
  }

  useEffect(() => { void charger(); }, [dateCible]);

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView
        contentContainerStyle={stylesCommuns.contenu}
        refreshControl={<RefreshControl onRefresh={() => void charger(true)} refreshing={actualisation} tintColor={couleurs.safran} />}
      >
        <Apparition>
          <View style={styles.entete}><RetourAccueilCantine /><IconeCantine nom="file" taille={28} /><Text style={stylesCommuns.titre}>File d&apos;attente</Text></View>
        </Apparition>

        <View style={styles.choix}>
          {(["AUJOURD_HUI", "DEMAIN"] as const).map((val) => {
            const actif = jour === val;
            return (
              <Pressable key={val} onPress={() => definirJour(val)} style={[styles.onglet, actif && styles.ongletActif]}>
                <Text style={[styles.texteOnglet, actif && styles.texteActif]}>{val === "AUJOURD_HUI" ? "Aujourd'hui" : "Demain"}</Text>
              </Pressable>
            );
          })}
        </View>

        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        {chargement ? (
          <ActivityIndicator color={couleurs.safran} size="large" style={{ marginTop: 20 }} />
        ) : commandes.length ? (
          commandes.map((c, idx) => (
            <Apparition delai={idx * 40} key={c.id}>
              <View style={stylesCommuns.carte}>
                <View style={styles.ligne}><Text style={styles.nom}>{c.nom_etudiant}</Text><BadgeTicket statut={c.statut} /></View>
                <Text style={stylesCommuns.texte}>{c.articles.map((a) => `${a.quantite}× ${a.nom_plat}`).join(", ")}</Text>
                <View style={styles.ligne}>
                  <Text selectable style={styles.code}>{c.code_ticket ?? "En cours"}</Text>
                  <Text style={styles.prix}>{formaterMonnaie(c.montant_total)}</Text>
                </View>
              </View>
            </Apparition>
          ))
        ) : !erreur ? (
          <EtatVide
            description="Les commandes réservées pour cette journée s’afficheront ici."
            icone="file"
            titre="Aucune commande"
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  choix: { backgroundColor: couleurs.surfaceDouce, borderRadius: 12, flexDirection: "row", gap: 5, padding: 4 },
  onglet: { alignItems: "center", borderRadius: 9, flex: 1, paddingVertical: 10 },
  ongletActif: { backgroundColor: couleurs.surface, elevation: 1, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  texteOnglet: { color: couleurs.doux, fontSize: 13, fontWeight: "700" },
  texteActif: { color: couleurs.encre },
  ligne: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "space-between" },
  nom: { color: couleurs.encre, flex: 1, fontSize: 16, fontWeight: "800" },
  code: { color: couleurs.safran, fontSize: 14, fontWeight: "800" },
  prix: { color: couleurs.encre, fontSize: 14, fontWeight: "800" }
});
