import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { Bouton } from "@/composants/Bouton";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilEtudiant } from "@/composants/RetourAccueilEtudiant";
import { messageErreur } from "@/services/clientApi";
import { obtenirParrainage, type InfosParrainage } from "@/services/serviceAuth";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, stylesCommunsBase, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function ParrainageEtudiant() {
  const [parrainage, definirParrainage] = useState<InfosParrainage | null>(null);
  const [chargement, definirChargement] = useState(true);
  const [erreur, definirErreur] = useState("");
  const styles = utiliserStylesThematisees(stylesBase);

  async function chargerParrainage(): Promise<void> {
    definirChargement(true);
    definirErreur("");
    try {
      definirParrainage(await obtenirParrainage());
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
    }
  }

  useEffect(() => {
    void chargerParrainage();
  }, []);

  async function partagerCode(): Promise<void> {
    if (!parrainage) return;
    try {
      await Share.share({
        title: "Code de parrainage Cantine",
        message: `Inscris-toi sur Cantine avec mon code de parrainage : ${parrainage.code_parrainage}`
      });
    } catch (cause) {
      Alert.alert("Partage du code", messageErreur(cause));
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView contentContainerStyle={styles.contenu}>
        <Apparition>
          <View style={styles.entete}>
            <RetourAccueilEtudiant />
            <IconeCantine nom="parrainage" taille={28} />
            <Text style={stylesCommuns.titre}>Parrainage</Text>
          </View>
        </Apparition>

        {chargement ? (
          <ActivityIndicator color={couleurs.safran} size="large" style={styles.indicateur} />
        ) : erreur ? (
          <View style={stylesCommuns.carte}>
            <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text>
            <Bouton onPress={() => void chargerParrainage()} titre="Réessayer" />
          </View>
        ) : parrainage ? (
          <>
            <Apparition delai={60}>
              <View style={styles.carteCode}>
                <Text style={styles.surtitre}>Invitez vos amis sur Cantine</Text>
                <Text style={styles.explication}>Partagez votre code : vous recevez 200 FCFA par ami inscrit.</Text>
                <Text selectable style={styles.code}>{parrainage.code_parrainage}</Text>
                <Pressable accessibilityRole="button" onPress={() => void partagerCode()} style={styles.boutonPartager}>
                  <IconeCantine nom="cadeau" taille={21} />
                  <Text style={styles.textePartager}>Partager mon code</Text>
                </Pressable>
              </View>
            </Apparition>

            <View style={styles.stats}>
              <View style={styles.stat}>
                <Text style={styles.valeurStat}>{formaterMonnaie(parrainage.bonus_parrainage)}</Text>
                <Text style={styles.labelStat}>Bonus gagné</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.valeurStat}>{parrainage.nb_filleuls}</Text>
                <Text style={styles.labelStat}>Ami(s) inscrit(s)</Text>
              </View>
            </View>

            <Text style={styles.titreSection}>Vos filleuls</Text>
            {parrainage.filleuls.length ? (
              <View style={stylesCommuns.carte}>
                {parrainage.filleuls.map((filleul, index) => (
                <View key={`${filleul.nom}-${filleul.cree_le}-${index}`} style={styles.filleul}>
                  <View style={styles.iconeFilleul}><IconeCantine nom="etudiant" taille={20} /></View>
                  <View style={styles.infosFilleul}>
                    <Text style={styles.nomFilleul}>{filleul.nom}</Text>
                    <Text style={styles.dateFilleul}>{new Date(filleul.cree_le).toLocaleDateString("fr-FR")}</Text>
                  </View>
                </View>
                ))}
              </View>
            ) : (
              <EtatVide
                description="Partagez votre code pour inviter vos amis."
                icone="parrainage"
                titre="Aucun filleul pour le moment"
              />
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommunsBase.contenu, gap: 18, paddingBottom: 110 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  indicateur: { marginTop: 32 },
  carteCode: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 18, borderWidth: 1, gap: 12, padding: 20 },
  surtitre: { color: couleurs.encre, fontSize: 17, fontWeight: "900", textAlign: "center" },
  explication: { color: couleurs.doux, fontSize: 13, lineHeight: 19, textAlign: "center" },
  code: { backgroundColor: couleurs.surfaceDouce, borderRadius: 12, color: couleurs.safran, fontSize: 23, fontWeight: "900", letterSpacing: 2, paddingHorizontal: 18, paddingVertical: 12 },
  boutonPartager: { alignItems: "center", backgroundColor: couleurs.safran, borderRadius: 12, flexDirection: "row", gap: 8, justifyContent: "center", paddingVertical: 12, width: "100%" },
  textePartager: { color: couleurs.surface, fontSize: 14, fontWeight: "800" },
  stats: { flexDirection: "row", gap: 12 },
  stat: { backgroundColor: couleurs.surfaceDouce, borderRadius: 14, flex: 1, gap: 4, padding: 14 },
  valeurStat: { color: couleurs.encre, fontSize: 18, fontWeight: "900" },
  labelStat: { color: couleurs.doux, fontSize: 12, fontWeight: "600" },
  titreSection: { color: couleurs.encre, fontSize: 16, fontWeight: "900" },
  filleul: { alignItems: "center", borderBottomColor: couleurs.bord, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 10, paddingVertical: 8 },
  iconeFilleul: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 20, height: 38, justifyContent: "center", width: 38 },
  infosFilleul: { flex: 1, gap: 3 },
  nomFilleul: { color: couleurs.encre, fontSize: 14, fontWeight: "800" },
  dateFilleul: { color: couleurs.doux, fontSize: 12 }
});
