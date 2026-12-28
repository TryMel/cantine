import { useEffect, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton } from "@/composants/Bouton";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine } from "@/composants/IconeCantine";
import { RetourAccueilCantine } from "@/composants/RetourAccueilCantine";
import { messageErreur, urlImageComplete } from "@/services/clientApi";
import {
  creerPlat,
  listerCategories,
  listerMesPlats,
  modifierPlat,
  televerserPhoto
} from "@/services/servicePlat";
import type { Categorie, Plat } from "@/types";
import { dateService, formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

type JourPlat = "AUJOURD_HUI" | "DEMAIN";
type VuePlats = "publication" | "publies";

export default function PlatsCantine() {
  const styles = utiliserStylesThematisees(stylesBase);
  const [vue, definirVue] = useState<VuePlats>("publication");
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [categories, definirCategories] = useState<Categorie[]>([]);
  const [categorieId, definirCategorieId] = useState<number | null>(null);
  const [categorieOuverte, definirCategorieOuverte] = useState(false);
  const [nom, definirNom] = useState("");
  const [description, definirDescription] = useState("");
  const [prix, definirPrix] = useState("");
  const [quantite, definirQuantite] = useState("");
  const [jour, definirJour] = useState<JourPlat>("AUJOURD_HUI");
  const [photo, definirPhoto] = useState<string | null>(null);
  const [chargement, definirChargement] = useState(true);
  const [soumissionEnCours, definirSoumissionEnCours] = useState(false);
  const [produitEnPublication, definirProduitEnPublication] = useState<number | null>(null);
  const [erreur, definirErreur] = useState("");
  const [platEnEdition, definirPlatEnEdition] = useState<Plat | null>(null);

  async function charger(): Promise<void> {
    definirChargement(true);
    definirErreur("");
    try {
      const [platsRecus, categoriesRecues] = await Promise.all([
        listerMesPlats(),
        listerCategories()
      ]);
      definirPlats(platsRecus);
      definirCategories(categoriesRecues);
      if (categorieId === null && categoriesRecues.length) {
        definirCategorieId(categoriesRecues[0].id);
      }
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
    }
  }

  useEffect(() => {
    void charger();
  }, []);

  async function choisirImage(source: "camera" | "galerie"): Promise<void> {
    try {
      const permission = source === "camera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          source === "camera" ? "Accès à la caméra" : "Accès aux photos",
          source === "camera"
            ? "Autorisez l'accès à la caméra pour photographier un produit."
            : "Autorisez l'accès aux photos pour choisir une image."
        );
        return;
      }
      const resultat = source === "camera"
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.75 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.75 });
      if (!resultat.canceled && resultat.assets[0]) {
        definirPhoto(resultat.assets[0].uri);
      }
    } catch (cause) {
      Alert.alert("Photo", messageErreur(cause));
    }
  }

  function commencerModification(plat: Plat): void {
    definirPlatEnEdition(plat);
    definirCategorieId(plat.categorie_id);
    definirNom(plat.nom);
    definirDescription(plat.description ?? "");
    definirPrix(String(plat.prix));
    definirQuantite(String(plat.quantite_totale ?? plat.quantite_restante));
    definirJour(plat.date_service === dateService(1) ? "DEMAIN" : "AUJOURD_HUI");
    definirPhoto(null);
    definirErreur("");
    definirVue("publication");
  }

  function annulerModification(): void {
    definirPlatEnEdition(null);
    definirNom("");
    definirDescription("");
    definirPrix("");
    definirQuantite("");
    definirPhoto(null);
    definirErreur("");
    definirVue("publies");
  }

  async function enregistrerPlat(): Promise<void> {
    const montant = Number(prix.trim().replace(",", "."));
    const stock = Number(quantite);
    if (!nom.trim() || categorieId === null || !Number.isFinite(montant) || montant <= 0 ||
      !Number.isInteger(stock) || stock <= 0) {
      definirErreur("Renseignez un nom, une catégorie, un prix positif et une quantité entière.");
      return;
    }

    definirErreur("");
    definirSoumissionEnCours(true);
    try {
      const urlImage = photo
        ? await televerserPhoto(photo)
        : platEnEdition?.url_image ?? null;
      const donnees = {
        categorie_id: categorieId,
        nom: nom.trim(),
        description: description.trim() || null,
        prix: montant,
        date_service: dateService(jour === "AUJOURD_HUI" ? 0 : 1),
        quantite_totale: stock,
        max_par_personne: 1,
        url_image: urlImage
      };
      const edition = platEnEdition;
      if (edition) {
        await modifierPlat(edition.id, donnees);
      } else {
        await creerPlat(donnees);
      }
      definirNom("");
      definirDescription("");
      definirPrix("");
      definirQuantite("");
      definirPhoto(null);
      definirPlatEnEdition(null);
      await charger();
      if (edition) {
        definirVue("publies");
        Alert.alert("Produit modifié", "Les modifications ont été enregistrées.");
      } else {
        Alert.alert("Produit publié", "Le produit est maintenant visible dans votre menu.");
      }
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirSoumissionEnCours(false);
    }
  }

  async function basculerPublication(plat: Plat): Promise<void> {
    const publier = !plat.est_disponible;
    definirErreur("");
    definirProduitEnPublication(plat.id);
    try {
      const resultat = await modifierPlat(plat.id, { est_disponible: publier });
      definirPlats((actuels) =>
        actuels.map((produit) => (produit.id === resultat.id ? resultat : produit))
      );
    } catch (cause) {
      const message = messageErreur(cause);
      definirErreur(message);
      Alert.alert("Publication du produit", message);
    } finally {
      definirProduitEnPublication(null);
    }
  }

  function demanderChangementPublication(plat: Plat): void {
    if (!plat.est_disponible) {
      void basculerPublication(plat);
      return;
    }
    Alert.alert(
      "Dépublier ce produit ?",
      "Il ne sera plus visible dans le menu des étudiants.",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Dépublier", style: "destructive", onPress: () => void basculerPublication(plat) }
      ]
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
        <ScrollView
          contentContainerStyle={[stylesCommuns.contenu, styles.contenu]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.entete}>
            <RetourAccueilCantine />
            <Text style={styles.titreEcran}>Mes produits</Text>
            <View style={styles.onglets}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: vue === "publication" }}
                onPress={() => definirVue("publication")}
                style={[styles.onglet, vue === "publication" && styles.ongletActif]}
              >
                <Text style={[styles.texteOnglet, vue === "publication" && styles.texteOngletActif]}>
                  Ajouter un produit
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: vue === "publies" }}
                onPress={() => definirVue("publies")}
                style={[styles.onglet, vue === "publies" && styles.ongletActif]}
              >
                <Text style={[styles.texteOnglet, vue === "publies" && styles.texteOngletActif]}>
                  Mes produits
                </Text>
              </Pressable>
            </View>
          </View>
          {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}

      {vue === "publication" ? (
        <View style={stylesCommuns.carte}>
          <Text style={styles.titreSection}>
            {platEnEdition ? "Modifier le produit" : "Nouveau produit"}
          </Text>
          <TextInput
            accessibilityLabel="Nom du produit"
            onChangeText={definirNom}
            placeholder="Ex. Jus de gingembre"
            style={stylesCommuns.champ}
            value={nom}
          />
          <TextInput
            accessibilityLabel="Description du produit"
            onChangeText={definirDescription}
            placeholder="Description (facultative)"
            style={[stylesCommuns.champ, styles.description]}
            value={description}
            multiline
          />

          <Text style={styles.libelle}>Catégorie</Text>
          {categories.length ? (
            <>
              <Pressable
                accessibilityLabel="Choisir une catégorie"
                accessibilityRole="button"
                accessibilityState={{ expanded: categorieOuverte }}
                onPress={() => definirCategorieOuverte((ouverte) => !ouverte)}
                style={styles.selecteurCategorie}
              >
                <Text style={categorieId ? styles.texteCategorieChoisie : styles.texteCategoriePlaceholder}>
                  {categories.find((categorie) => categorie.id === categorieId)?.nom ?? "Sélectionner une catégorie"}
                </Text>
                <Text style={styles.chevronCategorie}>{categorieOuverte ? "⌃" : "⌄"}</Text>
              </Pressable>
              {categorieOuverte ? (
                <View style={styles.menuCategories}>
                  {categories.map((categorie, index) => {
                    const selectionnee = categorieId === categorie.id;
                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: selectionnee }}
                        key={categorie.id}
                        onPress={() => {
                          definirCategorieId(categorie.id);
                          definirCategorieOuverte(false);
                        }}
                        style={[
                          styles.optionCategorie,
                          index < categories.length - 1 && styles.separateurCategorie,
                          selectionnee && styles.optionCategorieSelectionnee
                        ]}
                      >
                        <Text style={[styles.texteOptionCategorie, selectionnee && styles.texteOptionCategorieSelectionnee]}>
                          {categorie.nom}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </>
          ) : !erreur ? (
            <EtatVide
              compact
              description="Les catégories seront disponibles dès leur création."
              icone="plat"
              titre="Aucune catégorie"
            />
          ) : null}

          <View style={styles.ligne}>
            <TextInput
              accessibilityLabel="Prix en francs CFA"
              keyboardType="decimal-pad"
              onChangeText={definirPrix}
              placeholder="Prix (FCFA)"
              style={[stylesCommuns.champ, styles.champDemi]}
              value={prix}
            />
            <TextInput
              accessibilityLabel="Quantité disponible"
              keyboardType="number-pad"
              onChangeText={definirQuantite}
              placeholder="Quantité"
              style={[stylesCommuns.champ, styles.champDemi]}
              value={quantite}
            />
          </View>

          <View style={styles.jours}>
            {(["AUJOURD_HUI", "DEMAIN"] as const).map((valeur) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: jour === valeur }}
                key={valeur}
                onPress={() => definirJour(valeur)}
                style={[styles.jour, jour === valeur && styles.jourActif]}
              >
                <Text style={[styles.texteJour, jour === valeur && styles.texteJourActif]}>
                  {valeur === "AUJOURD_HUI" ? "Aujourd'hui" : "Demain"}
                </Text>
              </Pressable>
            ))}
          </View>

          {photo || platEnEdition?.url_image ? (
            <Image
              accessibilityLabel="Aperçu du produit"
              source={{ uri: photo ?? urlImageComplete(platEnEdition?.url_image) ?? undefined }}
              style={styles.apercu}
            />
          ) : null}
          <View style={styles.actionsPhoto}>
            <Pressable
              accessibilityRole="button"
              onPress={() => void choisirImage("camera")}
              style={styles.actionPhoto}
            >
              <IconeCantine nom="appareilPhoto" taille={21} />
              <Text style={styles.texteActionPhoto}>Prendre une photo</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void choisirImage("galerie")}
              style={styles.actionPhoto}
            >
              <IconeCantine nom="photo" taille={21} />
              <Text style={styles.texteActionPhoto}>Choisir une photo</Text>
            </Pressable>
          </View>
          <Bouton
            chargement={soumissionEnCours}
            desactive={!categories.length}
            onPress={() => void enregistrerPlat()}
            titre={platEnEdition ? "Enregistrer les modifications" : "Créer et publier"}
          />
          {platEnEdition ? (
            <Bouton onPress={annulerModification} titre="Annuler" variante="secondaire" />
          ) : null}
        </View>
      ) : null}

      {vue === "publies" ? (
        <>
          <Text style={styles.titreSection}>Mes produits</Text>
          {chargement ? (
            <ActivityIndicator color={couleurs.feuille} size="large" />
          ) : plats.length ? (
            plats.map((plat) => (
              <View key={plat.id} style={stylesCommuns.carte}>
                <View style={styles.ligne}>
                  <Text style={styles.nomPlat}>{plat.nom}</Text>
                  <Text style={styles.prixPlat}>{formaterMonnaie(plat.prix_final ?? plat.prix)}</Text>
                </View>
                <Text style={[styles.etatPublication, plat.est_disponible ? styles.publie : styles.depublie]}>
                  {plat.est_disponible ? "Publié" : "Dépublié"}
                </Text>
                <Text style={stylesCommuns.texte}>
                  {plat.date_service} · {plat.quantite_disponible ?? plat.quantite_restante} disponible(s)
                </Text>
                {plat.description ? <Text style={stylesCommuns.sousTitre}>{plat.description}</Text> : null}
                <Bouton
                  chargement={produitEnPublication === plat.id}
                  desactive={produitEnPublication !== null || (!plat.est_disponible && (
                    (plat.quantite_disponible ?? plat.quantite_restante) <= 0 ||
                    ![dateService(0), dateService(1)].includes(plat.date_service)
                  ))}
                  onPress={() => demanderChangementPublication(plat)}
                  titre={plat.est_disponible ? "Dépublier" : "Publier"}
                  variante={plat.est_disponible ? "danger" : "secondaire"}
                />
                <Bouton
                  onPress={() => commencerModification(plat)}
                  titre="Modifier"
                  variante="secondaire"
                />
              </View>
            ))
          ) : !erreur ? (
            <EtatVide
              actionTitre="Créer un produit"
              description="Publiez votre premier repas pour le rendre visible aux étudiants."
              icone="plat"
              onAction={() => definirVue("publication")}
              titre="Aucun produit publié"
            />
          ) : null}
        </>
      ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: {
    gap: 12,
    paddingTop: 18
  },
  entete: {
    gap: 8
  },
  titreEcran: {
    color: couleurs.encre,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.4
  },
  onglets: {
    flexDirection: "row",
    gap: 8
  },
  onglet: {
    alignItems: "center",
    backgroundColor: couleurs.surfaceDouce,
    borderRadius: 12,
    flex: 1,
    justifyContent: "center",
    minHeight: 42,
    paddingHorizontal: 8
  },
  ongletActif: {
    backgroundColor: couleurs.feuille
  },
  texteOnglet: {
    color: couleurs.encre,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center"
  },
  texteOngletActif: {
    color: couleurs.surface
  },
  titreSection: {
    color: couleurs.encre,
    fontSize: 18,
    fontWeight: "800"
  },
  etatPublication: {
    alignSelf: "flex-start",
    borderRadius: 12,
    fontSize: 12,
    fontWeight: "700",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  publie: {
    backgroundColor: couleurs.succesFond,
    color: couleurs.succes
  },
  depublie: {
    backgroundColor: couleurs.surfaceDouce,
    color: couleurs.doux
  },
  libelle: {
    color: couleurs.doux,
    fontSize: 14,
    fontWeight: "700"
  },
  description: {
    minHeight: 80,
    textAlignVertical: "top"
  },
  selecteurCategorie: {
    alignItems: "center",
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 50,
    paddingHorizontal: 14
  },
  texteCategorieChoisie: {
    color: couleurs.encre,
    fontSize: 14,
    fontWeight: "700"
  },
  texteCategoriePlaceholder: {
    color: couleurs.doux,
    fontSize: 14,
    fontWeight: "600"
  },
  chevronCategorie: {
    color: couleurs.doux,
    fontSize: 20,
    fontWeight: "700"
  },
  menuCategories: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden"
  },
  optionCategorie: {
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  separateurCategorie: {
    borderBottomColor: couleurs.bord,
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  optionCategorieSelectionnee: {
    backgroundColor: couleurs.surfaceDouce
  },
  texteOptionCategorie: {
    color: couleurs.encre,
    fontSize: 14,
    fontWeight: "700"
  },
  texteOptionCategorieSelectionnee: {
    color: couleurs.feuille
  },
  ligne: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  champDemi: {
    flex: 1
  },
  jours: {
    flexDirection: "row",
    gap: 8
  },
  jour: {
    alignItems: "center",
    backgroundColor: couleurs.fond,
    borderColor: couleurs.bord,
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 10
  },
  jourActif: {
    backgroundColor: couleurs.feuille,
    borderColor: couleurs.feuille
  },
  texteJour: {
    color: couleurs.encre,
    fontSize: 13,
    fontWeight: "700"
  },
  texteJourActif: {
    color: couleurs.surface
  },
  apercu: {
    borderRadius: 12,
    height: 180,
    width: "100%"
  },
  actionsPhoto: {
    flexDirection: "row",
    gap: 8
  },
  actionPhoto: {
    alignItems: "center",
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 8
  },
  texteActionPhoto: {
    color: couleurs.encre,
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center"
  },
  nomPlat: {
    color: couleurs.encre,
    flex: 1,
    fontSize: 17,
    fontWeight: "800"
  },
  prixPlat: {
    color: couleurs.feuille,
    fontSize: 16,
    fontWeight: "800"
  }
});
