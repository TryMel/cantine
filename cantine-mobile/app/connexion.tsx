import { Link, Redirect, useRouter } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { Bouton } from "@/composants/Bouton";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { connecterCantine, connecterEtudiant } from "@/services/serviceAuth";
import type { Jetons } from "@/types";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

type ModeConnexion = "ETUDIANT" | "CANTINE";

export default function ConnexionMobile() {
  const styles = utiliserStylesThematisees(stylesBase);
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);
  const [mode, definirMode] = useState<ModeConnexion>("ETUDIANT");
  const [matricule, definirMatricule] = useState("");
  const [identifiantCantine, definirIdentifiantCantine] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  if (utilisateur?.role === "ETUDIANT") return <Redirect href="/(etudiant)" />;
  if (utilisateur?.role === "DAME_CANTINE") return <Redirect href="/(cantine)" />;

  async function soumettre(): Promise<void> {
    definirErreur("");
    if (mode === "ETUDIANT" && !matricule.trim()) {
      definirErreur("Renseignez votre matricule étudiant.");
      return;
    }
    if (mode === "CANTINE" && !identifiantCantine.trim()) {
      definirErreur("Renseignez votre matricule cantine.");
      return;
    }
    definirEnCours(true);
    try {
      let jetons: Jetons;
      if (mode === "ETUDIANT") {
        jetons = await connecterEtudiant({
          matricule_etudiant: matricule.trim().toUpperCase()
        });
      } else {
        jetons = await connecterCantine(identifiantCantine);
      }
      await connecter(jetons);
      await routeur.replace(
        jetons.utilisateur.role === "ETUDIANT" ? "/(etudiant)" : "/(cantine)"
      );
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  return (
    <SafeAreaView style={stylesCommuns.ecran}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
          <Apparition>
            <View>
              <Text style={styles.nomMarque}>Cantine</Text>
            </View>
            <Text style={stylesCommuns.titre}>Connexion</Text>
          </Apparition>

          <Apparition delai={80}>
            <View style={styles.choix}>
              {(["ETUDIANT", "CANTINE"] as const).map((val) => {
                const actif = mode === val;
                return (
                  <Pressable
                    accessibilityRole="button"
                    key={val}
                    onPress={() => { definirMode(val); definirErreur(""); }}
                    style={[styles.onglet, actif && styles.ongletActif]}
                  >
                    <IconeCantine nom={val === "ETUDIANT" ? "etudiant" : "cuisiniere"} opacite={actif ? 1 : 0.6} taille={18} />
                    <Text style={[styles.texteOnglet, actif && styles.texteOngletActif]}>
                      {val === "ETUDIANT" ? "Étudiant" : "Cantine"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Apparition>

          <Apparition delai={140} style={styles.formulaire}>
            {mode === "ETUDIANT" ? (
              <View>
                <Text style={stylesCommuns.label}>Matricule étudiant (5 caractères)</Text>
                <TextInput autoCapitalize="characters" maxLength={5} onChangeText={definirMatricule} placeholder="Ex : AK482" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={matricule} />
              </View>
            ) : (
              <View>
                <Text style={stylesCommuns.label}>Matricule cantine</Text>
                <TextInput autoCapitalize="characters" onChangeText={definirIdentifiantCantine} placeholder="Ex : CANT-2026-AB12CD34" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={identifiantCantine} />
              </View>
            )}

            {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}

            <Bouton chargement={enCours} onPress={() => void soumettre()} titre="Se connecter" />
          </Apparition>

          <Apparition delai={200}>
            <View style={styles.bas}>
              <Text style={styles.texteBas}>Pas encore de compte ?</Text>
              <Link href={{ pathname: "/inscription", params: { role: mode === "CANTINE" ? "cantine" : "etudiant" } }} style={styles.lien}>
                {mode === "CANTINE" ? "Ouvrir ma cantine →" : "Créer un compte étudiant →"}
              </Link>
            </View>
          </Apparition>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: { gap: 22, paddingHorizontal: 22, paddingTop: 28, paddingBottom: 40 },
  nomMarque: { color: couleurs.encre, fontSize: 20, fontWeight: "800" },
  choix: { backgroundColor: couleurs.surfaceDouce, borderRadius: 14, flexDirection: "row", gap: 6, padding: 5 },
  onglet: { alignItems: "center", borderRadius: 10, flex: 1, flexDirection: "row", gap: 7, justifyContent: "center", paddingVertical: 11 },
  ongletActif: { backgroundColor: couleurs.surface, elevation: 1, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  texteOnglet: { color: couleurs.doux, fontSize: 14, fontWeight: "700" },
  texteOngletActif: { color: couleurs.encre },
  formulaire: { gap: 14 },
  bas: { borderTopColor: couleurs.bord, borderTopWidth: 1, gap: 6, paddingTop: 18 },
  texteBas: { color: couleurs.doux, fontSize: 14 },
  lien: { color: couleurs.safran, fontSize: 15, fontWeight: "800" }
});
