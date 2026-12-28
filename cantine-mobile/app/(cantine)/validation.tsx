import { useState } from "react";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { BadgeTicket } from "@/composants/BadgeTicket";
import { Bouton } from "@/composants/Bouton";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilCantine } from "@/composants/RetourAccueilCantine";
import { messageErreur } from "@/services/clientApi";
import { validerTicket, verifierTicket } from "@/services/serviceCantine";
import type { Commande } from "@/types";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function ValidationTicket() {
  const styles = utiliserStylesThematisees(stylesBase);
  const [code, definirCode] = useState("");
  const [commande, definirCommande] = useState<Commande | null>(null);
  const [erreur, definirErreur] = useState("");
  const [chargement, definirChargement] = useState(false);
  const [validationEnCours, definirValidationEnCours] = useState(false);
  const [permissionCamera, demanderPermissionCamera] = useCameraPermissions();
  const [scannerActif, definirScannerActif] = useState(false);

  async function rechercher() {
    await rechercherCode(code);
  }

  async function rechercherCode(valeur: string) {
    const propre = valeur.trim().toUpperCase();
    if (!propre) { definirErreur("Saisissez le code du ticket."); return; }
    definirCode(propre); Keyboard.dismiss(); definirErreur(""); definirCommande(null); definirChargement(true);
    try { definirCommande(await verifierTicket(propre)); }
    catch (cause) { definirErreur(messageErreur(cause)); }
    finally { definirChargement(false); }
  }

  async function ouvrirScanner(): Promise<void> {
    if (!permissionCamera?.granted) {
      const resultat = await demanderPermissionCamera();
      if (!resultat.granted) {
        definirErreur("Autorisez l’accès à la caméra pour scanner un ticket.");
        return;
      }
    }
    definirErreur("");
    definirCommande(null);
    definirScannerActif(true);
  }

  async function valider() {
    if (!commande?.code_ticket) return;
    definirErreur(""); definirValidationEnCours(true);
    try { definirCommande(await validerTicket(commande.code_ticket)); }
    catch (cause) { definirErreur(messageErreur(cause)); }
    finally { definirValidationEnCours(false); }
  }

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView contentContainerStyle={stylesCommuns.contenu} keyboardShouldPersistTaps="handled">
        <Apparition>
          <View style={styles.entete}><RetourAccueilCantine /><IconeCantine nom="valider" taille={28} /><Text style={stylesCommuns.titre}>Valider un ticket</Text></View>
        </Apparition>

        <TextInput
          autoCapitalize="characters"
          onChangeText={definirCode}
          onSubmitEditing={() => void rechercher()}
          placeholder="Ex : CANT-123456"
          placeholderTextColor="#A1A1AA"
          returnKeyType="search"
          style={[stylesCommuns.champ, styles.champCode]}
          value={code}
        />
        {scannerActif ? (
          <View style={styles.scanner}>
            <CameraView
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={({ data }) => {
                definirScannerActif(false);
                void rechercherCode(data);
              }}
              style={styles.camera}
            />
            <Pressable accessibilityRole="button" onPress={() => definirScannerActif(false)} style={styles.annulerScan}>
              <Text style={styles.texteAnnulerScan}>Fermer le scanner</Text>
            </Pressable>
          </View>
        ) : (
          <Bouton icone="recherche" onPress={() => void ouvrirScanner()} titre="Scanner un QR code" variante="secondaire" />
        )}
        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        <Bouton chargement={chargement} icone="recherche" onPress={() => void rechercher()} titre="Vérifier le ticket" variante="sombre" />

        {!commande && !scannerActif && !chargement && !erreur ? (
          <EtatVide
            description="Scannez le QR code ou saisissez le code du ticket pour vérifier la réservation."
            icone="ticket"
            titre="Prêt à valider un ticket"
          />
        ) : null}

        {commande ? (
          <Apparition>
            <View style={stylesCommuns.carte}>
              <View style={styles.ligne}>
                <Text style={styles.nom}>{commande.nom_etudiant}</Text>
                <BadgeTicket statut={commande.statut} />
              </View>
              <Text style={styles.code}>{commande.code_ticket}</Text>
              {commande.articles.map((a) => (
                <View key={a.plat_id} style={styles.ligne}>
                  <Text style={stylesCommuns.texte}>{a.nom_plat}</Text>
                  <Text style={stylesCommuns.texte}>× {a.quantite}</Text>
                </View>
              ))}
              <Text style={styles.total}>{formaterMonnaie(commande.montant_total)}</Text>
              {commande.statut === "EN_ATTENTE" ? (
                <Bouton chargement={validationEnCours} icone="valider" onPress={() => void valider()} titre="Remettre le repas" />
              ) : (
                <Text style={stylesCommuns.sousTitre}>
                  {commande.statut === "SERVI" ? "Ce ticket a déjà été servi." : "Validation indisponible."}
                </Text>
              )}
            </View>
          </Apparition>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  champCode: { fontSize: 19, fontWeight: "800", letterSpacing: 1.5 },
  ligne: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", gap: 8 },
  nom: { color: couleurs.encre, flex: 1, fontSize: 17, fontWeight: "800" },
  code: { color: couleurs.safran, fontSize: 24, fontWeight: "900", letterSpacing: 1.2 },
  total: { color: couleurs.encre, fontSize: 18, fontWeight: "800" },
  scanner: { borderRadius: 18, gap: 10, overflow: "hidden" },
  camera: { height: 300, width: "100%" },
  annulerScan: { alignItems: "center", backgroundColor: couleurs.encre, borderRadius: 12, padding: 12 },
  texteAnnulerScan: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" }
});
