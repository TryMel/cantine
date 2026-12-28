import * as ImagePicker from "expo-image-picker";
import { Link, Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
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
import { LogoCantine } from "@/composants/LogoCantine";
import { SelectionUniversite } from "@/composants/SelectionUniversite";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import {
  connecterEtudiant,
  inscrireCantine,
  inscrireEtudiant,
  lireUniversitesEnCache,
  listerUniversites,
  televerserPhotoProfil
} from "@/services/serviceAuth";
import type { CampusPublic, UniversitePublic } from "@/services/serviceAuth";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

type RoleInscription = "etudiant" | "cantine";

export default function InscriptionMobile() {
  const styles = utiliserStylesThematisees(stylesBase);
  const routeur = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const connecter = utiliserMagasinAuth((etat) => etat.connecter);
  const mettreAJourUtilisateur = utiliserMagasinAuth((etat) => etat.mettreAJourUtilisateur);

  const [role, definirRole] = useState<RoleInscription>(params.role === "cantine" ? "cantine" : "etudiant");
  const [nom, definirNom] = useState("");
  const [email, definirEmail] = useState("");
  const [telephone, definirTelephone] = useState("");
  const [universiteId, definirUniversiteId] = useState<number | null>(null);
  const [campusId, definirCampusId] = useState<number | null>(null);
  const [universites, definirUniversites] = useState<UniversitePublic[]>([]);
  const [chargementUniversites, definirChargementUniversites] = useState(false);
  const [erreurUniversites, definirErreurUniversites] = useState("");
  const [codeCantine, definirCodeCantine] = useState("");
  const [codeParrain, definirCodeParrain] = useState("");
  const [nomCantine, definirNomCantine] = useState("");
  const [photoUri, definirPhotoUri] = useState<string | null>(null);
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);

  async function chargerUniversites(): Promise<void> {
    definirChargementUniversites(true);
    try {
      definirUniversites(await listerUniversites());
      definirErreurUniversites("");
    } catch (cause) {
      try {
        const cache = await lireUniversitesEnCache();
        definirUniversites(cache);
        definirErreurUniversites(
          cache.length
            ? `${messageErreur(cause)} Liste en cache affichée; réessayez pour actualiser.`
            : messageErreur(cause)
        );
      } catch (erreurCache) {
        definirErreurUniversites(`${messageErreur(cause)} ${messageErreur(erreurCache)}`);
      }
    } finally {
      definirChargementUniversites(false);
    }
  }

  useEffect(() => {
    void chargerUniversites();
  }, []);

  if (utilisateur?.role === "ETUDIANT") return <Redirect href="/(etudiant)" />;
  if (utilisateur?.role === "DAME_CANTINE") return <Redirect href="/(cantine)" />;

  async function choisirPhoto() {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Accès aux photos", "Autorisez l’accès aux photos pour choisir une image.");
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
      if (!res.canceled && res.assets[0]) definirPhotoUri(res.assets[0].uri);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function soumettre(): Promise<void> {
    definirErreur("");
    definirEnCours(true);
    try {
      if (role === "cantine") {
        if (!nomCantine.trim() || !codeCantine.trim() || !nom.trim() || !telephone.trim() || universiteId === null) {
          definirErreur("Renseignez le nom de la cantine, le code marchand, votre nom, le téléphone et l’université.");
          return;
        }
        const jetons = await inscrireCantine({
          id_universite: universiteId,
          id_campus: campusId,
          nom_cantine: nomCantine.trim(),
          code_cantine: codeCantine.trim().toUpperCase(),
          nom_complet: nom.trim(),
          telephone: telephone.trim(),
          email: email.trim().toLowerCase() || null
        });
        const matriculeAttribue = jetons.utilisateur.identifiant_unique;
        if (!matriculeAttribue) {
          throw new Error("Le serveur n’a pas attribué de matricule à votre cantine.");
        }
        await new Promise<void>((resolve) => {
          Alert.alert(
            "Votre matricule cantine",
            `Notez ce code pour vos prochaines connexions : ${matriculeAttribue}`,
            [{ text: "Continuer", onPress: () => resolve() }],
            { cancelable: false }
          );
        });
        await connecter(jetons);
        await routeur.replace("/(cantine)");
      } else {
        if (!nom.trim() || universiteId === null) {
          definirErreur("Indiquez votre nom et sélectionnez votre université.");
          return;
        }
        const donnees = {
          nom_complet: nom.trim(),
          email: email.trim().toLowerCase() || null,
          telephone: telephone.trim() || null,
          id_universite: universiteId,
          id_campus: campusId,
          code_parrainage_utilise: codeParrain.trim().toUpperCase() || null,
        };
        const compte = await inscrireEtudiant(donnees);
        const matriculeAttribue = compte.matricule_etudiant;
        if (!matriculeAttribue) {
          throw new Error("Le serveur n’a pas attribué de matricule à votre compte.");
        }
        await new Promise<void>((resolve) => {
          Alert.alert(
            "Votre matricule étudiant",
            `Notez ce code pour vos prochaines connexions : ${matriculeAttribue}`,
            [{ text: "Continuer", onPress: () => resolve() }],
            { cancelable: false }
          );
        });
        const jetons = await connecterEtudiant({
          matricule_etudiant: matriculeAttribue
        });
        await connecter(jetons);
        if (photoUri) {
          const urlPhoto = await televerserPhotoProfil(photoUri);
          await mettreAJourUtilisateur({ ...jetons.utilisateur, photo_url: urlPhoto });
        }
        await routeur.replace("/(etudiant)");
      }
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
            <View style={styles.haut}>
              <View style={styles.marque}>
                <LogoCantine taille={34} />
                <Text style={styles.nomMarque}>Cantine</Text>
              </View>
              <Link href="/connexion" style={styles.lienHaut}>Connexion</Link>
            </View>
            <Text style={stylesCommuns.titre}>
              {role === "cantine" ? "Ouvrir ma cantine" : "Inscription étudiant"}
            </Text>
          </Apparition>

          <Apparition delai={60}>
            <View style={styles.choix}>
              {(["etudiant", "cantine"] as const).map((val) => {
                const actif = role === val;
                return (
                  <Pressable key={val} onPress={() => { definirRole(val); definirErreur(""); }} style={[styles.onglet, actif && styles.ongletActif]}>
                    <IconeCantine nom={val === "etudiant" ? "etudiant" : "cuisiniere"} opacite={actif ? 1 : 0.6} taille={18} />
                    <Text style={[styles.texteOnglet, actif && styles.texteOngletActif]}>
                      {val === "etudiant" ? "Étudiant" : "Cantine"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Apparition>

          <Apparition delai={120} style={styles.formulaire}>
            {role === "etudiant" ? (
              <>
                <Pressable onPress={() => void choisirPhoto()} style={styles.zonePhoto}>
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={styles.apercu} />
                  ) : (
                    <View style={styles.cerclePhoto}><IconeCantine nom="photo" taille={24} /></View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.titrePhoto}>{photoUri ? "Photo ajoutée" : "Ajouter une photo"}</Text>
                    <Text style={styles.sousPhoto}>Optionnel — utile au comptoir</Text>
                  </View>
                </Pressable>
                <View><Text style={stylesCommuns.label}>Nom complet</Text><TextInput onChangeText={definirNom} placeholder="Ex : Awa Koné" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={nom} /></View>
                <View><Text style={stylesCommuns.label}>Adresse e-mail (optionnelle)</Text><TextInput autoCapitalize="none" keyboardType="email-address" onChangeText={definirEmail} placeholder="nom@exemple.com" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={email} /></View>
                <View><Text style={stylesCommuns.label}>Numéro</Text><TextInput keyboardType="phone-pad" onChangeText={definirTelephone} placeholder="07 00 00 00 00" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={telephone} /></View>
                <SelectionUniversite
                  campusId={campusId}
                  chargement={chargementUniversites}
                  erreur={erreurUniversites}
                  onChoisir={(universite: UniversitePublic, campus: CampusPublic | null) => {
                    definirUniversiteId(universite.id_universite);
                    definirCampusId(campus?.id_campus ?? null);
                  }}
                  universiteId={universiteId}
                  universites={universites}
                />
                <View><Text style={stylesCommuns.label}>Code parrainage (optionnel, +100 FCFA)</Text><TextInput autoCapitalize="characters" onChangeText={definirCodeParrain} placeholder="PAR-XXXXX" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={codeParrain} /></View>
              </>
            ) : (
              <>
                <View><Text style={stylesCommuns.label}>Nom de la cantine</Text><TextInput onChangeText={definirNomCantine} placeholder="Ex : Cantine Chez Tantie Awa" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={nomCantine} /></View>
                <View><Text style={stylesCommuns.label}>Code cantine marchand</Text><TextInput autoCapitalize="characters" onChangeText={definirCodeCantine} placeholder="Ex : SOLEIL1" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={codeCantine} /></View>
                <View><Text style={stylesCommuns.label}>Nom complet du responsable</Text><TextInput onChangeText={definirNom} placeholder="Ex : Maman Aïcha" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={nom} /></View>
                <View><Text style={stylesCommuns.label}>Adresse e-mail</Text><TextInput autoCapitalize="none" keyboardType="email-address" onChangeText={definirEmail} placeholder="nom@exemple.com" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={email} /></View>
                <View><Text style={stylesCommuns.label}>Numéro de téléphone</Text><TextInput keyboardType="phone-pad" onChangeText={definirTelephone} placeholder="07 00 00 00 00" placeholderTextColor="#A1A1AA" style={stylesCommuns.champ} value={telephone} /></View>
                <SelectionUniversite
                  campusId={campusId}
                  chargement={chargementUniversites}
                  erreur={erreurUniversites}
                  onChoisir={(universite: UniversitePublic, campus: CampusPublic | null) => {
                    definirUniversiteId(universite.id_universite);
                    definirCampusId(campus?.id_campus ?? null);
                  }}
                  universiteId={universiteId}
                  universites={universites}
                />
              </>
            )}

            {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
            <Bouton chargement={enCours} onPress={() => void soumettre()} titre={role === "cantine" ? "Créer ma cantine" : "Créer mon compte"} />
          </Apparition>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: { gap: 18, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 42 },
  haut: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 14 },
  marque: { alignItems: "center", flexDirection: "row", gap: 8 },
  nomMarque: { color: couleurs.encre, fontSize: 18, fontWeight: "800" },
  lienHaut: { color: couleurs.safran, fontSize: 14, fontWeight: "700" },
  choix: { backgroundColor: couleurs.surfaceDouce, borderRadius: 14, flexDirection: "row", gap: 6, padding: 5 },
  onglet: { alignItems: "center", borderRadius: 10, flex: 1, flexDirection: "row", gap: 7, justifyContent: "center", paddingVertical: 11 },
  ongletActif: { backgroundColor: couleurs.surface, elevation: 1, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  texteOnglet: { color: couleurs.doux, fontSize: 14, fontWeight: "700" },
  texteOngletActif: { color: couleurs.encre },
  formulaire: { gap: 13 },
  selecteurUniversite: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 14, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", minHeight: 52, paddingHorizontal: 15 },
  placeholderUniversite: { color: "#A1A1AA", fontSize: 15 },
  texteUniversite: { color: couleurs.encre, fontSize: 15 },
  listeUniversites: { backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 14, borderWidth: 1, marginTop: 6, maxHeight: 220, overflow: "hidden" },
  optionUniversite: { borderBottomColor: couleurs.bord, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 15, paddingVertical: 13 },
  erreurUniversites: { alignItems: "flex-start", gap: 6, marginTop: 8 },
  messageUniversites: { color: couleurs.doux, fontSize: 12, marginTop: 6 },
  zonePhoto: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderColor: couleurs.bord, borderRadius: 14, borderWidth: 1, flexDirection: "row", gap: 12, padding: 12 },
  cerclePhoto: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 26, borderWidth: 1, height: 52, justifyContent: "center", width: 52 },
  apercu: { borderRadius: 26, height: 52, width: 52 },
  titrePhoto: { color: couleurs.encre, fontSize: 14, fontWeight: "700" },
  sousPhoto: { color: couleurs.doux, fontSize: 12 }
});
