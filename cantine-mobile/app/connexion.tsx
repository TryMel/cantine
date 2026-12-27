import { Link, Redirect, useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { Bouton } from "@/composants/Bouton";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import {
  connecterCantine,
  connecterEtudiant
} from "@/services/serviceAuth";
import type { Jetons } from "@/types";
import { couleurs, stylesCommuns } from "@/utilitaires/theme";

type ModeConnexion = "ETUDIANT" | "CANTINE";

export default function ConnexionMobile() {
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);
  const [mode, definirMode] = useState<ModeConnexion>("ETUDIANT");
  const [matricule, definirMatricule] = useState("");
  const [codeCantine, definirCodeCantine] = useState("");
  const [identifiantCantine, definirIdentifiantCantine] = useState("");
  const [motDePasse, definirMotDePasse] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  if (utilisateur?.role === "ETUDIANT") {
    return <Redirect href="/(etudiant)/menu" />;
  }
  if (utilisateur?.role === "DAME_CANTINE") {
    return <Redirect href="/(cantine)/validation" />;
  }

  async function soumettre(): Promise<void> {
    definirErreur("");
    definirEnCours(true);
    try {
      let jetons: Jetons;
      if (mode === "ETUDIANT") {
        if (!matricule.trim() || !codeCantine.trim()) {
          definirErreur("Saisissez votre matricule et le code de votre cantine.");
          return;
        }
        jetons = await connecterEtudiant({
          matricule_etudiant: matricule.trim(),
          code_cantine: codeCantine.trim().toUpperCase(),
          mot_de_passe: motDePasse
        });
      } else {
        jetons = await connecterCantine(identifiantCantine, motDePasse);
      }

      if (jetons.utilisateur.role === "ADMIN") {
        Alert.alert(
          "Espace web uniquement",
          "Le compte administrateur doit être utilisé depuis l'application web."
        );
        return;
      }

      await connecter(jetons);
      await routeur.replace(
        jetons.utilisateur.role === "ETUDIANT"
          ? "/(etudiant)/menu"
          : "/(cantine)/validation"
      );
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
        <Text style={stylesCommuns.titre}>Connexion</Text>
        <Text style={stylesCommuns.sousTitre}>
          Accédez à votre menu, vos tickets ou votre espace cantine.
        </Text>

        <View style={styles.choix}>
          {(["ETUDIANT", "CANTINE"] as const).map((valeur) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: mode === valeur }}
              key={valeur}
              onPress={() => {
                definirMode(valeur);
                definirErreur("");
              }}
              style={[styles.onglet, mode === valeur && styles.ongletActif]}
            >
              <Text style={[styles.texteOnglet, mode === valeur && styles.texteOngletActif]}>
                {valeur === "ETUDIANT" ? "🎓 Étudiant" : "👩‍🍳 Cantine"}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.formulaire}>
          {mode === "ETUDIANT" ? (
            <>
              <TextInput
                accessibilityLabel="Matricule étudiant"
                autoCapitalize="characters"
                autoComplete="username"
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
            </>
          ) : (
            <TextInput
              accessibilityLabel="E-mail ou code marchand"
              autoCapitalize="none"
              autoComplete="username"
              onChangeText={definirIdentifiantCantine}
              placeholder="E-mail ou code marchand"
              style={stylesCommuns.champ}
              value={identifiantCantine}
            />
          )}
          <TextInput
            accessibilityLabel="Mot de passe"
            autoCapitalize="none"
            autoComplete="password"
            onChangeText={definirMotDePasse}
            placeholder="Mot de passe"
            secureTextEntry
            style={stylesCommuns.champ}
            value={motDePasse}
          />
          {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
          <Bouton
            chargement={enCours}
            onPress={() => void soumettre()}
            titre="Se connecter"
          />
        </View>

        {mode === "ETUDIANT" ? (
          <Text style={styles.inscription}>
            Pas encore de compte ?{" "}
            <Link href="/inscription" style={styles.lien}>Créer un compte étudiant</Link>
          </Text>
        ) : null}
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
    fontWeight: "800",
    marginBottom: 8
  },
  choix: {
    backgroundColor: "#EEE9E0",
    borderRadius: 14,
    flexDirection: "row",
    gap: 6,
    padding: 5
  },
  onglet: {
    alignItems: "center",
    borderRadius: 10,
    flex: 1,
    paddingVertical: 11
  },
  ongletActif: {
    backgroundColor: couleurs.surface
  },
  texteOnglet: {
    color: couleurs.doux,
    fontSize: 13,
    fontWeight: "700"
  },
  texteOngletActif: {
    color: couleurs.encre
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
