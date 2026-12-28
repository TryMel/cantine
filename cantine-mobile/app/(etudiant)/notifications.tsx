import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { IconeCantine } from "@/composants/IconeCantine";
import { ListeNotifications } from "@/composants/ListeNotifications";
import { RetourAccueilEtudiant } from "@/composants/RetourAccueilEtudiant";
import { couleurs, stylesCommuns, stylesCommunsBase, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function NotificationsEtudiant() {
  const styles = utiliserStylesThematisees(stylesBase);
  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView contentContainerStyle={styles.contenu}>
        <View style={styles.entete}>
          <RetourAccueilEtudiant />
          <IconeCantine nom="file" taille={26} />
          <Text style={stylesCommuns.titre}>Notifications</Text>
        </View>
        <ListeNotifications />
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommunsBase.contenu, gap: 18, paddingBottom: 110 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 }
});
