import * as ImagePicker from "expo-image-picker";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { Bouton } from "@/composants/Bouton";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilEtudiant } from "@/composants/RetourAccueilEtudiant";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur, urlImageComplete } from "@/services/clientApi";
import {
  listerUniversites,
  modifierCompte,
  obtenirOptionsProfilEtudiant,
  obtenirProfil,
  televerserPhotoProfil
} from "@/services/serviceAuth";
import { verifierEtAppliquerOta } from "@/utilitaires/miseAJourOta";
import {
  couleurs,
  stylesCommuns,
  stylesCommunsBase,
  utiliserStylesThematisees,
  type ThemePrefere
} from "@/utilitaires/theme";
import type { OptionsProfilEtudiant } from "@/services/serviceAuth";

export default function ProfilEtudiant() {
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const mettreAJourUtilisateur = utiliserMagasinAuth((etat) => etat.mettreAJourUtilisateur);
  const deconnecter = utiliserMagasinAuth((etat) => etat.deconnecter);
  const [nom, definirNom] = useState(utilisateur?.nom_complet ?? "");
  const [email, definirEmail] = useState(utilisateur?.email ?? "");
  const [telephone, definirTelephone] = useState(utilisateur?.telephone ?? "");
  const [filiere, definirFiliere] = useState("");
  const [niveau, definirNiveau] = useState("");
  const [preferences, definirPreferences] = useState("");
  const [allergies, definirAllergies] = useState("");
  const [groupeSanguin, definirGroupeSanguin] = useState<string | null>(null);
  const [aliasRecuperation, definirAliasRecuperation] = useState<string | null>(null);
  const [optionsProfil, definirOptionsProfil] = useState<OptionsProfilEtudiant | null>(null);
  const [theme, definirTheme] = useState<ThemePrefere>("SYSTEME");
  const [notifications, definirNotifications] = useState(true);
  const [photoUrl, definirPhotoUrl] = useState(utilisateur?.photo_url ?? null);
  const [photoLocale, definirPhotoLocale] = useState<string | null>(null);
  const [sigleUniversite, definirSigleUniversite] = useState(
    utilisateur?.sigle_universite ?? ""
  );
  const [chargement, definirChargement] = useState(true);
  const [enregistrement, definirEnregistrement] = useState(false);
  const [verifOta, definirVerifOta] = useState(false);
  const [deconnexion, definirDeconnexion] = useState(false);
  const [erreur, definirErreur] = useState("");
  const [confirmation, definirConfirmation] = useState("");
  const version = Constants.expoConfig?.version ?? "1.0.0";
  const styles = utiliserStylesThematisees(stylesBase);

  async function chargerProfil(): Promise<void> {
    definirChargement(true);
    definirErreur("");
    try {
      const profil = await obtenirProfil();
      const options = await obtenirOptionsProfilEtudiant();
      definirOptionsProfil(options);
      await mettreAJourUtilisateur({
        ...profil,
        photo_url: profil.profil_etudiant?.photo_profil_url ?? profil.photo_url ?? null
      });
      definirNom(profil.nom_complet);
      definirEmail(profil.email);
      definirTelephone(profil.telephone ?? "");
      definirPhotoUrl(
        profil.profil_etudiant?.photo_profil_url ?? profil.photo_url ?? null
      );
      definirPhotoLocale(null);
      definirFiliere(profil.profil_etudiant?.filiere ?? "");
      definirNiveau(profil.profil_etudiant?.niveau ?? "");
      definirPreferences(profil.profil_etudiant?.preferences_alimentaires ?? "");
      definirAllergies(profil.profil_etudiant?.allergies ?? "");
      definirGroupeSanguin(profil.profil_etudiant?.groupe_sanguin ?? null);
      definirAliasRecuperation(profil.profil_etudiant?.alias_recuperation ?? null);
      definirTheme(profil.profil_etudiant?.theme_prefere ?? "CLAIR");
      definirNotifications(profil.profil_etudiant?.notifications_actives ?? true);
      if (profil.sigle_universite) {
        definirSigleUniversite(profil.sigle_universite);
      } else if (profil.id_universite ?? profil.universite_id) {
        const universites = await listerUniversites();
        const universite = universites.find(
          (item) => item.id_universite === (profil.id_universite ?? profil.universite_id)
        );
        definirSigleUniversite(universite?.sigle ?? "");
      }
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
    }
  }

  useEffect(() => {
    void chargerProfil();
  }, []);

  async function choisirPhoto(): Promise<void> {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Accès aux photos", "Autorisez l’accès aux photos pour choisir une image.");
        return;
      }
      const resultat = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.75
      });
      if (!resultat.canceled && resultat.assets[0]) {
        definirPhotoLocale(resultat.assets[0].uri);
        definirErreur("");
      }
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function enregistrerProfil(): Promise<void> {
    if (nom.trim().length < 2 || !email.trim()) {
      definirErreur("Renseignez votre nom complet et votre adresse e-mail.");
      return;
    }
    definirErreur("");
    definirConfirmation("");
    definirEnregistrement(true);
    try {
      let photo = photoUrl;
      if (photoLocale) photo = await televerserPhotoProfil(photoLocale);
      const profil = await modifierCompte({
        nom_complet: nom.trim(),
        email: email.trim().toLowerCase(),
        telephone: telephone.trim() || null,
        profil_etudiant: {
          photo_profil_url: photo,
          filiere: filiere.trim() || null,
          niveau: niveau.trim() || null,
          preferences_alimentaires: preferences.trim() || null,
          allergies: allergies.trim() || null,
          groupe_sanguin: groupeSanguin,
          alias_recuperation: aliasRecuperation,
          theme_prefere: theme,
          notifications_actives: notifications
        }
      });
      const compteMisAJour = { ...profil, photo_url: photo };
      await mettreAJourUtilisateur(compteMisAJour);
      definirPhotoUrl(photo);
      definirPhotoLocale(null);
      definirConfirmation("Votre profil a été mis à jour.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnregistrement(false);
    }
  }

  async function verifierMaj(): Promise<void> {
    definirVerifOta(true);
    try {
      await verifierEtAppliquerOta(false);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirVerifOta(false);
    }
  }

  async function quitter(): Promise<void> {
    definirDeconnexion(true);
    try {
      await deconnecter();
      await routeur.replace("/connexion");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirDeconnexion(false);
    }
  }

  const uriPhoto = photoLocale ?? urlImageComplete(photoUrl);

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
        <Apparition>
          <View style={styles.entete}>
            <RetourAccueilEtudiant />
            <IconeCantine nom="profil" taille={28} />
            <Text numberOfLines={1} style={[stylesCommuns.titre, styles.titreEntete]}>Mon compte</Text>
            <Pressable
              accessibilityLabel="Ouvrir les notifications"
              accessibilityRole="button"
              onPress={() => routeur.push("/(etudiant)/notifications")}
              style={styles.boutonNotification}
            >
              <IconeCantine nom="cloche" taille={19} />
            </Pressable>
          </View>
        </Apparition>

        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        {confirmation ? <Text style={styles.succes}>{confirmation}</Text> : null}

        <Apparition delai={60}>
          <View style={stylesCommuns.carte}>
            <Pressable accessibilityRole="button" onPress={() => void choisirPhoto()} style={styles.zonePhoto}>
              {uriPhoto ? (
                <Image accessibilityLabel="Photo de profil" source={{ uri: uriPhoto }} style={styles.photo} />
              ) : (
                <View style={styles.photoVide}><IconeCantine nom="profil" taille={30} /></View>
              )}
              <Text style={styles.lienPhoto}>Modifier la photo</Text>
            </Pressable>
            <View style={styles.identifiant}>
              <Text style={styles.badge}>{utilisateur?.identifiant_unique ?? utilisateur?.matricule_etudiant ?? "Étudiant"}</Text>
              <Text style={styles.badge}>{utilisateur?.matricule_etudiant ?? "Matricule non renseigné"}</Text>
            </View>
            {chargement ? (
              <Text style={stylesCommuns.sousTitre}>Chargement du profil…</Text>
            ) : (
              <>
                <View><Text style={stylesCommuns.label}>Nom complet</Text><Text style={styles.valeurLecture}>{nom || "Non renseigné"}</Text></View>
                <View><Text style={stylesCommuns.label}>Adresse e-mail</Text><Text style={styles.valeurLecture}>{email || "Non renseignée"}</Text></View>
                <View><Text style={stylesCommuns.label}>Téléphone</Text><TextInput keyboardType="phone-pad" onChangeText={definirTelephone} style={stylesCommuns.champ} value={telephone} /></View>
                <View><Text style={stylesCommuns.label}>Université</Text><Text style={styles.valeurLecture}>{sigleUniversite || "Non renseignée"}</Text></View>
                <Text style={styles.noteIdentite}>Le nom, l’adresse e-mail, le matricule et l’université sont protégés. Pour demander une correction, contactez l’administration.</Text>
                <SelecteurUnique
                  label="Niveau d’étude"
                  options={optionsProfil?.niveaux ?? []}
                  valeur={niveau}
                  placeholder="Choisir un niveau"
                  onChange={(valeur) => {
                    definirNiveau(valeur);
                    const filieres = optionsProfil?.filieres_par_niveau[valeur] ?? [];
                    if (!filieres.includes(filiere)) definirFiliere("");
                  }}
                />
                <SelecteurUnique
                  label="Filière"
                  options={[...new Set([...(optionsProfil?.filieres_par_niveau[niveau] ?? []), ...(filiere ? [filiere] : [])])]}
                  valeur={filiere}
                  placeholder={niveau ? "Choisir une filière" : "Choisir d’abord un niveau"}
                  onChange={definirFiliere}
                  bloque={!niveau}
                />
                <SelecteurMultiple
                  label="Préférences alimentaires"
                  options={optionsProfil?.preferences_alimentaires ?? []}
                  valeur={preferences}
                  onChange={definirPreferences}
                />
                <SelecteurMultiple
                  label="Allergies alimentaires"
                  options={optionsProfil?.allergies ?? []}
                  valeur={allergies}
                  onChange={definirAllergies}
                />
                <SelecteurUnique
                  label="Groupe sanguin (facultatif)"
                  options={optionsProfil?.groupes_sanguins ?? []}
                  valeur={groupeSanguin ?? ""}
                  placeholder="Non renseigné"
                  onChange={(valeur) => definirGroupeSanguin(valeur || null)}
                />
                <View style={styles.ligneCommutateur}>
                  <Text style={styles.texteCommutateur}>Notifications et rappels de réservation</Text>
                  <Switch onValueChange={definirNotifications} value={notifications} trackColor={{ true: couleurs.feuille }} />
                </View>
                <View>
                  <Text style={stylesCommuns.label}>Thème préféré</Text>
                  <View style={styles.choixTheme}>
                    {(["SYSTEME", "CLAIR", "SOMBRE"] as const).map((valeur) => (
                      <Pressable
                        accessibilityRole="button"
                        key={valeur}
                        onPress={() => definirTheme(valeur)}
                        style={[styles.optionTheme, theme === valeur && styles.optionThemeActive]}
                      >
                        <Text style={[styles.texteTheme, theme === valeur && styles.texteThemeActive]}>
                          {valeur === "SYSTEME" ? "Système" : valeur === "CLAIR" ? "Clair" : "Sombre"}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                <Text style={styles.libelle}>Version de l’application</Text>
                <Text style={styles.valeurLecture}>v{version}</Text>
                <Bouton chargement={enregistrement} onPress={() => void enregistrerProfil()} titre="Enregistrer le profil" />
              </>
            )}
          </View>
        </Apparition>

        <Apparition delai={180} style={styles.actions}>
          <Bouton chargement={verifOta} icone="maj" onPress={() => void verifierMaj()} titre="Vérifier les mises à jour OTA" variante="secondaire" />
          <Bouton chargement={deconnexion} icone="sortir" onPress={() => void quitter()} titre="Déconnexion" variante="danger" />
        </Apparition>
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommunsBase.contenu, paddingBottom: 110 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  titreEntete: { flex: 1, fontSize: 22 },
  boutonNotification: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 21, borderWidth: 1, height: 42, justifyContent: "center", width: 42 },
  zonePhoto: { alignItems: "center", gap: 8, paddingBottom: 6 },
  photo: { borderRadius: 40, height: 80, width: 80 },
  photoVide: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 40, height: 80, justifyContent: "center", width: 80 },
  lienPhoto: { color: couleurs.feuille, fontSize: 13, fontWeight: "700" },
  identifiant: { alignItems: "flex-start", flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badge: { backgroundColor: couleurs.surfaceDouce, borderRadius: 10, color: couleurs.encre, fontSize: 12, fontWeight: "700", paddingHorizontal: 10, paddingVertical: 7 },
  valeurLecture: { backgroundColor: couleurs.surfaceDouce, borderRadius: 12, color: couleurs.encre, fontSize: 15, padding: 14 },
  noteIdentite: { color: couleurs.doux, fontSize: 12, lineHeight: 18 },
  ligneCommutateur: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  texteCommutateur: { color: couleurs.encre, flex: 1, fontSize: 14, fontWeight: "600", paddingRight: 10 },
  choixTheme: { flexDirection: "row", gap: 7 },
  optionTheme: { alignItems: "center", borderColor: couleurs.bord, borderRadius: 10, borderWidth: 1, flex: 1, paddingVertical: 10 },
  optionThemeActive: { backgroundColor: couleurs.encre, borderColor: couleurs.encre },
  texteTheme: { color: couleurs.encre, fontSize: 12, fontWeight: "700" },
  texteThemeActive: { color: couleurs.surface },
  multiligne: { minHeight: 82, textAlignVertical: "top" },
  titreSection: { color: couleurs.encre, fontSize: 17, fontWeight: "800" },
  libelle: { color: couleurs.doux, fontSize: 12, fontWeight: "600" },
  succes: { backgroundColor: couleurs.succesFond, borderRadius: 12, color: couleurs.succes, padding: 12 },
  actions: { gap: 10 }
});

interface ProprietesSelecteur {
  label: string;
  options: string[];
  valeur: string;
  placeholder: string;
  onChange: (valeur: string) => void;
  bloque?: boolean;
}

function SelecteurUnique({
  label,
  options,
  valeur,
  placeholder,
  onChange,
  bloque = false
}: ProprietesSelecteur) {
  const [ouvert, definirOuvert] = useState(false);
  const styles = utiliserStylesThematisees(stylesSelecteurBase);
  return (
    <View style={styles.controle}>
      <Text style={stylesCommuns.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: bloque, expanded: ouvert }}
        disabled={bloque}
        onPress={() => definirOuvert(!ouvert)}
        style={styles.champSelecteur}
      >
        <Text style={valeur ? styles.valeurSelecteur : styles.placeholderSelecteur}>
          {valeur || placeholder}
        </Text>
        <Text style={styles.chevronSelecteur}>{ouvert ? "⌃" : "⌄"}</Text>
      </Pressable>
      {ouvert ? (
        <View style={styles.optionsSelecteur}>
          {options.map((option) => (
            <Pressable
              accessibilityRole="button"
              key={option}
              onPress={() => {
                onChange(option);
                definirOuvert(false);
              }}
              style={styles.optionSelecteur}
            >
              <Text style={styles.valeurSelecteur}>{option}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

interface ProprietesSelecteurMultiple {
  label: string;
  options: string[];
  valeur: string;
  onChange: (valeur: string) => void;
}

function SelecteurMultiple({
  label,
  options,
  valeur,
  onChange
}: ProprietesSelecteurMultiple) {
  const [ouvert, definirOuvert] = useState(false);
  const styles = utiliserStylesThematisees(stylesSelecteurBase);
  const selection = valeur.split(",").map((item) => item.trim()).filter(Boolean);
  return (
    <View style={styles.controle}>
      <Text style={stylesCommuns.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: ouvert }}
        onPress={() => definirOuvert(!ouvert)}
        style={styles.champSelecteur}
      >
        <Text style={selection.length ? styles.valeurSelecteur : styles.placeholderSelecteur}>
          {selection.length ? selection.join(", ") : "Sélectionner"}
        </Text>
        <Text style={styles.chevronSelecteur}>{ouvert ? "⌃" : "⌄"}</Text>
      </Pressable>
      {ouvert ? (
        <View style={styles.optionsSelecteur}>
          {options.map((option) => {
            const selectionne = selection.includes(option);
            return (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selectionne }}
                key={option}
                onPress={() => {
                  const prochaine = selectionne
                    ? selection.filter((item) => item !== option)
                    : [...selection, option];
                  onChange(prochaine.join(", "));
                }}
                style={styles.optionSelecteur}
              >
                <Text style={styles.valeurSelecteur}>{selectionne ? "✓  " : "○  "}{option}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const stylesSelecteurBase = StyleSheet.create({
  controle: { gap: 6 },
  champSelecteur: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderColor: couleurs.bord, borderRadius: 12, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", minHeight: 50, paddingHorizontal: 14, paddingVertical: 10 },
  valeurSelecteur: { color: couleurs.encre, flex: 1, fontSize: 14, fontWeight: "600" },
  placeholderSelecteur: { color: couleurs.doux, flex: 1, fontSize: 14 },
  chevronSelecteur: { color: couleurs.doux, fontSize: 18, fontWeight: "800", paddingLeft: 8 },
  optionsSelecteur: { backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 12, borderWidth: 1, maxHeight: 220, overflow: "scroll" },
  optionSelecteur: { borderBottomColor: couleurs.bord, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 44, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 10 }
});
