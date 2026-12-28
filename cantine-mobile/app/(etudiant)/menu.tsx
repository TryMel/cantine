import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { Bouton } from "@/composants/Bouton";
import { CartePlat } from "@/composants/CartePlat";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilEtudiant } from "@/composants/RetourAccueilEtudiant";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur } from "@/services/clientApi";
import { listerUniversites } from "@/services/serviceAuth";
import { listerMenuPublic } from "@/services/servicePlat";
import type { UniversitePublic } from "@/services/serviceAuth";
import type { Plat, TypeCommande } from "@/types";
import { dateService, formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

type JourMenu = "AUJOURD_HUI" | "DEMAIN";

export default function MenuEtudiant() {
  const routeur = useRouter();
  const margesSure = useSafeAreaInsets();
  const parametres = useLocalSearchParams<{ vue?: string }>();
  const panier = utiliserMagasinAuth((etat) => etat.panier);
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const ajouterAuPanier = utiliserMagasinAuth((etat) => etat.ajouterAuPanier);
  const retirerDuPanier = utiliserMagasinAuth((etat) => etat.retirerDuPanier);
  const [jour, definirJour] = useState<JourMenu>("AUJOURD_HUI");
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [universites, definirUniversites] = useState<UniversitePublic[]>([]);
  const [universiteId, definirUniversiteId] = useState<number | null>(
    utilisateur?.id_universite ?? utilisateur?.universite_id ?? null
  );
  const [chargement, definirChargement] = useState(true);
  const [actualisation, definirActualisation] = useState(false);
  const [erreur, definirErreur] = useState("");
  const [erreurUniversites, definirErreurUniversites] = useState("");
  const [erreurAlias, definirErreurAlias] = useState("");
  const [aliasDestinataire, definirAliasDestinataire] = useState("");
  const [rechercheUniversite, definirRechercheUniversite] = useState("");
  const styles = utiliserStylesThematisees(stylesBase);

  const typeCommande: TypeCommande = jour === "AUJOURD_HUI" ? "ACHAT_DIRECT_JOUR_J" : "RESERVATION_J1";
  const dateCible = dateService(jour === "AUJOURD_HUI" ? 0 : 1);
  const platsDuJour = useMemo(() => plats.filter((p) => p.date_service === dateCible), [dateCible, plats]);
  const selection = panier.filter((a) => a.type_commande === typeCommande);
  const ids = new Set(selection.map((a) => a.plat_id));
  const total = selection.reduce((s, a) => {
    const plat = plats.find((el) => el.id === a.plat_id);
    return s + Number(plat?.prix_final ?? plat?.prix ?? 0) * a.quantite;
  }, 0);
  const requeteUniversite = normaliserRecherche(rechercheUniversite);
  const universitesFiltrees = useMemo(() => {
    const resultats = universites.filter((universite) => {
      if (!requeteUniversite) return true;
      return [
        universite.nom_complet,
        universite.sigle,
        universite.ville ?? ""
      ].some((valeur) => normaliserRecherche(valeur).includes(requeteUniversite));
    });
    return resultats.sort((a, b) => {
      const scoreA = scoreUniversite(a, requeteUniversite);
      const scoreB = scoreUniversite(b, requeteUniversite);
      return scoreA - scoreB || a.nom_complet.localeCompare(b.nom_complet, "fr", { sensitivity: "base" });
    });
  }, [requeteUniversite, universites]);
  const universiteSelectionnee = universites.find((universite) => universite.id_universite === universiteId);

  async function chargerPlats(rafraichir = false) {
    if (rafraichir) definirActualisation(true);
    else definirChargement(true);
    definirErreur("");
    try { definirPlats(await listerMenuPublic(universiteId)); }
    catch (cause) { definirErreur(messageErreur(cause)); }
    finally { definirChargement(false); definirActualisation(false); }
  }

  useEffect(() => {
    void listerUniversites()
      .then(definirUniversites)
      .catch((cause: unknown) => definirErreurUniversites(messageErreur(cause)));
  }, []);

  useEffect(() => {
    if (parametres.vue === "toutes") {
      definirUniversiteId(null);
    } else if (parametres.vue === "universite") {
      definirUniversiteId(utilisateur?.id_universite ?? utilisateur?.universite_id ?? null);
    }
  }, [parametres.vue, utilisateur?.id_universite, utilisateur?.universite_id]);

  useEffect(() => { void chargerPlats(); }, [universiteId]);

  function basculerPlat(plat: Plat) {
    if (ids.has(plat.id)) {
      retirerDuPanier(plat.id, typeCommande);
      definirErreur("");
      return;
    }

    const nomCantine = plat.nom_cantine?.trim().toLocaleLowerCase() ?? "";
    const selectionIncompatible = selection.some((article) => (
      !nomCantine ||
      !article.nom_cantine ||
      article.nom_cantine.trim().toLocaleLowerCase() !== nomCantine ||
      (
        article.universite_id != null &&
        plat.universite_id != null &&
        article.universite_id !== plat.universite_id
      )
    ));
    if (selectionIncompatible) {
      definirErreur("Une commande doit contenir les repas d’une seule cantine et université. Retirez la sélection avant de changer d’endroit.");
      return;
    }

    definirErreur("");
    ajouterAuPanier({
      plat_id: plat.id,
      quantite: 1,
      type_commande: typeCommande,
      nom_cantine: plat.nom_cantine,
      universite_id: plat.universite_id
    });
  }

  function choisirUniversite(prochaineId: number | null) {
    const universiteDuPanier = selection[0]?.universite_id;
    if (
      selection.length > 0 &&
      universiteDuPanier != null &&
      prochaineId != null &&
      prochaineId !== universiteDuPanier
    ) {
      definirErreur("Terminez ou retirez les repas sélectionnés avant de choisir une autre université.");
      return;
    }
    definirErreur("");
    definirUniversiteId(prochaineId);
  }

  function ouvrirPaiement() {
    if (!selection.length) return;
    const nomCantine = selection[0].nom_cantine?.trim().toLocaleLowerCase();
    if (
      selection.length > 1 &&
      selection.some((article) =>
        !nomCantine ||
        !article.nom_cantine ||
        article.nom_cantine.trim().toLocaleLowerCase() !== nomCantine ||
        (
          article.universite_id != null &&
          selection[0].universite_id != null &&
          article.universite_id !== selection[0].universite_id
        )
      )
    ) {
      definirErreur("Le panier doit contenir les repas d’une seule cantine et université.");
      return;
    }
    const alias = aliasDestinataire.trim().toUpperCase();
    if (alias && !/^[A-Z0-9._-]{3,30}$/.test(alias)) {
      definirErreurAlias("Alias invalide : 3 à 30 lettres, chiffres, points, tirets ou tirets bas.");
      return;
    }
    if (alias && alias === utilisateur?.profil_etudiant?.alias_recuperation?.trim().toUpperCase()) {
      definirErreurAlias("Vous ne pouvez pas offrir un ticket à votre propre alias.");
      return;
    }
    definirErreurAlias("");
    definirErreur("");
    Keyboard.dismiss();
    routeur.push({
      pathname: "/(etudiant)/paiement",
      params: {
        typeCommande,
        universiteId: universiteId === null ? "toutes" : String(universiteId),
        dateService: dateCible,
        aliasDestinataire: alias
      }
    });
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.ecran}>
      <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView
        contentContainerStyle={[
          stylesCommuns.contenu,
          styles.contenuMenu,
          selection.length ? { paddingBottom: 185 + margesSure.bottom } : null
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl onRefresh={() => void chargerPlats(true)} refreshing={actualisation} tintColor={couleurs.safran} />}
      >
        <Apparition>
          <View style={styles.entete}>
            <RetourAccueilEtudiant />
            <IconeCantine nom="plat" taille={28} />
            <Text style={stylesCommuns.titre}>Menu</Text>
          </View>
        </Apparition>

        <View style={styles.choixJour}>
          {(["AUJOURD_HUI", "DEMAIN"] as const).map((val) => {
            const actif = jour === val;
            return (
              <Pressable key={val} onPress={() => definirJour(val)} style={[styles.onglet, actif && styles.ongletActif]}>
                <IconeCantine nom={val === "AUJOURD_HUI" ? "plat" : "horloge"} opacite={actif ? 1 : 0.55} taille={16} />
                <Text style={[styles.texteOnglet, actif && styles.texteOngletActif]}>
                  {val === "AUJOURD_HUI" ? "Aujourd'hui" : "Demain (J-1)"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.zoneUniversites}>
          <Text style={styles.labelUniversite}>Voir les repas de</Text>
          <View style={styles.rechercheUniversite}>
            <IconeCantine nom="recherche" taille={18} />
            <TextInput
              accessibilityLabel="Rechercher une université par son nom, son sigle ou sa ville"
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={definirRechercheUniversite}
              placeholder="Nom, sigle ou ville"
              placeholderTextColor={couleurs.doux}
              returnKeyType="search"
              style={styles.champRecherche}
              value={rechercheUniversite}
            />
            {rechercheUniversite ? (
              <Pressable
                accessibilityLabel="Effacer la recherche"
                accessibilityRole="button"
                onPress={() => definirRechercheUniversite("")}
                style={styles.effacerRecherche}
              >
                <Text style={styles.texteEffacer}>×</Text>
              </Pressable>
            ) : null}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choixUniversites}>
            {[{ id_universite: null, nom_complet: "Toutes les universités", sigle: "" }, ...universitesFiltrees].map((universite) => {
              const actif = universiteId === universite.id_universite;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: actif }}
                  key={universite.id_universite ?? "toutes"}
                  onPress={() => choisirUniversite(universite.id_universite)}
                  style={[styles.chipUniversite, actif && styles.chipUniversiteActif]}
                >
                  <Text style={[styles.texteChip, actif && styles.texteChipActif]}>
                    {universite.id_universite === null
                      ? universite.nom_complet
                      : `${universite.sigle} · ${universite.nom_complet}`}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {requeteUniversite && universitesFiltrees.length === 0 ? (
            <Text style={styles.aucunResultatUniversite}>Aucune université trouvée. Vérifiez le nom ou le sigle.</Text>
          ) : null}
          {universiteSelectionnee?.ville ? (
            <Text style={styles.localisationUniversite}>{universiteSelectionnee.ville}</Text>
          ) : null}
          {erreurUniversites ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreurUniversites}</Text> : null}
        </View>

        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}

        {chargement ? (
          <ActivityIndicator color={couleurs.safran} size="large" style={{ marginTop: 24 }} />
        ) : platsDuJour.length ? (
          platsDuJour.map((plat, idx) => (
            <Apparition delai={idx * 45} key={plat.id}>
              {universiteId === null && plat.nom_universite ? (
                <View style={styles.etiquetteUniversite}>
                  <Text style={styles.nomUniversite}>{plat.nom_universite}</Text>
                  {plat.localisation_universite ? <Text style={styles.localisationUniversite}>{plat.localisation_universite}</Text> : null}
                </View>
              ) : null}
              <CartePlat onPress={() => basculerPlat(plat)} plat={plat} selectionne={ids.has(plat.id)} />
            </Apparition>
          ))
        ) : (
          <View style={styles.vide}>
            <IconeCantine nom="assiette" taille={54} />
            <Text style={styles.titreVide}>Aucun repas disponible</Text>
            <Text style={styles.texteVide}>Essayez une autre date ou choisissez une autre université.</Text>
          </View>
        )}
      </ScrollView>

      {selection.length ? (
        <Apparition distance={12} style={[styles.barrePanier, { bottom: margesSure.bottom + 10 }]}>
          <View style={styles.resumePanier}>
            <View style={{ flex: 1 }}>
              <Text style={styles.resumeLabel}>{selection.length} plat(s)</Text>
              <Text style={styles.resumePrix}>{formaterMonnaie(total)}</Text>
            </View>
            <View style={{ minWidth: 140 }}>
              <Bouton icone="carte" onPress={ouvrirPaiement} titre="Payer" />
            </View>
          </View>
          <View style={styles.ligneAlias}>
            <IconeCantine nom="cadeau" taille={17} />
            <TextInput
              accessibilityLabel="Alias du destinataire du ticket offert, facultatif"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={30}
              onChangeText={(valeur) => {
                definirAliasDestinataire(valeur);
                definirErreurAlias("");
              }}
              placeholder="Alias étudiant (facultatif)"
              placeholderTextColor={couleurs.doux}
              returnKeyType="done"
              style={styles.champAlias}
              value={aliasDestinataire}
            />
          </View>
          {erreurAlias ? <Text accessibilityRole="alert" style={styles.erreurAlias}>{erreurAlias}</Text> : null}
          <Text style={styles.aideAlias}>L’alias doit être créé dans « Mes tickets » par le destinataire.</Text>
        </Apparition>
      ) : null}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const stylesBase = StyleSheet.create({
  ecran: { flex: 1 },
  contenuMenu: { flexGrow: 1 },
  entete: { alignItems: "center", flexDirection: "row", gap: 10 },
  choixJour: { backgroundColor: couleurs.surfaceDouce, borderRadius: 12, flexDirection: "row", gap: 5, padding: 4 },
  zoneUniversites: { gap: 8 },
  labelUniversite: { color: couleurs.encre, fontSize: 14, fontWeight: "800" },
  rechercheUniversite: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 9, minHeight: 44, paddingHorizontal: 12 },
  champRecherche: { color: couleurs.encre, flex: 1, fontSize: 14, minHeight: 42, paddingVertical: 8 },
  effacerRecherche: { alignItems: "center", height: 28, justifyContent: "center", width: 28 },
  texteEffacer: { color: couleurs.doux, fontSize: 23, lineHeight: 25 },
  choixUniversites: { gap: 8 },
  chipUniversite: { backgroundColor: couleurs.surfaceDouce, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9 },
  chipUniversiteActif: { backgroundColor: couleurs.safran },
  texteChip: { color: couleurs.doux, fontSize: 12, fontWeight: "700" },
  texteChipActif: { color: couleurs.surface },
  aucunResultatUniversite: { color: couleurs.doux, fontSize: 12, paddingVertical: 2, textAlign: "center" },
  localisationUniversite: { color: couleurs.doux, fontSize: 12 },
  etiquetteUniversite: { gap: 2, paddingHorizontal: 3, paddingBottom: 5 },
  nomUniversite: { color: couleurs.encre, fontSize: 13, fontWeight: "800" },
  onglet: { alignItems: "center", borderRadius: 9, flex: 1, flexDirection: "row", gap: 6, justifyContent: "center", paddingVertical: 10 },
  ongletActif: { backgroundColor: couleurs.surface, elevation: 1, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  texteOnglet: { color: couleurs.doux, fontSize: 13, fontWeight: "700" },
  texteOngletActif: { color: couleurs.encre },
  vide: { alignItems: "center", flexGrow: 1, justifyContent: "center", minHeight: 220, paddingHorizontal: 24, paddingVertical: 28 },
  titreVide: { color: couleurs.encre, fontSize: 17, fontWeight: "900", textAlign: "center" },
  texteVide: { color: couleurs.doux, fontSize: 13, lineHeight: 19, maxWidth: 280, textAlign: "center" },
  barrePanier: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 16,
    borderWidth: 1,
    borderTopColor: couleurs.bord,
    elevation: 8,
    gap: 5,
    left: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    position: "absolute",
    right: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10
  },
  resumePanier: { alignItems: "center", flexDirection: "row", gap: 10 },
  resumeLabel: { color: couleurs.doux, fontSize: 12, fontWeight: "600" },
  resumePrix: { color: couleurs.encre, fontSize: 18, fontWeight: "800" },
  ligneAlias: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 10, flexDirection: "row", gap: 7, minHeight: 35, paddingHorizontal: 9 },
  champAlias: { color: couleurs.encre, flex: 1, fontSize: 12, minHeight: 35, paddingVertical: 5 },
  erreurAlias: { color: couleurs.danger, fontSize: 11, lineHeight: 14 },
  aideAlias: { color: couleurs.doux, fontSize: 10, lineHeight: 13 }
});

function normaliserRecherche(valeur: string): string {
  return valeur.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function scoreUniversite(universite: UniversitePublic, requete: string): number {
  if (!requete) return 0;
  const sigle = normaliserRecherche(universite.sigle);
  const nom = normaliserRecherche(universite.nom_complet);
  const ville = normaliserRecherche(universite.ville ?? "");
  if (sigle === requete) return 0;
  if (nom === requete) return 1;
  if (ville === requete) return 2;
  if (sigle.startsWith(requete)) return 3;
  if (nom.startsWith(requete)) return 4;
  if (ville.startsWith(requete)) return 5;
  if (sigle.includes(requete)) return 6;
  if (nom.includes(requete)) return 7;
  return 8;
}
