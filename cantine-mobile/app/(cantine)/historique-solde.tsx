import { useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";
import { RetourAccueilCantine } from "@/composants/RetourAccueilCantine";
import { messageErreur } from "@/services/clientApi";
import { listerTransactionsCantine } from "@/services/serviceCantine";
import type { TransactionPortefeuille } from "@/types";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserPalette, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function HistoriqueSoldeCantine() {
  const palette = utiliserPalette();
  const styles = utiliserStylesThematisees(stylesBase);
  const [transactions, definirTransactions] = useState<TransactionPortefeuille[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");

  async function charger(rafraichir = false): Promise<void> {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try {
      definirTransactions(await listerTransactionsCantine());
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
      definirActualisation(false);
    }
  }

  useEffect(() => {
    void charger();
  }, []);

  const transactionsTriees = [...transactions].sort(
    (a, b) => new Date(b.cree_le).getTime() - new Date(a.cree_le).getTime()
  );

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView
        contentContainerStyle={styles.contenu}
        refreshControl={
          <RefreshControl onRefresh={() => void charger(true)} refreshing={actualisation} tintColor={couleurs.safran} />
        }
      >
        <Apparition>
          <View style={styles.entete}>
            <RetourAccueilCantine />
            <IconeCantine nom="file" taille={28} />
            <Text style={stylesCommuns.titre}>Historique</Text>
          </View>
        </Apparition>
        <Text style={styles.description}>Crédits reçus, tickets validés et retraits effectués.</Text>
        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        {chargement ? (
          <ActivityIndicator color={couleurs.safran} size="large" style={styles.indicateur} />
        ) : transactionsTriees.length ? (
          transactionsTriees.map((transaction, index) => {
            const presentation = presentationTransaction(transaction.type_transaction);
            return (
              <Apparition delai={index * 35} key={transaction.id}>
                <View style={styles.carte}>
                  <View style={styles.icone}><IconeCantine nom={presentation.icone} taille={20} /></View>
                  <View style={styles.details}>
                    <Text style={styles.titre}>{transaction.description}</Text>
                    <Text style={styles.description}>{presentation.libelle} · {formaterDate(transaction.cree_le)}</Text>
                  </View>
                  <Text style={[styles.montant, { color: presentation.debit ? palette.danger : palette.succes }]}>
                    {presentation.debit ? "−" : "+"} {formaterMonnaie(transaction.montant)}
                  </Text>
                </View>
              </Apparition>
            );
          })
        ) : !erreur ? (
          <EtatVide
            description="Les opérations de votre portefeuille apparaîtront ici."
            icone="file"
            titre="Aucune transaction"
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function presentationTransaction(type: string): { libelle: string; icone: NomIcone; debit: boolean } {
  switch (type) {
    case "CREDIT_EN_ATTENTE":
      return { libelle: "Paiement reçu, à valider", icone: "attente", debit: false };
    case "TRANSFERT_VALIDE":
      return { libelle: "Ticket remis, solde crédité", icone: "valider", debit: false };
    case "REVERSEMENT":
      return { libelle: "Reversement effectué", icone: "sortir", debit: true };
    case "DEBIT_REMBOURSEMENT":
      return { libelle: "Remboursement", icone: "annuler", debit: true };
    default:
      return { libelle: type, icone: "carte", debit: false };
  }
}

function formaterDate(valeur: string): string {
  const date = new Date(valeur);
  return Number.isNaN(date.getTime())
    ? valeur
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommuns.contenu, gap: 14, paddingBottom: 36 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  description: { color: couleurs.doux, fontSize: 12, lineHeight: 18 },
  carte: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 16, borderWidth: 1, flexDirection: "row", gap: 11, padding: 14 },
  icone: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 12, height: 40, justifyContent: "center", width: 40 },
  details: { flex: 1, gap: 4 },
  titre: { color: couleurs.encre, fontSize: 13, fontWeight: "800" },
  montant: { fontSize: 12, fontWeight: "900" },
  indicateur: { marginTop: 24 }
});
