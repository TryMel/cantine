import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilEtudiant } from "@/composants/RetourAccueilEtudiant";
import { messageErreur } from "@/services/clientApi";
import { listerPaiementsEtudiant, type PaiementEtudiant } from "@/services/servicePaiement";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function SoldeEtudiant() {
  const routeur = useRouter();
  const styles = utiliserStylesThematisees(stylesBase);
  const [paiements, definirPaiements] = useState<PaiementEtudiant[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");

  async function charger(rafraichir = false) {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try {
      definirPaiements(await listerPaiementsEtudiant());
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
      definirActualisation(false);
    }
  }

  useEffect(() => {
    void charger();
  }, []);

  const montantConfirme = useMemo(
    () => paiements
      .filter((paiement) => paiement.statut === "REUSSI")
      .reduce((total, paiement) => total + Number(paiement.montant), 0),
    [paiements]
  );
  const montantEnAttente = useMemo(
    () => paiements
      .filter((paiement) => paiement.statut === "EN_COURS")
      .reduce((total, paiement) => total + Number(paiement.montant), 0),
    [paiements]
  );
  const paiementsTries = useMemo(
    () => [...paiements].sort((a, b) => new Date(b.cree_le).getTime() - new Date(a.cree_le).getTime()),
    [paiements]
  );

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView
        contentContainerStyle={stylesCommuns.contenu}
        refreshControl={<RefreshControl onRefresh={() => void charger(true)} refreshing={actualisation} tintColor={couleurs.safran} />}
      >
        <Apparition>
          <View style={styles.entete}>
            <RetourAccueilEtudiant />
            <IconeCantine nom="solde" taille={27} />
            <Text style={stylesCommuns.titre}>Solde</Text>
          </View>
        </Apparition>

        <View style={styles.resume}>
          <View pointerEvents="none" style={styles.iconeFond}>
            <IconeCantine nom="etudiant" opacite={0.13} taille={128} />
          </View>
          <Text style={styles.libelleResume}>Total confirmé récent</Text>
          <Text style={styles.montantResume}>
            {chargement && !paiements.length ? "—" : formaterMonnaie(montantConfirme)}
          </Text>
          <Text style={styles.texteResume}>Sur les 100 dernières opérations Djamo</Text>
          <View style={styles.separateur} />
          <View style={styles.ligneResume}>
            <View style={styles.indicateur}>
              <View style={[styles.point, styles.pointConfirme]} />
              <Text style={styles.texteIndicateur}>Confirmé</Text>
            </View>
            <Text style={styles.valeurIndicateur}>
              {chargement && !paiements.length ? "—" : formaterMonnaie(montantConfirme)}
            </Text>
          </View>
          <View style={styles.ligneResume}>
            <View style={styles.indicateur}>
              <View style={[styles.point, styles.pointAttente]} />
              <Text style={styles.texteIndicateur}>En attente</Text>
            </View>
            <Text style={styles.valeurIndicateur}>
              {chargement && !paiements.length ? "—" : formaterMonnaie(montantEnAttente)}
            </Text>
          </View>
        </View>

        <View style={styles.infoPaiement}>
          <IconeCantine nom="carte" taille={19} />
          <Text style={styles.texteInfo}>
            Paiements sécurisés par Djamo. Aucune donnée de carte n’est saisie ni enregistrée dans Cantine.
          </Text>
        </View>

        <View style={styles.enteteHistorique}>
          <Text style={styles.titreHistorique}>Paiements récents</Text>
          <Text style={styles.compteur}>{paiements.length}</Text>
        </View>

        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        {chargement ? (
          <ActivityIndicator color={couleurs.safran} size="large" style={{ marginTop: 18 }} />
        ) : paiementsTries.length ? (
          paiementsTries.map((paiement, index) => {
            const statut = statutPaiement(paiement.statut);
            return (
              <Apparition delai={index * 35} key={paiement.id}>
                <View style={stylesCommuns.carte}>
                  <View style={styles.lignePaiement}>
                    <View style={styles.iconePaiement}>
                      <IconeCantine nom={statut.icone} taille={19} />
                    </View>
                    <View style={styles.detailsPaiement}>
                      <Text style={styles.commande}>Commande #{paiement.commande_id}</Text>
                      <Text style={styles.datePaiement}>{formaterDate(paiement.paye_le ?? paiement.cree_le)}</Text>
                      <Text style={[styles.statut, { color: statut.couleur }]}>{statut.libelle}</Text>
                    </View>
                    <Text style={styles.montantPaiement}>{formaterMonnaie(paiement.montant)}</Text>
                  </View>
                </View>
              </Apparition>
            );
          })
        ) : !erreur ? (
          <EtatVide
            actionTitre="Découvrir les repas"
            description="Vos paiements confirmés et en attente apparaîtront ici."
            icone="carte"
            onAction={() => routeur.push({ pathname: "/(etudiant)/menu", params: { vue: "universite" } })}
            titre="Aucun paiement pour le moment"
          />
        ) : null}

        {!chargement && paiements.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={() => void charger(true)} style={styles.actionActualiser}>
            <IconeCantine nom="maj" taille={16} />
            <Text style={styles.texteActualiser}>Actualiser l’historique</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function statutPaiement(statut: PaiementEtudiant["statut"]) {
  switch (statut) {
    case "REUSSI":
      return { libelle: "Confirmé", couleur: couleurs.succes, icone: "valider" as const };
    case "EN_COURS":
      return { libelle: "En attente", couleur: couleurs.alerteTexte, icone: "attente" as const };
    case "REMBOURSE":
      return { libelle: "Remboursé", couleur: couleurs.doux, icone: "annuler" as const };
    default:
      return { libelle: "Échoué", couleur: couleurs.danger, icone: "erreur" as const };
  }
}

function formaterDate(valeur: string): string {
  const date = new Date(valeur);
  return Number.isNaN(date.getTime())
    ? valeur
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

const stylesBase = StyleSheet.create({
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  resume: { backgroundColor: "#202124", borderRadius: 22, gap: 8, overflow: "hidden", padding: 22 },
  iconeFond: { bottom: -18, position: "absolute", right: -14 },
  libelleResume: { color: "#D4D4D8", fontSize: 13, fontWeight: "700" },
  montantResume: { color: "#FFFFFF", fontSize: 28, fontWeight: "900" },
  texteResume: { color: "#D4D4D8", fontSize: 12 },
  separateur: { backgroundColor: "#52525B", height: 1, marginVertical: 7 },
  ligneResume: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  indicateur: { alignItems: "center", flexDirection: "row", gap: 8 },
  point: { borderRadius: 5, height: 9, width: 9 },
  pointConfirme: { backgroundColor: "#4ADE80" },
  pointAttente: { backgroundColor: "#FBBF24" },
  texteIndicateur: { color: "#E4E4E7", fontSize: 12 },
  valeurIndicateur: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  infoPaiement: { alignItems: "flex-start", backgroundColor: couleurs.surfaceDouce, borderRadius: 13, flexDirection: "row", gap: 10, padding: 13 },
  texteInfo: { color: couleurs.encre, flex: 1, fontSize: 12, lineHeight: 18 },
  enteteHistorique: { alignItems: "center", flexDirection: "row", gap: 9, marginTop: 4 },
  titreHistorique: { color: couleurs.encre, flex: 1, fontSize: 17, fontWeight: "900" },
  compteur: { backgroundColor: couleurs.surfaceDouce, borderRadius: 15, color: couleurs.encre, fontSize: 12, fontWeight: "800", overflow: "hidden", paddingHorizontal: 10, paddingVertical: 5 },
  lignePaiement: { alignItems: "center", flexDirection: "row", gap: 11 },
  iconePaiement: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 12, height: 42, justifyContent: "center", width: 42 },
  detailsPaiement: { flex: 1, gap: 4 },
  commande: { color: couleurs.encre, fontSize: 14, fontWeight: "800" },
  datePaiement: { color: couleurs.doux, fontSize: 11 },
  statut: { fontSize: 11, fontWeight: "800" },
  montantPaiement: { color: couleurs.encre, fontSize: 13, fontWeight: "900" },
  actionActualiser: { alignItems: "center", flexDirection: "row", gap: 7, justifyContent: "center", paddingVertical: 10 },
  texteActualiser: { color: couleurs.safran, fontSize: 13, fontWeight: "800" }
});
