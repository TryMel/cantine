import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { Bouton } from "@/composants/Bouton";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { initierPaiement, verifierStatutPaiement } from "@/services/servicePaiement";
import { listerMenuPublic } from "@/services/servicePlat";
import type { Plat, TypeCommande } from "@/types";
import { dateService as obtenirDateService, formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function PaiementEtudiant() {
  const routeur = useRouter();
  const parametres = useLocalSearchParams<{
    typeCommande?: string;
    universiteId?: string;
    dateService?: string;
    aliasDestinataire?: string;
  }>();
  const panier = utiliserMagasinAuth((etat) => etat.panier);
  const viderPanier = utiliserMagasinAuth((etat) => etat.viderPanier);
  const styles = utiliserStylesThematisees(stylesBase);
  const typeCommande: TypeCommande | null =
    parametres.typeCommande === "ACHAT_DIRECT_JOUR_J" || parametres.typeCommande === "RESERVATION_J1"
      ? parametres.typeCommande
      : null;
  const universiteId =
    parametres.universiteId === "toutes" ? null : Number(parametres.universiteId);
  const dateCible = parametres.dateService ??
    obtenirDateService(typeCommande === "RESERVATION_J1" ? 1 : 0);
  const aliasDestinataire = parametres.aliasDestinataire?.trim() ?? "";
  const selection = useMemo(
    () => typeCommande ? panier.filter((article) => article.type_commande === typeCommande) : [],
    [panier, typeCommande]
  );
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [paiementEnCours, definirPaiementEnCours] = useState(false);
  const [verificationEnCours, definirVerificationEnCours] = useState(false);
  const [referencePaiement, definirReferencePaiement] = useState("");
  const [paiementConfirme, definirPaiementConfirme] = useState(false);
  const [paiementEchoue, definirPaiementEchoue] = useState(false);
  const [message, definirMessage] = useState("");
  const [erreur, definirErreur] = useState("");

  const platsSelectionnes = useMemo(
    () => selection.map((article) => ({
      article,
      plat: plats.find((element) => element.id === article.plat_id)
    })),
    [plats, selection]
  );
  const total = platsSelectionnes.reduce(
    (somme, element) => somme + Number(element.plat?.prix_final ?? element.plat?.prix ?? 0) * element.article.quantite,
    0
  );
  const selectionValide =
    Boolean(typeCommande) &&
    selection.length > 0 &&
    platsSelectionnes.every(({ article, plat }) =>
      plat?.est_disponible !== false &&
      plat?.date_service === dateCible &&
      Number(plat.quantite_disponible ?? plat.quantite_restante) >= article.quantite
    );

  useEffect(() => {
    let active = true;
    if (!typeCommande || Number.isNaN(universiteId)) {
      definirErreur("Le récapitulatif du panier est invalide. Retournez au menu et réessayez.");
      definirChargement(false);
      return () => { active = false; };
    }

    void listerMenuPublic(universiteId)
      .then((resultat) => {
        if (active) definirPlats(resultat);
      })
      .catch((cause: unknown) => {
        if (active) definirErreur(messageErreur(cause));
      })
      .finally(() => {
        if (active) definirChargement(false);
      });

    return () => { active = false; };
  }, [typeCommande, universiteId]);

  async function verifierPaiement(reference: string) {
    definirVerificationEnCours(true);
    definirErreur("");
    try {
      const resultat = await verifierStatutPaiement(reference);
      if (resultat.statut.toLowerCase() === "paid") {
        if (typeCommande) viderPanier(typeCommande);
        definirPaiementConfirme(true);
        definirPaiementEchoue(false);
        definirMessage(
          aliasDestinataire
            ? `Paiement confirmé. Le ticket offert à ${aliasDestinataire} sera visible dans son espace Tickets.`
            : resultat.code_ticket
              ? `Paiement confirmé. Code ticket : ${resultat.code_ticket}`
              : "Paiement confirmé. Retrouvez votre ticket dans Mes tickets."
        );
      } else if (["dropped", "failed"].includes(resultat.statut.toLowerCase())) {
        definirPaiementEchoue(true);
        definirMessage("Le paiement a échoué ou a été annulé par Djamo. Cette tentative est terminée; retournez au menu pour recommencer.");
      } else {
        definirMessage("Le paiement n’est pas encore confirmé. Vous pouvez vérifier à nouveau dans un instant.");
      }
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirVerificationEnCours(false);
    }
  }

  async function payerAvecDjamo() {
    if (!typeCommande || !selectionValide || paiementEnCours) return;
    definirPaiementEnCours(true);
    definirErreur("");
    definirMessage("");
    try {
      const paiement = await initierPaiement(
        typeCommande,
        selection,
        aliasDestinataire || undefined
      );
      definirReferencePaiement(paiement.reference);
      await WebBrowser.openBrowserAsync(paiement.url_paiement);
      await verifierPaiement(paiement.reference);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirPaiementEnCours(false);
    }
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={stylesCommuns.ecran}>
      <ScrollView contentContainerStyle={styles.contenu}>
        <Apparition>
          <View style={styles.entete}>
            <Pressable accessibilityRole="button" onPress={() => routeur.back()} style={styles.retour}>
              <Text style={styles.texteRetour}>‹ Retour</Text>
            </Pressable>
            <Text style={styles.titreEntete}>Paiement sécurisé</Text>
          </View>
        </Apparition>

        <View style={styles.resumePrincipal}>
          <Text style={styles.libelleHero}>Montant à payer</Text>
          {chargement ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.montantHero}>{formaterMonnaie(total)}</Text>
          )}
          <Text style={styles.sousTitreHero}>
            {selection.reduce((somme, article) => somme + article.quantite, 0)} repas · {dateCible}
          </Text>
        </View>

        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        {message ? (
          <View style={[
            styles.messageEtat,
            paiementConfirme ? styles.messageSucces : paiementEchoue ? styles.messageEchec : styles.messageAttente
          ]}>
            <IconeCantine nom={paiementConfirme ? "valider" : paiementEchoue ? "erreur" : "attente"} taille={19} />
            <Text style={styles.texteMessage}>{message}</Text>
          </View>
        ) : null}

        <View style={stylesCommuns.carte}>
          <View style={styles.ligneEntete}>
            <Text style={styles.titreSection}>Récapitulatif</Text>
            <Text style={styles.nombreArticles}>{selection.length} article(s)</Text>
          </View>
          {chargement ? (
            <ActivityIndicator color={couleurs.safran} />
          ) : selection.length ? (
            platsSelectionnes.map(({ article, plat }) => (
              <View key={`${article.plat_id}-${article.type_commande}`} style={styles.ligneArticle}>
                <View style={styles.iconePlat}>
                  <IconeCantine nom="assiette" taille={19} />
                </View>
                <View style={styles.detailsArticle}>
                  <Text style={styles.nomPlat}>{plat?.nom ?? "Plat indisponible"}</Text>
                  <Text style={styles.quantite}>Quantité : {article.quantite}</Text>
                </View>
                <Text style={styles.prixArticle}>
                  {formaterMonnaie(Number(plat?.prix_final ?? plat?.prix ?? 0) * article.quantite)}
                </Text>
              </View>
            ))
          ) : (
            <EtatVide
              actionTitre="Retourner au menu"
              compact
              description="Ajoutez un repas avant de poursuivre le paiement."
              icone="panier"
              onAction={() => routeur.replace({ pathname: "/(etudiant)/menu", params: { vue: "universite" } })}
              titre="Panier vide"
            />
          )}
          {!chargement && selection.length > 0 && !selectionValide ? (
            <Text style={stylesCommuns.erreur}>Un repas n’est plus disponible à cette date. Retournez au menu pour actualiser le panier.</Text>
          ) : null}
        </View>

        {aliasDestinataire ? (
          <View style={stylesCommuns.carte}>
            <View style={styles.ligneEntete}>
              <IconeCantine nom="cadeau" taille={21} />
              <Text style={styles.titreSection}>Ticket offert</Text>
            </View>
            <Text style={styles.alias}>{aliasDestinataire}</Text>
            <Text style={stylesCommuns.sousTitre}>Le ticket sera transmis à cet alias après confirmation du paiement.</Text>
          </View>
        ) : null}

        <View style={stylesCommuns.carte}>
          <View style={styles.ligneEntete}>
            <View style={styles.iconeDjamo}>
              <IconeCantine nom="carte" taille={21} />
            </View>
            <View style={styles.methode}>
              <Text style={styles.titreSection}>Djamo</Text>
              <Text style={stylesCommuns.sousTitre}>Vous serez redirigé vers le paiement sécurisé Djamo.</Text>
            </View>
          </View>
          <Text style={styles.noteConfidentialite}>
            Cantine ne demande ni ne conserve vos informations de carte. Le suivi du paiement est assuré par sa référence de transaction.
          </Text>
        </View>

        {paiementConfirme ? (
          <Bouton icone="ticket" onPress={() => routeur.replace("/(etudiant)/tickets")} titre="Voir mes tickets" />
        ) : paiementEchoue ? (
          <Bouton
            icone="plat"
            onPress={() => routeur.replace({ pathname: "/(etudiant)/menu", params: { vue: "toutes" } })}
            titre="Retourner au menu"
          />
        ) : referencePaiement ? (
          <Bouton
            chargement={verificationEnCours}
            desactive={verificationEnCours}
            icone="maj"
            onPress={() => void verifierPaiement(referencePaiement)}
            titre="Vérifier le paiement"
            variante="secondaire"
          />
        ) : (
          <Bouton
            chargement={paiementEnCours}
            desactive={!selectionValide || paiementEnCours || chargement}
            icone="carte"
            onPress={() => void payerAvecDjamo()}
            titre={`Payer ${formaterMonnaie(total)}`}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommuns.contenu, gap: 16, paddingBottom: 36 },
  entete: { alignItems: "center", flexDirection: "row", gap: 12 },
  retour: { backgroundColor: couleurs.surfaceDouce, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 9 },
  texteRetour: { color: couleurs.encre, fontSize: 13, fontWeight: "800" },
  titreEntete: { color: couleurs.encre, fontSize: 18, fontWeight: "900" },
  resumePrincipal: { backgroundColor: "#202124", borderRadius: 22, gap: 8, padding: 22 },
  libelleHero: { color: "#D4D4D8", fontSize: 13, fontWeight: "700" },
  montantHero: { color: "#FFFFFF", fontSize: 30, fontWeight: "900", letterSpacing: -0.5 },
  sousTitreHero: { color: "#D4D4D8", fontSize: 12 },
  ligneEntete: { alignItems: "center", flexDirection: "row", gap: 10 },
  titreSection: { color: couleurs.encre, flex: 1, fontSize: 15, fontWeight: "900" },
  nombreArticles: { color: couleurs.doux, fontSize: 12, fontWeight: "700" },
  ligneArticle: { alignItems: "center", borderTopColor: couleurs.bord, borderTopWidth: 1, flexDirection: "row", gap: 10, paddingTop: 12 },
  iconePlat: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 12, height: 40, justifyContent: "center", width: 40 },
  detailsArticle: { flex: 1, gap: 4 },
  nomPlat: { color: couleurs.encre, fontSize: 14, fontWeight: "800" },
  quantite: { color: couleurs.doux, fontSize: 12 },
  prixArticle: { color: couleurs.encre, fontSize: 12, fontWeight: "800" },
  alias: { color: couleurs.safran, fontSize: 16, fontWeight: "900" },
  iconeDjamo: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 12, height: 42, justifyContent: "center", width: 42 },
  methode: { flex: 1, gap: 4 },
  noteConfidentialite: { color: couleurs.doux, fontSize: 12, lineHeight: 18 },
  messageEtat: { alignItems: "flex-start", borderRadius: 14, flexDirection: "row", gap: 9, padding: 13 },
  messageSucces: { backgroundColor: couleurs.succesFond },
  messageAttente: { backgroundColor: couleurs.alerteFond },
  messageEchec: { backgroundColor: couleurs.dangerFond },
  texteMessage: { color: couleurs.encre, flex: 1, fontSize: 13, fontWeight: "700", lineHeight: 19 }
});
