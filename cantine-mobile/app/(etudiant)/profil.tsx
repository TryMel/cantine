import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";

import { Bouton } from "@/composants/Bouton";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { verifierEtAppliquerOta } from "@/utilitaires/miseAJourOta";
import { couleurs, stylesCommuns } from "@/utilitaires/theme";

export default function ProfilEtudiant() {
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const deconnecter = utiliserMagasinAuth((etat) => etat.deconnecter);
  const [verificationEnCours, definirVerificationEnCours] = useState(false);
  const [deconnexionEnCours, definirDeconnexionEnCours] = useState(false);
  const version = Constants.expoConfig?.version ?? "Inconnue";

  async function verifierMiseAJour(): Promise<void> {
    definirVerificationEnCours(true);
    try {
      await verifierEtAppliquerOta(false);
    } catch (cause) {
      Alert.alert("Mise à jour", messageErreur(cause));
    } finally {
      definirVerificationEnCours(false);
    }
  }

  async function quitter(): Promise<void> {
    definirDeconnexionEnCours(true);
    try {
      await deconnecter();
      await routeur.replace("/connexion");
    } catch (cause) {
      Alert.alert("Déconnexion", messageErreur(cause));
    } finally {
      definirDeconnexionEnCours(false);
    }
  }

  return (
    <View style={[stylesCommuns.ecran, styles.contenu]}>
      <Text style={stylesCommuns.titre}>Profil</Text>
      <View style={stylesCommuns.carte}>
        <Text style={styles.libelle}>Nom</Text>
        <Text style={styles.valeur}>{utilisateur?.nom_complet ?? "—"}</Text>
        <Text style={styles.libelle}>Matricule</Text>
        <Text style={styles.valeur}>{utilisateur?.matricule_etudiant ?? "Non renseigné"}</Text>
        <Text style={styles.libelle}>Version de l'application</Text>
        <Text style={styles.valeur}>{version}</Text>
      </View>
      <Bouton
        chargement={verificationEnCours}
        onPress={() => void verifierMiseAJour()}
        titre="Vérifier la mise à jour OTA"
        variante="secondaire"
      />
      <Bouton
        chargement={deconnexionEnCours}
        onPress={() => void quitter()}
        titre="Déconnexion"
        variante="danger"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenu: {
    gap: 16,
    padding: 18,
    paddingTop: 28
  },
  libelle: {
    color: couleurs.doux,
    fontSize: 13
  },
  valeur: {
    color: couleurs.encre,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 6
  }
});
