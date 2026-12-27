import { useEffect, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Bouton } from "@/composants/Bouton";
import { messageErreur } from "@/services/clientApi";
import {
  creerPlat,
  listerCategories,
  listerMesPlats,
  televerserPhoto
} from "@/services/servicePlat";
import type { Categorie, Plat } from "@/types";
import { dateService, formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns } from "@/utilitaires/theme";

type JourPlat = "AUJOURD_HUI" | "DEMAIN";

export default function PlatsCantine() {
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [categories, definirCategories] = useState<Categorie[]>([]);
  const [categorieId, definirCategorieId] = useState<number | null>(null);
  const [nom, definirNom] = useState("");
  const [description, definirDescription] = useState("");
  const [prix, definirPrix] = useState("");
  const [quantite, definirQuantite] = useState("");
  const [jour, definirJour] = useState<JourPlat>("AUJOURD_HUI");
  const [photo, definirPhoto] = useState<string | null>(null);
  const [chargement, definirChargement] = useState(true);
  const [soumissionEnCours, definirSoumissionEnCours] = useState(false);
  const [erreur, definirErreur] = useState("");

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

  async function choisirPhoto(): Promise<void> {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Accès à la caméra", "Autorisez l'accès à la caméra pour photographier un plat.");
        return;
      }
      const resultat = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.75
      });
      if (!resultat.canceled && resultat.assets[0]) {
        definirPhoto(resultat.assets[0].uri);
      }
    } catch (cause) {
      Alert.alert("Photo", messageErreur(cause));
    }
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
      const urlImage = photo ? await televerserPhoto(photo) : null;
      await creerPlat({
        categorie_id: categorieId,
        nom: nom.trim(),
        description: description.trim() || null,
        prix: montant,
        date_service: dateService(jour === "AUJOURD_HUI" ? 0 : 1),
        quantite_totale: stock,
        max_par_personne: 1,
        url_image: urlImage
      });
      definirNom("");
      definirDescription("");
      definirPrix("");
      definirQuantite("");
      definirPhoto(null);
      await charger();
      Alert.alert("Plat créé", "Le plat est maintenant disponible dans votre menu.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirSoumissionEnCours(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={stylesCommuns.contenu} keyboardShouldPersistTaps="handled">
      <Text style={stylesCommuns.titre}>Mes plats</Text>
      <Text style={stylesCommuns.sousTitre}>Ajoutez un plat et consultez les plats déjà publiés.</Text>

      <View style={stylesCommuns.carte}>
        <Text style={styles.titreSection}>Nouveau plat</Text>
        <TextInput
          accessibilityLabel="Nom du plat"
          onChangeText={definirNom}
          placeholder="Nom du plat"
          style={stylesCommuns.champ}
          value={nom}
        />
        <TextInput
          accessibilityLabel="Description du plat"
          onChangeText={definirDescription}
          placeholder="Description (facultative)"
          style={[stylesCommuns.champ, styles.description]}
          value={description}
          multiline
        />

        <Text style={styles.libelle}>Catégorie</Text>
        {categories.length ? (
          <View style={styles.categories}>
            {categories.map((categorie) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: categorieId === categorie.id }}
                key={categorie.id}
                onPress={() => definirCategorieId(categorie.id)}
                style={[styles.categorie, categorieId === categorie.id && styles.categorieActive]}
              >
                <Text style={[styles.texteCategorie, categorieId === categorie.id && styles.texteCategorieActif]}>
                  {categorie.nom}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={stylesCommuns.sousTitre}>Aucune catégorie disponible.</Text>
        )}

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
              <Text style={[styles.texteJour, jour === valeur && styles.texteCategorieActif]}>
                {valeur === "AUJOURD_HUI" ? "Aujourd'hui" : "Demain"}
              </Text>
            </Pressable>
          ))}
        </View>

        {photo ? <Image accessibilityLabel="Aperçu du plat" source={{ uri: photo }} style={styles.apercu} /> : null}
        <Bouton onPress={() => void choisirPhoto()} titre={photo ? "Changer la photo" : "Photographier le plat"} variante="secondaire" />
        {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
        <Bouton
          chargement={soumissionEnCours}
          desactive={!categories.length}
          onPress={() => void enregistrerPlat()}
          titre="Créer le plat"
        />
      </View>

      <Text style={styles.titreSection}>Plats publiés</Text>
      {chargement ? (
        <ActivityIndicator color={couleurs.feuille} size="large" />
      ) : plats.length ? (
        plats.map((plat) => (
          <View key={plat.id} style={stylesCommuns.carte}>
            <View style={styles.ligne}>
              <Text style={styles.nomPlat}>{plat.nom}</Text>
              <Text style={styles.prixPlat}>{formaterMonnaie(plat.prix_final ?? plat.prix)}</Text>
            </View>
            <Text style={stylesCommuns.texte}>
              {plat.date_service} · {plat.quantite_disponible ?? plat.quantite_restante} part(s) disponible(s)
            </Text>
            {plat.description ? <Text style={stylesCommuns.sousTitre}>{plat.description}</Text> : null}
          </View>
        ))
      ) : (
        <View style={stylesCommuns.carte}>
          <Text style={stylesCommuns.texte}>Aucun plat publié.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  titreSection: {
    color: couleurs.encre,
    fontSize: 18,
    fontWeight: "800"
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
  categories: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  categorie: {
    backgroundColor: couleurs.fond,
    borderColor: couleurs.bord,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  categorieActive: {
    backgroundColor: couleurs.feuille,
    borderColor: couleurs.feuille
  },
  texteCategorie: {
    color: couleurs.encre,
    fontSize: 13,
    fontWeight: "700"
  },
  texteCategorieActif: {
    color: couleurs.surface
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
  apercu: {
    borderRadius: 12,
    height: 180,
    width: "100%"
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
