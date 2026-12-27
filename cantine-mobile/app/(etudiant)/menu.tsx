import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import * as WebBrowser from "expo-web-browser";
import { useRouter } from "expo-router";

import { Bouton } from "@/composants/Bouton";
import { CartePlat } from "@/composants/CartePlat";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { initierPaiement, verifierStatutPaiement } from "@/services/servicePaiement";
import { listerMenuPublic } from "@/services/servicePlat";
import type { Plat, TypeCommande } from "@/types";
import { dateService, formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns } from "@/utilitaires/theme";

type JourMenu = "AUJOURD_HUI" | "DEMAIN";

export default function MenuEtudiant() {
  const routeur = useRouter();
  const panier = utiliserMagasinAuth((etat) => etat.panier);
  const ajouterAuPanier = utiliserMagasinAuth((etat) => etat.ajouterAuPanier);
  const retirerDuPanier = utiliserMagasinAuth((etat) => etat.retirerDuPanier);
  const viderPanier = utiliserMagasinAuth((etat) => etat.viderPanier);
  const [jour, definirJour] = useState<JourMenu>("AUJOURD_HUI");
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [paiementEnCours, definirPaiementEnCours] = useState(false);
  const [erreur, definirErreur] = useState("");

  const typeCommande: TypeCommande =
    jour === "AUJOURD_HUI" ? "ACHAT_DIRECT_JOUR_J" : "RESERVATION_J1";
  const dateCible = dateService(jour === "AUJOURD_HUI" ? 0 : 1);
  const platsDuJour = useMemo(
    () => plats.filter((plat) => plat.date_service === dateCible),
    [dateCible, plats]
  );
  const articlesSelectionnes = panier.filter(
    (article) => article.type_commande === typeCommande
  );
  const identifiantsSelectionnes = new Set(
    articlesSelectionnes.map((article) => article.plat_id)
  );
  const total = articlesSelectionnes.reduce((somme, article) => {
    const plat = plats.find((element) => element.id === article.plat_id);
    return somme + Number(plat?.prix_final ?? plat?.prix ?? 0) * article.quantite;
  }, 0);

  async function chargerPlats(rafraichir = false): Promise<void> {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try {
      definirPlats(await listerMenuPublic());
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
      definirActualisation(false);
    }
  }

  useEffect(() => {
    void chargerPlats();
  }, []);

  function basculerPlat(plat: Plat): void {
    if (identifiantsSelectionnes.has(plat.id)) {
      retirerDuPanier(plat.id, typeCommande);
      return;
    }
    ajouterAuPanier({ plat_id: plat.id, quantite: 1, type_commande: typeCommande });
  }

  async function commanderEtPayer(): Promise<void> {
    if (!articlesSelectionnes.length) return;
    definirPaiementEnCours(true);
    definirErreur("");
    try {
      const paiement = await initierPaiement(typeCommande, articlesSelectionnes);
      await WebBrowser.openBrowserAsync(paiement.url_paiement);
      const resultat = await verifierStatutPaiement(paiement.reference);
      if (resultat.statut.toLowerCase() === "paid") {
        viderPanier(typeCommande);
        Alert.alert(
          "Paiement confirmé",
          resultat.code_ticket
            ? `Votre code ticket est ${resultat.code_ticket}.`
            : "Votre ticket est disponible dans l'onglet Mes Tickets."
        );
      } else {
        Alert.alert(
          "Paiement en cours",
          "Le statut du paiement n'est pas encore confirmé. Vos tickets seront actualisés."
        );
      }
      await routeur.replace("/(etudiant)/tickets");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirPaiementEnCours(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={stylesCommuns.contenu}
      refreshControl={
        <RefreshControl
          onRefresh={() => void chargerPlats(true)}
          refreshing={actualisation}
          tintColor={couleurs.feuille}
        />
      }
    >
      <View style={styles.entete}>
        <View style={styles.enteteTexte}>
          <Text style={stylesCommuns.titre}>Menu</Text>
          <Text style={stylesCommuns.sousTitre}>
            Choisissez un plat et payez avec Djamo.
          </Text>
        </View>
      </View>

      <View style={styles.choixJour}>
        {(["AUJOURD_HUI", "DEMAIN"] as const).map((valeur) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: jour === valeur }}
            key={valeur}
            onPress={() => definirJour(valeur)}
            style={[styles.onglet, jour === valeur && styles.ongletActif]}
          >
            <Text style={[styles.texteOnglet, jour === valeur && styles.texteOngletActif]}>
              {valeur === "AUJOURD_HUI"
                ? "Aujourd'hui · Sur place"
                : "Demain · Réservation J-1"}
            </Text>
          </Pressable>
        ))}
      </View>

      {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
      {chargement ? (
        <ActivityIndicator color={couleurs.feuille} size="large" />
      ) : platsDuJour.length ? (
        platsDuJour.map((plat) => (
          <CartePlat
            key={plat.id}
            onPress={() => basculerPlat(plat)}
            plat={plat}
            selectionne={identifiantsSelectionnes.has(plat.id)}
          />
        ))
      ) : (
        <View style={stylesCommuns.carte}>
          <Text style={stylesCommuns.texte}>Aucun plat disponible pour cette date.</Text>
        </View>
      )}

      {articlesSelectionnes.length ? (
        <View style={styles.panier}>
          <Text style={styles.resume}>
            {articlesSelectionnes.length} plat(s) · {formaterMonnaie(total)}
          </Text>
          <Bouton
            chargement={paiementEnCours}
            onPress={() => void commanderEtPayer()}
            titre="Commander & payer"
          />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  entete: {
    flexDirection: "row",
    justifyContent: "space-between"
  },
  enteteTexte: {
    gap: 5
  },
  choixJour: {
    backgroundColor: "#EEE9E0",
    borderRadius: 14,
    gap: 5,
    padding: 5
  },
  onglet: {
    alignItems: "center",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 11
  },
  ongletActif: {
    backgroundColor: couleurs.surface
  },
  texteOnglet: {
    color: couleurs.doux,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center"
  },
  texteOngletActif: {
    color: couleurs.encre
  },
  panier: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    padding: 14
  },
  resume: {
    color: couleurs.encre,
    fontSize: 15,
    fontWeight: "700"
  }
});
