import { useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilEtudiant } from "@/composants/RetourAccueilEtudiant";
import { messageErreur } from "@/services/clientApi";
import { listerAnnoncesPlateforme, type AnnoncePlateforme } from "@/services/serviceAnnonces";
import { couleurs, stylesCommuns, stylesCommunsBase, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function AnnoncesEtudiant() {
  const [annonces, definirAnnonces] = useState<AnnoncePlateforme[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");
  const styles = utiliserStylesThematisees(stylesBase);

  async function charger(rafraichir = false): Promise<void> {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try {
      definirAnnonces(await listerAnnoncesPlateforme());
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
      definirActualisation(false);
    }
  }

  useEffect(() => { void charger(); }, []);

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView
        contentContainerStyle={styles.contenu}
        refreshControl={<RefreshControl onRefresh={() => void charger(true)} refreshing={actualisation} tintColor={couleurs.safran} />}
      >
        <Apparition>
          <View style={styles.entete}>
            <RetourAccueilEtudiant />
            <IconeCantine nom="promo" taille={28} />
            <Text style={stylesCommuns.titre}>Annonces</Text>
          </View>
        </Apparition>

        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        {chargement ? <ActivityIndicator color={couleurs.safran} size="large" /> : null}
        {!chargement && annonces.length === 0 && !erreur ? (
          <EtatVide
            description="Les communications publiées par l’équipe Cantine apparaîtront ici."
            icone="promo"
            titre="Aucune annonce pour le moment"
          />
        ) : null}
        {annonces.map((annonce) => (
          <View key={annonce.id} style={stylesCommuns.carte}>
            <Text style={styles.titreAnnonce}>{annonce.titre}</Text>
            <Text style={styles.contenuAnnonce}>{annonce.contenu}</Text>
            <Text style={styles.dateAnnonce}>{new Date(annonce.cree_le).toLocaleDateString("fr-FR")}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommunsBase.contenu, gap: 20, paddingBottom: 110 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  titreAnnonce: { color: couleurs.encre, fontSize: 17, fontWeight: "900" },
  contenuAnnonce: { color: couleurs.encre, fontSize: 14, lineHeight: 21 },
  dateAnnonce: { color: couleurs.doux, fontSize: 11 }
});
