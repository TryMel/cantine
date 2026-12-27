import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { Bouton } from "@/composants/Bouton";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { obtenirSolde } from "@/services/serviceCantine";
import type { Portefeuille } from "@/types";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns } from "@/utilitaires/theme";

export default function SoldeCantine() {
  const routeur = useRouter();
  const deconnecter = utiliserMagasinAuth((etat) => etat.deconnecter);
  const [portefeuille, definirPortefeuille] = useState<Portefeuille | null>(null);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [deconnexionEnCours, definirDeconnexionEnCours] = useState(false);
  const [erreur, definirErreur] = useState("");

  async function charger(rafraichir = false): Promise<void> {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try {
      definirPortefeuille(await obtenirSolde());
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

  async function quitter(): Promise<void> {
    definirDeconnexionEnCours(true);
    try {
      await deconnecter();
      await routeur.replace("/connexion");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirDeconnexionEnCours(false);
    }
  }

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
      <Text style={stylesCommuns.titre}>Solde</Text>
      <Text style={stylesCommuns.sousTitre}>Suivez vos recettes encaissées et en attente.</Text>
      {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
      {chargement ? (
        <ActivityIndicator color={couleurs.feuille} size="large" />
      ) : portefeuille ? (
        <>
          <View style={styles.soldePrincipal}>
            <Text style={styles.libelleClair}>Solde validé</Text>
            <Text style={styles.montantClair}>{formaterMonnaie(portefeuille.solde_valide)}</Text>
          </View>
          <View style={stylesCommuns.carte}>
            <Text style={styles.libelle}>En attente</Text>
            <Text style={styles.montant}>{formaterMonnaie(portefeuille.solde_en_attente)}</Text>
          </View>
          <Text style={styles.derniereMaj}>
            Dernière mise à jour : {new Date(portefeuille.modifie_le).toLocaleString("fr-FR")}
          </Text>
          <Bouton
            chargement={deconnexionEnCours}
            onPress={() => void quitter()}
            titre="Déconnexion"
            variante="danger"
          />
        </>
      ) : (
        <Bouton
          chargement={deconnexionEnCours}
          onPress={() => void quitter()}
          titre="Déconnexion"
          variante="danger"
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  soldePrincipal: {
    backgroundColor: couleurs.feuille,
    borderRadius: 18,
    gap: 10,
    padding: 20
  },
  libelleClair: {
    color: "#E6F3EC",
    fontSize: 14,
    fontWeight: "600"
  },
  montantClair: {
    color: couleurs.surface,
    fontSize: 30,
    fontWeight: "900"
  },
  libelle: {
    color: couleurs.doux,
    fontSize: 14,
    fontWeight: "700"
  },
  montant: {
    color: couleurs.encre,
    fontSize: 24,
    fontWeight: "800"
  },
  derniereMaj: {
    color: couleurs.doux,
    fontSize: 12
  }
});
