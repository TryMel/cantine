import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { Bouton } from "@/composants/Bouton";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilCantine } from "@/composants/RetourAccueilCantine";
import { messageErreur } from "@/services/clientApi";
import { listerDemandesReversement, obtenirSolde } from "@/services/serviceCantine";
import type { DemandeReversement } from "@/services/serviceCantine";
import type { Portefeuille } from "@/types";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function SoldeCantine() {
  const routeur = useRouter();
  const styles = utiliserStylesThematisees(stylesBase);
  const [portefeuille, definirPortefeuille] = useState<Portefeuille | null>(null);
  const [demandes, definirDemandes] = useState<DemandeReversement[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");

  const soldeValide = montantNumerique(portefeuille?.solde_valide);
  const montantEnAttente = demandes
    .filter((demande) => demande.statut === "EN_ATTENTE")
    .reduce((total, demande) => total + montantNumerique(demande.montant), 0);
  const disponible = Math.max(0, soldeValide - montantEnAttente);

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
          <RefreshControl
            onRefresh={() => void charger(true)}
            refreshing={actualisation}
            tintColor={couleurs.safran}
          />
        }
      >
        <Apparition>
          <View style={styles.entete}>
            <RetourAccueilCantine />
            <IconeCantine nom="solde" taille={30} />
            <Text style={stylesCommuns.titre}>Mon solde</Text>
          </View>
        </Apparition>

        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        {chargement && !portefeuille ? (
          <ActivityIndicator color={couleurs.safran} size="large" style={styles.indicateur} />
        ) : !portefeuille ? (
          <View style={styles.carteErreur}>
            <IconeCantine nom="erreur" taille={34} />
            <Text style={styles.titreSection}>Solde indisponible</Text>
            <Text style={styles.description}>Les informations de votre portefeuille n’ont pas pu être chargées.</Text>
            <Bouton chargement={actualisation} icone="maj" onPress={() => void charger(true)} titre="Réessayer" variante="secondaire" />
          </View>
        ) : (
          <Apparition delai={40} style={styles.groupe}>
            <View style={styles.principal}>
              <View pointerEvents="none" style={styles.iconeFond}>
                <IconeCantine nom="marchand" opacite={0.13} taille={128} />
              </View>
              <View style={styles.entetePrincipal}>
                <View style={styles.iconePrincipal}><IconeCantine nom="solde" taille={22} /></View>
                <View style={styles.infoPrincipal}>
                  <Text style={styles.labelClair}>Solde disponible</Text>
                </View>
              </View>
              <Text style={styles.montantClair}>{formaterMonnaie(disponible)}</Text>
              <View style={styles.lignePrincipal}>
                <Text style={styles.texteLignePrincipal}>Solde validé</Text>
                <Text style={styles.texteLignePrincipal}>{formaterMonnaie(soldeValide)}</Text>
              </View>
              <View style={styles.lignePrincipal}>
                <Text style={styles.texteLignePrincipal}>En attente de validation</Text>
                <Text style={styles.texteLignePrincipal}>{formaterMonnaie(portefeuille.solde_en_attente)}</Text>
              </View>
              {montantEnAttente > 0 ? (
                <View style={styles.lignePrincipal}>
                  <Text style={styles.texteLignePrincipal}>Demandes de retrait en attente</Text>
                  <Text style={styles.texteLignePrincipal}>- {formaterMonnaie(montantEnAttente)}</Text>
                </View>
              ) : null}
            </View>
          </Apparition>
        )}

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => routeur.push("/(cantine)/validation")}
            style={({ pressed }) => [styles.action, pressed && styles.actionAppuye]}
          >
            <View style={styles.iconeAction}><IconeCantine nom="ticket" taille={27} /></View>
            <Text style={styles.titreAction}>Scanner</Text>
            <Text style={styles.descriptionAction}>Valider un ticket QR.</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => routeur.push("/(cantine)/retrait")}
            style={({ pressed }) => [styles.action, pressed && styles.actionAppuye]}
          >
            <View style={styles.iconeAction}><IconeCantine nom="sortir" taille={27} /></View>
            <Text style={styles.titreAction}>Retrait</Text>
            <Text style={styles.descriptionAction}>Demander un retrait.</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => routeur.push("/(cantine)/reversements")}
          style={({ pressed }) => [styles.carteCash, pressed && styles.actionAppuye]}
        >
          <View style={styles.iconeCash}><IconeCantine nom="carte" taille={21} /></View>
          <View style={styles.texteAction}>
            <Text style={styles.titreCash}>Cash</Text>
            <Text style={styles.descriptionAction}>Suivre les demandes de retrait.</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function montantNumerique(valeur: number | string | null | undefined): number {
  const montant = Number(valeur);
  return Number.isFinite(montant) ? montant : 0;
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommuns.contenu, gap: 16, paddingBottom: 36 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  actions: { flexDirection: "row", gap: 10 },
  action: { alignItems: "flex-start", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 18, borderWidth: 1, flex: 1, gap: 9, padding: 14 },
  actionAppuye: { opacity: 0.75 },
  iconeAction: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 13, height: 44, justifyContent: "center", width: 44 },
  texteAction: { flex: 1, gap: 4 },
  titreAction: { color: couleurs.encre, fontSize: 14, fontWeight: "900" },
  descriptionAction: { color: couleurs.doux, fontSize: 11, lineHeight: 15 },
  chevron: { color: couleurs.doux, fontSize: 25, fontWeight: "600", paddingLeft: 4 },
  carteCash: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 16, borderWidth: 1, flexDirection: "row", gap: 11, padding: 13 },
  iconeCash: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 11, height: 38, justifyContent: "center", width: 38 },
  titreCash: { color: couleurs.encre, fontSize: 14, fontWeight: "800" },
  groupe: { gap: 12 },
  principal: { backgroundColor: couleurs.encre, borderRadius: 22, gap: 12, overflow: "hidden", padding: 20 },
  iconeFond: { bottom: -19, position: "absolute", right: -15 },
  entetePrincipal: { alignItems: "center", flexDirection: "row", gap: 11 },
  iconePrincipal: { alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 14, height: 44, justifyContent: "center", width: 44 },
  infoPrincipal: { flex: 1, gap: 3 },
  labelClair: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  montantClair: { color: "#FFFFFF", fontSize: 31, fontWeight: "900", letterSpacing: -0.5 },
  lignePrincipal: { borderTopColor: "#52525B", borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between", paddingTop: 9 },
  texteLignePrincipal: { color: "#E4E4E7", flexShrink: 1, fontSize: 12, fontWeight: "700" },
  carteErreur: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 18, borderWidth: 1, gap: 12, padding: 18 },
  titreSection: { color: couleurs.encre, fontSize: 15, fontWeight: "900", textAlign: "center" },
  description: { color: couleurs.doux, fontSize: 12, lineHeight: 18 },
  indicateur: { marginTop: 30 }
});
