import { useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";

import { Apparition } from "@/composants/Apparition";
import { BadgeTicket } from "@/composants/BadgeTicket";
import { Bouton } from "@/composants/Bouton";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilEtudiant } from "@/composants/RetourAccueilEtudiant";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { modifierAliasRecuperation, obtenirProfil } from "@/services/serviceAuth";
import { listerMesTickets } from "@/services/serviceTicket";
import type { Commande } from "@/types";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserPalette, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function TicketsEtudiant() {
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const mettreAJourUtilisateur = utiliserMagasinAuth((etat) => etat.mettreAJourUtilisateur);
  const palette = utiliserPalette();
  const styles = utiliserStylesThematisees(stylesBase);
  const [tickets, definirTickets] = useState<Commande[]>([]);
  const [alias, definirAlias] = useState("");
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [enregistrementAlias, definirEnregistrementAlias] = useState(false);
  const [erreur, definirErreur] = useState("");
  const [confirmation, definirConfirmation] = useState("");

  async function charger(rafraichir = false) {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try { definirTickets(await listerMesTickets()); }
    catch (cause) { definirErreur(messageErreur(cause)); }
    finally { definirChargement(false); definirActualisation(false); }
  }

  async function chargerAlias(): Promise<void> {
    try {
      const compte = await obtenirProfil();
      definirAlias(compte.profil_etudiant?.alias_recuperation ?? "");
      await mettreAJourUtilisateur({
        ...compte,
        photo_url: compte.profil_etudiant?.photo_profil_url ?? compte.photo_url ?? null
      });
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function enregistrerAlias(): Promise<void> {
    const aliasNormalise = alias.trim().toUpperCase();
    if (aliasNormalise.length < 3 || aliasNormalise.length > 30 || !/^[A-Z0-9._-]+$/.test(aliasNormalise)) {
      definirErreur("L’alias doit contenir 3 à 30 lettres, chiffres, points, tirets ou tirets bas.");
      return;
    }
    definirErreur("");
    definirConfirmation("");
    definirEnregistrementAlias(true);
    try {
      const compte = await modifierAliasRecuperation(aliasNormalise);
      definirAlias(compte.profil_etudiant?.alias_recuperation ?? aliasNormalise);
      await mettreAJourUtilisateur({
        ...compte,
        photo_url: compte.profil_etudiant?.photo_profil_url ?? compte.photo_url ?? null
      });
      definirConfirmation("Votre alias est enregistré. Un ticket offert à cet alias sera visible après paiement.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnregistrementAlias(false);
    }
  }

  useEffect(() => {
    void charger();
    void chargerAlias();
  }, []);

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView
        contentContainerStyle={stylesCommuns.contenu}
        refreshControl={<RefreshControl onRefresh={() => void charger(true)} refreshing={actualisation} tintColor={couleurs.safran} />}
      >
        <Apparition>
          <View style={styles.enteteTitre}>
            <RetourAccueilEtudiant />
            <IconeCantine nom="ticket" taille={28} />
            <Text style={stylesCommuns.titre}>Mes tickets</Text>
          </View>
        </Apparition>

        <View style={stylesCommuns.carte}>
          <Text style={styles.titreAlias}>Recevoir un ticket offert</Text>
          <TextInput
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={30}
            onChangeText={definirAlias}
            placeholder="Ex. AWA2026"
            placeholderTextColor={couleurs.doux}
            style={styles.champAlias}
            value={alias}
          />
          {utilisateur?.profil_etudiant?.alias_recuperation ? (
            <Text style={styles.aliasActuel}>Alias actuel : {utilisateur.profil_etudiant.alias_recuperation}</Text>
          ) : null}
          {confirmation ? <Text style={styles.confirmation}>{confirmation}</Text> : null}
          <Bouton chargement={enregistrementAlias} onPress={() => void enregistrerAlias()} titre="Enregistrer mon alias" variante="secondaire" />
        </View>

        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}

        {chargement ? (
          <ActivityIndicator color={couleurs.safran} size="large" style={{ marginTop: 24 }} />
        ) : tickets.length ? (
          tickets.map((ticket, idx) => (
            <Apparition delai={idx * 45} key={ticket.id}>
              <View style={stylesCommuns.carte}>
                <View style={styles.ligne}>
                  <View style={styles.contenuTicket}>
                    <Text style={styles.plat}>{ticket.articles.map((a) => `${a.quantite}× ${a.nom_plat}`).join(", ")}</Text>
                    {ticket.destinataire_id === utilisateur?.id ? (
                      <Text style={styles.aliasActuel}>Offert par {ticket.nom_etudiant}</Text>
                    ) : null}
                  </View>
                  <BadgeTicket statut={ticket.statut} />
                </View>
                {ticket.code_ticket && ticket.statut !== "ANNULE" && ticket.statut !== "ATTENTE_PAIEMENT" ? (
                  <View style={styles.zoneQr}>
                    <QRCode backgroundColor={palette.surface} color={palette.encre} size={156} value={ticket.code_ticket} />
                    <Text selectable style={styles.code}>{ticket.code_ticket}</Text>
                    {ticket.statut === "EN_ATTENTE" ? (
                      <Text style={styles.instructionQr}>Présentez ce QR à la cantine. Il ne peut être validé qu’une seule fois.</Text>
                    ) : null}
                  </View>
                ) : (
                  <Text style={stylesCommuns.sousTitre}>Code disponible après confirmation du paiement.</Text>
                )}
                <View style={styles.ligne}>
                  <Text style={stylesCommuns.sousTitre}>{ticket.date_service}</Text>
                  <Text style={styles.montant}>{formaterMonnaie(ticket.montant_total)}</Text>
                </View>
              </View>
            </Apparition>
          ))
        ) : !erreur ? (
          <EtatVide
            actionTitre="Actualiser"
            description="Les tickets achetés ou reçus apparaîtront ici après confirmation du paiement."
            icone="ticket"
            onAction={() => void charger(true)}
            titre="Aucun ticket pour le moment"
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  enteteTitre: { alignItems: "center", flexDirection: "row", gap: 10 },
  ligne: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between" },
  zoneQr: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 16, gap: 8, marginVertical: 8, padding: 14 },
  instructionQr: { color: couleurs.doux, fontSize: 12, lineHeight: 17, textAlign: "center" },
  titreAlias: { color: couleurs.encre, fontSize: 16, fontWeight: "800" },
  champAlias: { backgroundColor: couleurs.surfaceDouce, borderColor: couleurs.bord, borderRadius: 12, borderWidth: 1, color: couleurs.encre, minHeight: 48, paddingHorizontal: 14 },
  aliasActuel: { color: couleurs.safran, fontSize: 12, fontWeight: "700" },
  confirmation: { backgroundColor: couleurs.succesFond, borderRadius: 10, color: couleurs.succes, padding: 10 },
  contenuTicket: { flex: 1, gap: 5 },
  plat: { color: couleurs.encre, fontSize: 15, fontWeight: "700" },
  code: { color: couleurs.safran, fontSize: 28, fontWeight: "900", letterSpacing: 1.5 },
  montant: { color: couleurs.encre, fontSize: 15, fontWeight: "800" }
});
