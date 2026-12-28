import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton } from "@/composants/Bouton";
import { FormulaireVersement } from "@/composants/FormulaireVersement";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilCantine } from "@/composants/RetourAccueilCantine";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { demanderReversement, listerDemandesReversement, obtenirSolde } from "@/services/serviceCantine";
import type { DemandeReversement } from "@/services/serviceCantine";
import type { Portefeuille } from "@/types";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function RetraitCantine() {
  const routeur = useRouter();
  const styles = utiliserStylesThematisees(stylesBase);
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const [portefeuille, definirPortefeuille] = useState<Portefeuille | null>(null);
  const [demandes, definirDemandes] = useState<DemandeReversement[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");

  const soldeValide = montantNumerique(portefeuille?.solde_valide);
  const dejaDemande = demandes
    .filter((demande) => demande.statut === "EN_ATTENTE")
    .reduce((total, demande) => total + montantNumerique(demande.montant), 0);
  const disponible = Math.max(0, soldeValide - dejaDemande);
  const telephone = utilisateur?.profil_cantine?.telephone_reversement?.trim() ?? "";

  async function charger(rafraichir = false): Promise<void> {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try {
      const [solde, reversements] = await Promise.all([
        obtenirSolde(),
        listerDemandesReversement()
      ]);
      definirPortefeuille(solde);
      definirDemandes(reversements);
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

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView
        contentContainerStyle={styles.contenu}
        refreshControl={
          <RefreshControl onRefresh={() => void charger(true)} refreshing={actualisation} tintColor={couleurs.safran} />
        }
      >
        <View style={styles.entete}>
          <RetourAccueilCantine />
          <IconeCantine nom="sortir" taille={28} />
          <Text style={stylesCommuns.titre}>Retrait</Text>
        </View>

        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        {chargement && !portefeuille ? (
          <ActivityIndicator color={couleurs.safran} size="large" />
        ) : !portefeuille ? (
          <View style={stylesCommuns.carte}>
            <Text style={stylesCommuns.sousTitre}>Le solde n’a pas pu être chargé.</Text>
            <Bouton chargement={actualisation} icone="maj" onPress={() => void charger(true)} titre="Réessayer" variante="secondaire" />
          </View>
        ) : (
          <FormulaireVersement
            montantDisponible={disponible}
            onDemander={async (montant) => {
              await demanderReversement(montant);
              void charger(true);
            }}
            onOuvrirCompte={() => routeur.push("/(cantine)/compte")}
            onVoirDemandes={() => routeur.push("/(cantine)/reversements")}
            telephone={telephone}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function montantNumerique(valeur: number | string | null | undefined): number {
  const resultat = Number(valeur);
  return Number.isFinite(resultat) ? resultat : 0;
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommuns.contenu, gap: 16, paddingBottom: 36 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 }
});
