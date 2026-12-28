import * as ImagePicker from "expo-image-picker";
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
import { RetourAccueilCantine } from "@/composants/RetourAccueilCantine";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur, urlImageComplete } from "@/services/clientApi";
import {
  listerUniversites,
  modifierCompte,
  obtenirProfil,
  televerserPhotoProfil
} from "@/services/serviceAuth";
import type { CompteMoi } from "@/services/serviceAuth";
import { verifierEtAppliquerOta } from "@/utilitaires/miseAJourOta";
import { couleurs, stylesCommuns, stylesCommunsBase, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function CompteCantine() {
  const styles = utiliserStylesThematisees(stylesBase);
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const mettreAJourUtilisateur = utiliserMagasinAuth((etat) => etat.mettreAJourUtilisateur);
  const deconnecter = utiliserMagasinAuth((etat) => etat.deconnecter);
  const [nom, definirNom] = useState(utilisateur?.nom_complet ?? "");
  const [email, definirEmail] = useState(utilisateur?.email ?? "");
  const [telephone, definirTelephone] = useState(utilisateur?.telephone ?? "");
  const [nomCantine, definirNomCantine] = useState(
    utilisateur?.profil_cantine?.nom_cantine ?? utilisateur?.nom_cantine ?? ""
  );
  const [description, definirDescription] = useState("");
  const [emplacement, definirEmplacement] = useState("");
  const [horaires, definirHoraires] = useState("");
  const [telephoneReversement, definirTelephoneReversement] = useState("");
  const [notifications, definirNotifications] = useState(true);
  const [logoUrl, definirLogoUrl] = useState(
    utilisateur?.profil_cantine?.logo_url ?? utilisateur?.photo_url ?? null
  );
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

  function appliquerProfil(profil: CompteMoi): void {
    const cantine = profil.profil_cantine;
    definirNom(profil.nom_complet);
    definirEmail(profil.email);
    definirTelephone(profil.telephone ?? "");
    definirNomCantine(cantine?.nom_cantine ?? profil.nom_cantine ?? "");
    definirDescription(cantine?.description_cantine ?? "");
    definirEmplacement(cantine?.emplacement ?? "");
    definirHoraires(cantine?.horaires_service ?? "");
    definirTelephoneReversement(cantine?.telephone_reversement ?? "");
    definirNotifications(cantine?.notifications_commandes ?? true);
    definirLogoUrl(cantine?.logo_url ?? profil.photo_url ?? null);
    definirPhotoLocale(null);
  }

  async function chargerProfil(): Promise<void> {
    definirChargement(true);
    definirErreur("");
    try {
      const profil = await obtenirProfil();
      await mettreAJourUtilisateur(profil);
      appliquerProfil(profil);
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

  async function choisirLogo(): Promise<void> {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Accès aux photos", "Autorisez l’accès aux photos pour choisir un logo.");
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
    if (nomCantine.trim().length < 2 || nom.trim().length < 2 || !email.trim()) {
      definirErreur("Renseignez le nom de la cantine, votre nom complet et votre adresse e-mail.");
      return;
    }
    definirErreur("");
    definirConfirmation("");
    definirEnregistrement(true);
    try {
      let logo = logoUrl;
      if (photoLocale) logo = await televerserPhotoProfil(photoLocale);
      const profil = await modifierCompte({
        nom_complet: nom.trim(),
        email: email.trim().toLowerCase(),
        telephone: telephone.trim() || null,
        profil_cantine: {
          nom_cantine: nomCantine.trim(),
          description_cantine: description.trim() || null,
          emplacement: emplacement.trim() || null,
          horaires_service: horaires.trim() || null,
          telephone_reversement: telephoneReversement.trim() || null,
          notifications_commandes: notifications,
          logo_url: logo
        }
      });
      const compteMisAJour = { ...profil, photo_url: logo };
      await mettreAJourUtilisateur(compteMisAJour);
      appliquerProfil(compteMisAJour);
      definirConfirmation("Les informations de votre cantine ont été mises à jour.");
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

  const uriLogo = photoLocale ?? urlImageComplete(logoUrl);

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
        <Apparition>
          <View style={styles.entete}>
            <RetourAccueilCantine />
            <IconeCantine nom="profil" taille={28} />
            <Text numberOfLines={1} style={[stylesCommuns.titre, styles.titreEntete]}>Ma cantine</Text>
            <Pressable
              accessibilityLabel="Ouvrir les notifications"
              accessibilityRole="button"
              onPress={() => routeur.push("/(cantine)/notifications")}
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
            <Pressable accessibilityRole="button" onPress={() => void choisirLogo()} style={styles.zonePhoto}>
              {uriLogo ? (
                <Image accessibilityLabel="Logo de la cantine" source={{ uri: uriLogo }} style={styles.photo} />
              ) : (
                <View style={styles.photoVide}><IconeCantine nom="cantine" taille={30} /></View>
              )}
              <Text style={styles.lienPhoto}>Modifier le logo</Text>
            </Pressable>
            <View style={styles.identifiant}>
              <Text style={styles.badge}>{utilisateur?.identifiant_unique ?? utilisateur?.code_cantine ?? "Cantine"}</Text>
              <Text style={styles.badge}>Code : {utilisateur?.code_cantine ?? "Non renseigné"}</Text>
            </View>
            {chargement ? (
              <Text style={stylesCommuns.sousTitre}>Chargement du compte…</Text>
            ) : (
              <>
                <View><Text style={stylesCommuns.label}>Nom de la cantine</Text><TextInput onChangeText={definirNomCantine} style={stylesCommuns.champ} value={nomCantine} /></View>
                <View><Text style={stylesCommuns.label}>Nom complet du responsable</Text><TextInput onChangeText={definirNom} style={stylesCommuns.champ} value={nom} /></View>
                <View><Text style={stylesCommuns.label}>Adresse e-mail</Text><TextInput autoCapitalize="none" keyboardType="email-address" onChangeText={definirEmail} style={stylesCommuns.champ} value={email} /></View>
                <View><Text style={stylesCommuns.label}>Téléphone</Text><TextInput keyboardType="phone-pad" onChangeText={definirTelephone} style={stylesCommuns.champ} value={telephone} /></View>
                <View><Text style={stylesCommuns.label}>Université</Text><Text style={styles.valeurLecture}>{sigleUniversite || "Non renseignée"}</Text></View>
                <View><Text style={stylesCommuns.label}>Description et spécialités</Text><TextInput multiline onChangeText={definirDescription} placeholder="Décrivez votre cantine et vos spécialités" style={[stylesCommuns.champ, styles.multiligne]} value={description} /></View>
                <View><Text style={stylesCommuns.label}>Emplacement</Text><TextInput onChangeText={definirEmplacement} placeholder="Ex. Bâtiment B, cour principale" style={stylesCommuns.champ} value={emplacement} /></View>
                <View><Text style={stylesCommuns.label}>Téléphone de reversement</Text><TextInput keyboardType="phone-pad" onChangeText={definirTelephoneReversement} placeholder="Numéro Djamo / Mobile Money" style={stylesCommuns.champ} value={telephoneReversement} /></View>
                <View style={styles.ligneCommutateur}>
                  <Text style={styles.texteCommutateur}>Notifications des commandes</Text>
                  <Switch onValueChange={definirNotifications} value={notifications} trackColor={{ true: couleurs.feuille }} />
                </View>
                <Bouton chargement={enregistrement} onPress={() => void enregistrerProfil()} titre="Enregistrer les modifications" />
              </>
            )}
          </View>
        </Apparition>

        <Apparition delai={120}>
          <View style={stylesCommuns.carte}>
            <Text style={styles.titreSection}>Connexion sans mot de passe</Text>
            <Text style={stylesCommuns.sousTitre}>Utilisez votre matricule cantine lors de la connexion.</Text>
            <Text selectable style={styles.badge}>{utilisateur?.identifiant_unique ?? "Matricule non renseigné"}</Text>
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
  ligneCommutateur: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  texteCommutateur: { color: couleurs.encre, flex: 1, fontSize: 14, fontWeight: "600", paddingRight: 10 },
  multiligne: { minHeight: 82, textAlignVertical: "top" },
  titreSection: { color: couleurs.encre, fontSize: 17, fontWeight: "800" },
  succes: { backgroundColor: couleurs.succesFond, borderRadius: 12, color: couleurs.succes, padding: 12 },
  actions: { gap: 10 }
});
