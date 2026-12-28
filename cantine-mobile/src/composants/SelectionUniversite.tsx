import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import type { CampusPublic, UniversitePublic } from "@/services/serviceAuth";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

interface Proprietes {
  universites: UniversitePublic[];
  universiteId: number | null;
  campusId: number | null;
  chargement?: boolean;
  erreur?: string;
  onChoisir: (universite: UniversitePublic, campus: CampusPublic | null) => void;
}

export function SelectionUniversite({
  universites,
  universiteId,
  campusId,
  chargement = false,
  erreur,
  onChoisir
}: Proprietes) {
  const styles = utiliserStylesThematisees(stylesBase);
  const [recherche, definirRecherche] = useState("");
  const [listeOuverte, definirListeOuverte] = useState(false);
  const [campusOuverts, definirCampusOuverts] = useState(false);
  const universiteChoisie = universites.find((item) => item.id_universite === universiteId) ?? null;
  const campusActifs = universiteChoisie?.campus.filter((campus) => campus.est_actif) ?? [];
  const campusChoisi = campusActifs.find((campus) => campus.id_campus === campusId) ?? null;
  const resultats = useMemo(() => {
    const terme = recherche.trim().toLocaleLowerCase("fr");
    if (!terme) return universites;
    return universites.filter((item) =>
      [item.sigle, item.nom_complet, item.ville ?? "", item.code_universite]
        .join(" ")
        .toLocaleLowerCase("fr")
        .includes(terme)
    );
  }, [recherche, universites]);

  return (
    <View style={styles.conteneur}>
      <Text style={stylesCommuns.label}>Université</Text>
      <Pressable
        accessibilityRole="button"
        disabled={chargement}
        onPress={() => definirListeOuverte((ouverte) => !ouverte)}
        style={styles.selecteur}
      >
        <Text style={universiteChoisie ? styles.texte : styles.placeholder}>
          {chargement
            ? "Chargement des universités…"
            : universiteChoisie
              ? `${universiteChoisie.sigle} — ${universiteChoisie.nom_complet}`
              : "Choisir une université"}
        </Text>
        <Text style={styles.icone}>{listeOuverte ? "⌃" : "⌄"}</Text>
      </Pressable>
      {listeOuverte ? (
        <View style={styles.liste}>
          <TextInput
            accessibilityLabel="Rechercher une université"
            onChangeText={definirRecherche}
            placeholder="Rechercher par nom, sigle ou ville"
            placeholderTextColor="#A1A1AA"
            style={styles.recherche}
            value={recherche}
          />
          <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled style={styles.resultats}>
            {resultats.map((universite) => (
              <Pressable
                accessibilityRole="button"
                key={universite.id_universite}
                onPress={() => {
                  onChoisir(universite, null);
                  definirListeOuverte(false);
                  definirRecherche("");
                }}
                style={styles.option}
              >
                <Text style={styles.texte}>{universite.sigle} — {universite.nom_complet}</Text>
                <Text style={styles.ville}>{universite.ville ?? ""}</Text>
              </Pressable>
            ))}
            {resultats.length === 0 ? <Text style={styles.vide}>Aucun résultat. Vérifiez le nom ou le sigle.</Text> : null}
          </ScrollView>
        </View>
      ) : null}
      {universiteChoisie && campusActifs.length > 0 ? (
        <>
          <Text style={stylesCommuns.label}>Campus (optionnel)</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => definirCampusOuverts((ouvert) => !ouvert)}
            style={styles.selecteur}
          >
            <Text style={campusChoisi ? styles.texte : styles.placeholder}>
              {campusChoisi?.nom_campus ?? "Tous les campus"}
            </Text>
            <Text style={styles.icone}>{campusOuverts ? "⌃" : "⌄"}</Text>
          </Pressable>
          {campusOuverts ? (
            <View style={styles.listeCampus}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChoisir(universiteChoisie, null);
                  definirCampusOuverts(false);
                }}
                style={styles.option}
              >
                <Text style={styles.texte}>Tous les campus</Text>
              </Pressable>
              {campusActifs.map((campus) => (
                <Pressable
                  accessibilityRole="button"
                  key={campus.id_campus}
                  onPress={() => {
                    onChoisir(universiteChoisie, campus);
                    definirCampusOuverts(false);
                  }}
                  style={styles.option}
                >
                  <Text style={styles.texte}>{campus.nom_campus}</Text>
                  {campus.adresse ? <Text style={styles.ville}>{campus.adresse}</Text> : null}
                </Pressable>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
      {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
    </View>
  );
}

const stylesBase = StyleSheet.create({
  conteneur: { gap: 7 },
  selecteur: {
    alignItems: "center",
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 52,
    paddingHorizontal: 15
  },
  texte: { color: couleurs.encre, fontSize: 14 },
  placeholder: { color: "#A1A1AA", fontSize: 14 },
  icone: { color: couleurs.safran, fontSize: 18, fontWeight: "700" },
  liste: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 1,
    overflow: "hidden"
  },
  recherche: {
    borderBottomColor: couleurs.bord,
    borderBottomWidth: StyleSheet.hairlineWidth,
    color: couleurs.encre,
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  resultats: { maxHeight: 200 },
  option: {
    borderBottomColor: couleurs.bord,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 3,
    paddingHorizontal: 14,
    paddingVertical: 11
  },
  ville: { color: couleurs.doux, fontSize: 12 },
  vide: { color: couleurs.doux, padding: 14, textAlign: "center" },
  listeCampus: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden"
  }
});
