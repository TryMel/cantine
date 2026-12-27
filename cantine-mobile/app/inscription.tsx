import { Link, Redirect, useRouter } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { Bouton } from "@/composants/Bouton";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { connecterEtudiant, inscrireEtudiant } from "@/services/serviceAuth";
import { couleurs, stylesCommuns } from "@/utilitaires/theme";

export default function InscriptionMobile() {
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);
  const [nom, definirNom] = useState("");
  const [matricule, definirMatricule] = useState("");
  const [codeCantine, definirCodeCantine] = useState("");
  const [motDePasse, definirMotDePasse] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  if (utilisateur?.role === "ETUDIANT") {
    return <Redirect href="/(etudiant)/menu" />;
  }

  async function soumettre(): Promise<void> {
    definirErreur("");
    definirEnCours(true);
    try {
      const donnees = {
        nom_complet: nom.trim(),
        matricule_etudiant: matricule.trim().toUpperCase(),
        code_cantine: codeCantine.trim().toUpperCase(),
        mot_de_passe: motDePasse
      };
      await inscrireEtudiant(donnees);
      const jetons = await connecterEtudiant({
        matricule_etudiant: donnees.matricule_etudiant,
        code_cantine: donnees.code_cantine,
        mot_de_passe: donnees.mot_de_passe
      });
      if (jetons.utilisateur.role !== "ETUDIANT") {
        throw new Error("Ce compte ne possède pas le rôle étudiant.");
      }
      await connecter(jetons);
      await routeur.replace("/(etudiant)/menu");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={stylesCommuns.ecran}
    >
      <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>🍲 Cantine</Text>
        <Text style={stylesCommuns.titre}>Créer un compte étudiant</Text>
        <Text style={stylesCommuns.sousTitre}>
          Renseignez vos informations pour réserver vos repas.
        </Text>
        <View style={styles.formulaire}>
          <TextInput
            accessibilityLabel="Nom complet"
            autoComplete="name"
            onChangeText={definirNom}
            placeholder="Nom complet"
            style={stylesCommuns.champ}
            value={nom}
          />
          <TextInput
            accessibilityLabel="Matricule étudiant"
            autoCapitalize="characters"
            onChangeText={definirMatricule}
            placeholder="Matricule étudiant"
            style={stylesCommuns.champ}
            value={matricule}
          />
          <TextInput
            accessibilityLabel="Code de la cantine"
            autoCapitalize="characters"
            onChangeText={definirCodeCantine}
            placeholder="Code de la cantine"
            style={stylesCommuns.champ}
            value={codeCantine}
          />
          <TextInput
            accessibilityLabel="Mot de passe"
            autoCapitalize="none"
            onChangeText={definirMotDePasse}
            placeholder="Mot de passe (6 caractères minimum)"
            secureTextEntry
            style={stylesCommuns.champ}
            value={motDePasse}
          />
          {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
          <Bouton
            chargement={enCours}
            onPress={() => void soumettre()}
            titre="Créer et se connecter"
          />
        </View>
        <Text style={styles.inscription}>
          Déjà inscrit ?{" "}
          <Link href="/connexion" style={styles.lien}>Se connecter</Link>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  contenu: {
    flexGrow: 1,
    gap: 14,
    justifyContent: "center",
    padding: 22
  },
  logo: {
    color: couleurs.feuille,
    fontSize: 18,
    fontWeight: "800"
  },
  formulaire: {
    gap: 12
  },
  inscription: {
    color: couleurs.doux,
    textAlign: "center"
  },
  lien: {
    color: couleurs.feuille,
    fontWeight: "700"
  }
});
