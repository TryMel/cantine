import { useState } from "react";
import { Keyboard, StyleSheet, Text, TextInput, View } from "react-native";

import { BadgeTicket } from "@/composants/BadgeTicket";
import { Bouton } from "@/composants/Bouton";
import { messageErreur } from "@/services/clientApi";
import { validerTicket, verifierTicket } from "@/services/serviceCantine";
import type { Commande } from "@/types";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns } from "@/utilitaires/theme";

export default function ValidationTicket() {
  const [code, definirCode] = useState("");
  const [commande, definirCommande] = useState<Commande | null>(null);
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(false);
  const [validationEnCours, definirValidationEnCours] = useState(false);

  async function rechercher(): Promise<void> {
    const codePropre = code.trim().toUpperCase();
    if (!codePropre) {
      definirErreur("Saisissez le code du ticket.");
      return;
    }
    Keyboard.dismiss();
    definirErreur("");
    definirCommande(null);
    definirChargement(true);
    try {
      definirCommande(await verifierTicket(codePropre));
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
    }
  }

  async function valider(): Promise<void> {
    if (!commande?.code_ticket) return;
    definirErreur("");
    definirValidationEnCours(true);
    try {
      definirCommande(await validerTicket(commande.code_ticket));
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirValidationEnCours(false);
    }
  }

  return (
    <View style={[stylesCommuns.ecran, styles.contenu]}>
      <Text style={stylesCommuns.titre}>Valider un ticket</Text>
      <Text style={stylesCommuns.sousTitre}>
        Saisissez le code présenté par l'étudiant pour vérifier sa commande.
      </Text>
      <TextInput
        accessibilityLabel="Code du ticket"
        autoCapitalize="characters"
        onChangeText={definirCode}
        onSubmitEditing={() => void rechercher()}
        placeholder="Ex. CANT-123456"
        returnKeyType="search"
        style={stylesCommuns.champ}
        value={code}
      />
      {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
      <Bouton
        chargement={chargement}
        onPress={() => void rechercher()}
        titre="Rechercher le ticket"
      />

      {commande ? (
        <View style={stylesCommuns.carte}>
          <View style={styles.entete}>
            <Text style={styles.nom}>{commande.nom_etudiant}</Text>
            <BadgeTicket statut={commande.statut} />
          </View>
          <Text style={styles.code}>{commande.code_ticket}</Text>
          <Text style={stylesCommuns.texte}>Service du {commande.date_service}</Text>
          {commande.articles.map((article) => (
            <View key={article.plat_id} style={styles.ligne}>
              <Text style={stylesCommuns.texte}>{article.nom_plat}</Text>
              <Text style={stylesCommuns.texte}>× {article.quantite}</Text>
            </View>
          ))}
          <Text style={styles.total}>{formaterMonnaie(commande.montant_total)}</Text>
          {commande.statut === "EN_ATTENTE" ? (
            <Bouton
              chargement={validationEnCours}
              onPress={() => void valider()}
              titre="Valider et remettre le repas"
            />
          ) : (
            <Text style={styles.statutFinal}>
              {commande.statut === "SERVI"
                ? "Ce ticket a déjà été utilisé."
                : "Ce ticket ne peut pas être validé."}
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenu: {
    gap: 14,
    padding: 18,
    paddingTop: 28
  },
  entete: {
    alignItems: "flex-start",
    gap: 10
  },
  nom: {
    color: couleurs.encre,
    fontSize: 18,
    fontWeight: "800"
  },
  code: {
    color: couleurs.feuille,
    fontSize: 22,
    fontWeight: "900"
  },
  ligne: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  total: {
    color: couleurs.encre,
    fontSize: 17,
    fontWeight: "800"
  },
  statutFinal: {
    color: couleurs.doux,
    fontSize: 14,
    fontWeight: "600"
  }
});
