import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilCantine } from "@/composants/RetourAccueilCantine";
import { messageErreur } from "@/services/clientApi";
import { enregistrerHoraire, listerHoraires } from "@/services/serviceHoraires";
import type { HoraireService } from "@/services/serviceHoraires";
import { couleurs, stylesCommuns, stylesCommunsBase, utiliserStylesThematisees } from "@/utilitaires/theme";

function formaterJour(annee: number, mois: number, jour: number): string {
  return `${annee}-${String(mois + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}

export default function HorairesCantine() {
  const styles = utiliserStylesThematisees(stylesBase);
  const [moisCourant, definirMoisCourant] = useState(() => {
    const maintenant = new Date();
    return new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
  });
  const [horaires, definirHoraires] = useState<HoraireService[]>([]);
  const [jourChoisi, definirJourChoisi] = useState("");
  const [ouvert, definirOuvert] = useState(true);
  const [debut, definirDebut] = useState("11:00");
  const [fin, definirFin] = useState("14:00");
  const [chargement, definirChargement] = useState(true);
  const [enregistrement, definirEnregistrement] = useState(false);
  const [erreur, definirErreur] = useState("");
  const [confirmation, definirConfirmation] = useState("");

  async function charger(): Promise<void> {
    definirErreur("");
    try {
      const liste = await listerHoraires(moisCourant.getFullYear(), moisCourant.getMonth() + 1);
      definirHoraires(liste);
      if (jourChoisi) {
        const choisi = liste.find((item) => item.date_service === jourChoisi);
        if (choisi) {
          definirOuvert(choisi.est_ouvert);
          definirDebut(choisi.heure_debut?.slice(0, 5) ?? "11:00");
          definirFin(choisi.heure_fin?.slice(0, 5) ?? "14:00");
        }
      }
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
    }
  }

  useEffect(() => { void charger(); }, [moisCourant]);

  const jours = useMemo(() => {
    const nbJours = new Date(moisCourant.getFullYear(), moisCourant.getMonth() + 1, 0).getDate();
    const decalage = new Date(moisCourant.getFullYear(), moisCourant.getMonth(), 1).getDay();
    return [...Array(decalage).fill(null), ...Array.from({ length: nbJours }, (_, i) => i + 1)];
  }, [moisCourant]);

  function choisirJour(jour: number): void {
    const valeur = formaterJour(moisCourant.getFullYear(), moisCourant.getMonth(), jour);
    const horaire = horaires.find((item) => item.date_service === valeur);
    definirJourChoisi(valeur);
    definirOuvert(horaire?.est_ouvert ?? true);
    definirDebut(horaire?.heure_debut?.slice(0, 5) ?? "11:00");
    definirFin(horaire?.heure_fin?.slice(0, 5) ?? "14:00");
    definirErreur("");
    definirConfirmation("");
  }

  async function enregistrer(): Promise<void> {
    if (!jourChoisi) return;
    definirErreur("");
    definirConfirmation("");
    definirEnregistrement(true);
    try {
      const horaire = await enregistrerHoraire({
        date_service: jourChoisi,
        est_ouvert: ouvert,
        heure_debut: ouvert ? debut : null,
        heure_fin: ouvert ? fin : null
      });
      definirHoraires((liste) => [...liste.filter((item) => item.date_service !== jourChoisi), horaire]);
      definirConfirmation("Horaire enregistré.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnregistrement(false);
    }
  }

  const aujourdHui = formaterJour(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
  const libelleMois = moisCourant.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView contentContainerStyle={styles.contenu}>
        <View style={styles.entete}>
          <RetourAccueilCantine />
          <IconeCantine nom="horloge" taille={26} />
          <Text style={stylesCommuns.titre}>Horaires de service</Text>
        </View>
        <Text style={stylesCommuns.sousTitre}>Choisissez une date, puis indiquez si la cantine est ouverte et ses heures.</Text>
        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        <View style={styles.calendrier}>
          <View style={styles.navigation}>
            <Pressable onPress={() => { definirJourChoisi(""); definirMoisCourant((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1)); }} style={styles.boutonMois}><Text style={styles.chevron}>‹</Text></Pressable>
            <Text style={styles.mois}>{libelleMois}</Text>
            <Pressable onPress={() => { definirJourChoisi(""); definirMoisCourant((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1)); }} style={styles.boutonMois}><Text style={styles.chevron}>›</Text></Pressable>
          </View>
          <View style={styles.grille}>
            {["D", "L", "M", "M", "J", "V", "S"].map((jour, index) => <Text key={`${jour}-${index}`} style={styles.enteteJour}>{jour}</Text>)}
            {jours.map((jour, index) => {
              if (jour === null) return <View key={`vide-${index}`} style={styles.caseJour} />;
              const date = formaterJour(moisCourant.getFullYear(), moisCourant.getMonth(), jour);
              const horaire = horaires.find((item) => item.date_service === date);
              const passe = date < aujourdHui;
              return (
                <Pressable
                  accessibilityRole="button"
                  disabled={passe}
                  key={date}
                  onPress={() => choisirJour(jour)}
                  style={[styles.caseJour, date === jourChoisi && styles.jourChoisi, horaire?.est_ouvert === false && styles.jourFerme, passe && styles.jourPasse]}
                >
                  <Text style={[styles.numeroJour, date === jourChoisi && styles.numeroChoisi]}>{jour}</Text>
                  {horaire ? <View style={[styles.indicateur, horaire.est_ouvert ? styles.indicateurOuvert : styles.indicateurFerme]} /> : null}
                </Pressable>
              );
            })}
          </View>
          {chargement ? <ActivityIndicator color={couleurs.safran} /> : null}
        </View>
        {jourChoisi ? (
          <View style={stylesCommuns.carte}>
            <Text style={styles.titreFormulaire}>{new Date(`${jourChoisi}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</Text>
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: ouvert }} onPress={() => definirOuvert((valeur) => !valeur)} style={[styles.boutonOuverture, ouvert ? styles.ouvert : styles.ferme]}>
              <Text style={styles.texteOuverture}>{ouvert ? "Cantine ouverte" : "Cantine fermée"}</Text>
              <Text style={styles.texteOuverture}>{ouvert ? "●" : "○"}</Text>
            </Pressable>
            {ouvert ? (
              <View style={styles.heures}>
                <View style={styles.champHeure}><Text style={stylesCommuns.label}>Début</Text><TextInput accessibilityLabel="Heure de début" keyboardType="numbers-and-punctuation" maxLength={5} onChangeText={definirDebut} placeholder="11:00" style={stylesCommuns.champ} value={debut} /></View>
                <View style={styles.champHeure}><Text style={stylesCommuns.label}>Fin</Text><TextInput accessibilityLabel="Heure de fin" keyboardType="numbers-and-punctuation" maxLength={5} onChangeText={definirFin} placeholder="14:00" style={stylesCommuns.champ} value={fin} /></View>
              </View>
            ) : null}
            {confirmation ? <Text style={styles.confirmation}>{confirmation}</Text> : null}
            <Pressable accessibilityRole="button" disabled={enregistrement} onPress={() => void enregistrer()} style={styles.boutonEnregistrer}>
              <Text style={styles.texteEnregistrer}>{enregistrement ? "Enregistrement…" : "Enregistrer l’horaire"}</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommunsBase.contenu, gap: 16, paddingBottom: 110 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  calendrier: { backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 18, borderWidth: 1, gap: 12, padding: 14 },
  navigation: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  boutonMois: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 12, height: 38, justifyContent: "center", width: 42 },
  chevron: { color: couleurs.encre, fontSize: 24, fontWeight: "800" },
  mois: { color: couleurs.encre, fontSize: 16, fontWeight: "800", textTransform: "capitalize" },
  grille: { flexDirection: "row", flexWrap: "wrap" },
  enteteJour: { color: couleurs.doux, fontSize: 12, fontWeight: "800", paddingVertical: 8, textAlign: "center", width: "14.2857%" },
  caseJour: { alignItems: "center", borderRadius: 12, height: 44, justifyContent: "center", marginBottom: 4, width: "14.2857%" },
  jourChoisi: { backgroundColor: couleurs.encre },
  jourFerme: { backgroundColor: "#FFF0EB" },
  jourPasse: { opacity: 0.35 },
  numeroJour: { color: couleurs.encre, fontSize: 14, fontWeight: "700" },
  numeroChoisi: { color: "#FFFFFF" },
  indicateur: { borderRadius: 3, height: 5, marginTop: 2, width: 5 },
  indicateurOuvert: { backgroundColor: couleurs.feuille },
  indicateurFerme: { backgroundColor: couleurs.danger },
  titreFormulaire: { color: couleurs.encre, fontSize: 16, fontWeight: "800", textTransform: "capitalize" },
  boutonOuverture: { alignItems: "center", borderRadius: 12, flexDirection: "row", justifyContent: "space-between", padding: 13 },
  ouvert: { backgroundColor: "#E8F5EC" },
  ferme: { backgroundColor: "#FFF0EB" },
  texteOuverture: { color: couleurs.encre, fontSize: 14, fontWeight: "800" },
  heures: { flexDirection: "row", gap: 10 },
  champHeure: { flex: 1, gap: 5 },
  confirmation: { color: couleurs.feuille, fontSize: 13, fontWeight: "700" },
  boutonEnregistrer: { alignItems: "center", backgroundColor: couleurs.safran, borderRadius: 12, padding: 14 },
  texteEnregistrer: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" }
});
