import AsyncStorage from "@react-native-async-storage/async-storage";
import { Link, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton } from "@/composants/Bouton";
import { IconeCantine } from "@/composants/IconeCantine";
import { LogoCantine } from "@/composants/LogoCantine";
import { CLE_ONBOARDING } from "@/utilitaires/onboarding";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

interface Diapositive {
  titre: string;
  description: string;
  image: string;
  titrePhoto: string;
  auteur: string;
  licence: string;
  source: string;
  lienLicence: string;
  icone: "cantine" | "etudiant";
}

const diapositives: Diapositive[] = [
  {
    titre: "La cantine du campus, plus simple",
    description: "Cantine relie étudiants et cantines de leur université. Les menus et les commandes sont réunis au même endroit, pour aider chacun à trouver un repas et faciliter le service au comptoir.",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Infosys.Electronic.City.Cafeteria.JPG/960px-Infosys.Electronic.City.Cafeteria.JPG",
    titrePhoto: "Infosys Electronic City Cafeteria",
    auteur: "Zondor",
    licence: "CC BY-SA 3.0",
    source: "https://en.wikipedia.org/wiki/File:Infosys.Electronic.City.Cafeteria.JPG",
    lienLicence: "https://creativecommons.org/licenses/by-sa/3.0/",
    icone: "cantine"
  },
  {
    titre: "Étudiant : découvre et commande",
    description: "Consulte les plats avant de te déplacer, choisis un ou plusieurs repas dans une même cantine, paie via le prestataire et présente ton ticket QR au comptoir.",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Lunch_at_DC_Public_Schools_on_2012-10-09.jpg/960px-Lunch_at_DC_Public_Schools_on_2012-10-09.jpg",
    titrePhoto: "Lunch at DC Public Schools",
    auteur: "DC Central Kitchen",
    licence: "CC BY 2.0",
    source: "https://en.wikipedia.org/wiki/File:Lunch_at_DC_Public_Schools_on_2012-10-09.jpg",
    lienLicence: "https://creativecommons.org/licenses/by/2.0/",
    icone: "etudiant"
  },
  {
    titre: "Cantine : présente et gère ton activité",
    description: "Donne de la visibilité à tes plats et horaires, suis les commandes au même endroit, valide les tickets QR et consulte les mouvements de ton solde.",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Infosys.Electronic.City.Cafeteria.JPG/960px-Infosys.Electronic.City.Cafeteria.JPG",
    titrePhoto: "Infosys Electronic City Cafeteria",
    auteur: "Zondor",
    licence: "CC BY-SA 3.0",
    source: "https://en.wikipedia.org/wiki/File:Infosys.Electronic.City.Cafeteria.JPG",
    lienLicence: "https://creativecommons.org/licenses/by-sa/3.0/",
    icone: "cantine"
  }
];

