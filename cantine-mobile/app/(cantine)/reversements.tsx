import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine, type NomIcone } from "@/composants/IconeCantine";
import { RetourAccueilCantine } from "@/composants/RetourAccueilCantine";
import { messageErreur } from "@/services/clientApi";
import { listerDemandesReversement } from "@/services/serviceCantine";
import type { DemandeReversement } from "@/services/serviceCantine";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserPalette, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function ReversementsCantine() {
  const routeur = useRouter();
  const palette = utiliserPalette();
  const styles = utiliserStylesThematisees(stylesBase);
  const [demandes, definirDemandes] = useState<DemandeReversement[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");

  async function charger(rafraichir = false): Promise<void> {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try {
      definirDemandes(await listerDemandesReversement());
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

  const demandesTriees = [...demandes].sort(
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
            <IconeCantine nom="sortir" taille={28} />
            <Text style={stylesCommuns.titre}>Cash</Text>
          </View>
        </Apparition>

        <Text style={styles.introduction}>Suivez vos demandes de retrait et consultez l’historique de votre solde.</Text>
        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => routeur.push("/(cantine)/historique-solde")}
          style={styles.carteHistorique}
        >
          <View style={styles.iconeHistorique}><IconeCantine nom="file" taille={20} /></View>
          <View style={styles.details}>
            <Text style={styles.titreAction}>Historique du solde</Text>
            <Text style={styles.descriptionAction}>Voir les crédits et retraits enregistrés.</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <View style={styles.enteteDemandes}>
          <Text style={styles.titreSection}>Demandes de retrait</Text>
          <Text style={styles.nombre}>{demandes.length}</Text>
        </View>
        {chargement ? (
          <ActivityIndicator color={couleurs.safran} size="large" style={styles.indicateur} />
        ) : demandesTriees.length ? (
          demandesTriees.map((demande, index) => {
            const statut = presentationStatut(demande.statut, palette);
            return (
              <Apparition delai={index * 35} key={demande.id}>
                <View style={styles.carteDemande}>
                  <View style={styles.iconeDemande}>
                    <IconeCantine nom={statut.icone} taille={19} />
                  </View>
                  <View style={styles.details}>
                    <Text style={styles.montant}>Retrait · {formaterMonnaie(demande.montant)}</Text>
                    <Text style={styles.descriptionAction}>{formaterDate(demande.cree_le)} · {demande.numero_reception}</Text>
                    {demande.motif ? <Text style={styles.motif}>{demande.motif}</Text> : null}
                  </View>
                  <Text style={[styles.badgeStatut, { backgroundColor: statut.fond, color: statut.couleur }]}>
                    {statut.libelle}
                  </Text>
                </View>
              </Apparition>
            );
          })
        ) : !erreur ? (
          <EtatVide
            description="Vos demandes de retrait et leur statut apparaîtront ici."
            icone="sortir"
            titre="Aucun retrait demandé"
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function presentationStatut(
  statut: string,
  palette: ReturnType<typeof utiliserPalette>
): { libelle: string; icone: NomIcone; fond: string; couleur: string } {
  if (statut === "EFFECTUE") {
    return { libelle: "Effectué", icone: "valider", fond: palette.succesFond, couleur: palette.succes };
  }
  if (statut === "REFUSE") {
    return { libelle: "Refusé", icone: "annuler", fond: palette.dangerFond, couleur: palette.danger };
  }
  return { libelle: "En attente", icone: "attente", fond: palette.alerteFond, couleur: palette.alerteTexte };
}

function formaterDate(valeur: string): string {
  const date = new Date(valeur);
  return Number.isNaN(date.getTime())
    ? valeur
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommuns.contenu, gap: 16, paddingBottom: 36 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  introduction: { color: couleurs.doux, fontSize: 13, lineHeight: 19 },
  carteHistorique: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 16, borderWidth: 1, flexDirection: "row", gap: 11, padding: 13 },
  iconeHistorique: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 11, height: 40, justifyContent: "center", width: 40 },
  titreAction: { color: couleurs.encre, fontSize: 14, fontWeight: "900" },
  descriptionAction: { color: couleurs.doux, fontSize: 11, lineHeight: 16 },
  chevron: { color: couleurs.doux, fontSize: 25, fontWeight: "600", paddingLeft: 4 },
  enteteDemandes: { alignItems: "center", flexDirection: "row", gap: 9 },
  titreSection: { color: couleurs.encre, flex: 1, fontSize: 17, fontWeight: "900" },
  nombre: { backgroundColor: couleurs.surfaceDouce, borderRadius: 12, color: couleurs.encre, fontSize: 12, fontWeight: "800", overflow: "hidden", paddingHorizontal: 9, paddingVertical: 4 },
  carteDemande: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 16, borderWidth: 1, flexDirection: "row", gap: 10, padding: 14 },
  iconeDemande: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 11, height: 38, justifyContent: "center", width: 38 },
  details: { flex: 1, gap: 3 },
  montant: { color: couleurs.encre, fontSize: 13, fontWeight: "800" },
  motif: { color: couleurs.danger, fontSize: 11, lineHeight: 16 },
  badgeStatut: { borderRadius: 10, fontSize: 10, fontWeight: "800", overflow: "hidden", paddingHorizontal: 8, paddingVertical: 5 },
  indicateur: { marginTop: 18 }
});