export default function OnboardingCantine() {
  const routeur = useRouter();
  const styles = utiliserStylesThematisees(stylesBase);
  const largeur = useWindowDimensions().width;
  const defilement = useRef<ScrollView>(null);
  const [index, definirIndex] = useState(0);
  const [imagesEnErreur, definirImagesEnErreur] = useState<string[]>([]);
  const [enCours, definirEnCours] = useState(false);
  const [erreur, definirErreur] = useState("");

  function suivreDiapositive(event: NativeSyntheticEvent<NativeScrollEvent>): void {
    definirIndex(Math.round(event.nativeEvent.contentOffset.x / largeur));
  }

  async function terminer(): Promise<void> {
    definirEnCours(true);
    definirErreur("");
    try {
      await AsyncStorage.setItem(CLE_ONBOARDING, "termine");
      await routeur.replace("/connexion");
    } catch (cause) {
      definirErreur(cause instanceof Error ? cause.message : "Impossible d’enregistrer votre introduction.");
    } finally {
      definirEnCours(false);
    }
  }

  function avancer(): void {
    if (index === diapositives.length - 1) {
      void terminer();
      return;
    }
    const prochainIndex = index + 1;
    defilement.current?.scrollTo({ x: prochainIndex * largeur, animated: true });
    definirIndex(prochainIndex);
  }

  function signalerImageIndisponible(uri: string): void {
    definirImagesEnErreur((images) => images.includes(uri) ? images : [...images, uri]);
  }

  return (
    <SafeAreaView style={stylesCommuns.ecran}>
      <View style={styles.entete}>
        <View style={styles.marque}>
          <LogoCantine taille={32} />
          <Text style={styles.nomMarque}>Cantine</Text>
        </View>
        <Pressable accessibilityRole="button" disabled={enCours} onPress={() => void terminer()}>
          <Text style={styles.lienPasser}>Passer</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        onMomentumScrollEnd={suivreDiapositive}
        pagingEnabled
        ref={defilement}
        showsHorizontalScrollIndicator={false}
        style={styles.diaporama}
      >
        {diapositives.map((diapositive, numero) => {
          const imageIndisponible = imagesEnErreur.includes(diapositive.image);
          return (
            <View key={diapositive.titre} style={[styles.page, { width: largeur }]}>
              <View style={styles.cadreImage}>
                {imageIndisponible ? (
                  <View style={styles.imageIndisponible}>
                    <IconeCantine nom={diapositive.icone} taille={76} />
                    <Text style={styles.texteImageIndisponible}>Photo indisponible — vérifie ta connexion.</Text>
                  </View>
                ) : (
                  <Image
                    accessibilityLabel={`Illustration : ${diapositive.titre}`}
                    onError={() => signalerImageIndisponible(diapositive.image)}
                    resizeMode="contain"
                    source={{ uri: diapositive.image }}
                    style={styles.image}
                  />
                )}
              </View>

              <View style={styles.texteDiapositive}>
                <Text style={styles.surtitre}>DÉCOUVRIR CANTINE · {numero + 1}/{diapositives.length}</Text>
                <Text style={styles.titre}>{diapositive.titre}</Text>
                <Text style={styles.description}>{diapositive.description}</Text>
              </View>

              <View style={styles.credit}>
                <Link href={diapositive.source} style={styles.lienCredit}>
                  Photo : {diapositive.titrePhoto} · {diapositive.auteur}
                </Link>
                <Link href={diapositive.lienLicence} style={styles.lienCredit}>
                  {diapositive.licence} · Wikimedia
                </Link>
                <Text style={styles.notePhoto}>Photo illustrative — elle ne représente pas une cantine partenaire.</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.pied}>
        <View accessibilityLabel={`Étape ${index + 1} sur ${diapositives.length}`} style={styles.points}>
          {diapositives.map((diapositive, numero) => (
            <View key={diapositive.titre} style={[styles.point, index === numero && styles.pointActif]} />
          ))}
        </View>
        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        <Bouton
          chargement={enCours}
          onPress={avancer}
          titre={index === diapositives.length - 1 ? "Commencer" : "Suivant"}
        />
      </View>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  entete: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 22, paddingVertical: 8 },
  marque: { alignItems: "center", flexDirection: "row", gap: 8 },
  nomMarque: { color: couleurs.encre, fontSize: 18, fontWeight: "900" },
  lienPasser: { color: couleurs.doux, fontSize: 14, fontWeight: "700", padding: 8 },
  diaporama: { flex: 1 },
  page: { flex: 1, justifyContent: "center", paddingHorizontal: 22, paddingVertical: 12 },
  cadreImage: { backgroundColor: couleurs.surfaceDouce, borderRadius: 22, height: 245, overflow: "hidden", width: "100%" },
  image: { height: "100%", width: "100%" },
  imageIndisponible: { alignItems: "center", flex: 1, gap: 12, justifyContent: "center", padding: 22 },
  texteImageIndisponible: { color: couleurs.doux, fontSize: 12, textAlign: "center" },
  texteDiapositive: { gap: 11, paddingTop: 24 },
  surtitre: { color: couleurs.safran, fontSize: 11, fontWeight: "900", letterSpacing: 0.8 },
  titre: { color: couleurs.encre, fontSize: 26, fontWeight: "900", lineHeight: 32 },
  description: { color: couleurs.doux, fontSize: 15, lineHeight: 23 },
  credit: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 14 },
  lienCredit: { color: couleurs.doux, fontSize: 10, textDecorationLine: "underline" },
  notePhoto: { color: couleurs.doux, fontSize: 10, width: "100%" },
  pied: { gap: 14, paddingBottom: 10, paddingHorizontal: 22, paddingTop: 10 },
  points: { alignItems: "center", flexDirection: "row", gap: 7, justifyContent: "center" },
  point: { backgroundColor: couleurs.bord, borderRadius: 4, height: 7, width: 7 },
  pointActif: { backgroundColor: couleurs.safran, width: 22 }
});
