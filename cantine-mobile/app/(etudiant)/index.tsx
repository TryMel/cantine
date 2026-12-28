import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Apparition } from "@/composants/Apparition";
import { IconeCantine } from "@/composants/IconeCantine";
import { LogoCantine } from "@/composants/LogoCantine";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { messageErreur, urlImageComplete } from "@/services/clientApi";
import { listerMenuPublic } from "@/services/servicePlat";
import type { Plat, TypeCommande } from "@/types";
import { dateService, formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, stylesCommunsBase, utiliserStylesThematisees } from "@/utilitaires/theme";

export default function AccueilEtudiant() {
  const routeur = useRouter();
  const largeurEcran = useWindowDimensions().width;
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const panier = utiliserMagasinAuth((etat) => etat.panier);
  const ajouterAuPanier = utiliserMagasinAuth((etat) => etat.ajouterAuPanier);
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [chargementPlats, definirChargementPlats] = useState(true);
  const [erreurPlats, definirErreurPlats] = useState("");
  const [tentativeChargement, definirTentativeChargement] = useState(0);
  const [indexPlat, definirIndexPlat] = useState(0);
  const [largeurBanniere, definirLargeurBanniere] = useState(Math.max(280, largeurEcran - 40));
  const [imagesIndisponibles, definirImagesIndisponibles] = useState<Set<number>>(() => new Set());
  const styles = utiliserStylesThematisees(stylesBase);
  const aujourdHui = dateService(0);
  const demain = dateService(1);
  const universiteId = utilisateur?.id_universite ?? utilisateur?.universite_id ?? null;
  const platsDisponibles = useMemo(
    () => plats
      .filter((plat) => {
        const stock = Number(plat.quantite_disponible ?? plat.quantite_restante ?? 0);
        return (
          plat.est_disponible !== false &&
          stock > 0 &&
          (plat.date_service === aujourdHui || plat.date_service === demain)
        );
      })
      .sort((a, b) => a.date_service.localeCompare(b.date_service) || a.id - b.id),
    [aujourdHui, demain, plats]
  );

  useEffect(() => {
    let active = true;
    definirChargementPlats(true);
    definirErreurPlats("");
    void listerMenuPublic(universiteId)
      .then((resultat) => {
        if (active) {
          definirPlats(resultat);
          definirIndexPlat(0);
          definirImagesIndisponibles(new Set());
        }
      })
      .catch((cause: unknown) => {
        if (active) definirErreurPlats(messageErreur(cause));
      })
      .finally(() => {
        if (active) definirChargementPlats(false);
      });
    return () => { active = false; };
  }, [tentativeChargement, universiteId]);

  function payerRepas(plat: Plat) {
    const typeCommande: TypeCommande =
      plat.date_service === aujourdHui ? "ACHAT_DIRECT_JOUR_J" : "RESERVATION_J1";
    const selection = panier.filter((article) => article.type_commande === typeCommande);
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
      Alert.alert(
        "Panier déjà commencé",
        "Terminez ou retirez les repas de l’autre cantine avant de payer ce plat."
      );
      return;
    }

    ajouterAuPanier({
      plat_id: plat.id,
      quantite: 1,
      type_commande: typeCommande,
      nom_cantine: plat.nom_cantine,
      universite_id: plat.universite_id
    });
    routeur.push({
      pathname: "/(etudiant)/paiement",
      params: {
        typeCommande,
        universiteId: plat.universite_id == null ? "toutes" : String(plat.universite_id),
        dateService: plat.date_service
      }
    });
  }

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView contentContainerStyle={styles.contenu}>
        <Apparition>
          <View style={styles.enteteEtudiant}>
            <Pressable
              accessibilityLabel="Ouvrir mon profil"
              accessibilityRole="button"
              onPress={() => routeur.push("/(etudiant)/profil")}
              style={styles.identiteEtudiant}
            >
              <LogoCantine taille={48} />
              <Text numberOfLines={1} style={styles.nomEtudiant}>
                {utilisateur?.nom_complet ?? "Étudiant"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Accéder à mon profil"
              accessibilityRole="button"
              onPress={() => routeur.push("/(etudiant)/profil")}
              style={styles.boutonProfil}
            >
              <IconeCantine nom="profil" taille={21} />
            </Pressable>
          </View>
        </Apparition>

        <Apparition delai={20}>
          <Text style={styles.titreBanniere}>Repas disponibles</Text>
          {chargementPlats ? (
            <ActivityIndicator color={couleurs.safran} size="large" style={styles.etatBanniere} />
          ) : erreurPlats ? (
            <View style={styles.etatBanniere}>
              <Text accessibilityRole="alert" style={styles.erreurBanniere}>{erreurPlats}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => definirTentativeChargement((valeur) => valeur + 1)}
                style={styles.boutonReessayer}
              >
                <Text style={styles.texteReessayer}>Réessayer</Text>
              </Pressable>
            </View>
          ) : platsDisponibles.length ? (
            <View
              onLayout={(evenement) => definirLargeurBanniere(evenement.nativeEvent.layout.width)}
              style={styles.zoneBanniere}
            >
              <ScrollView
                horizontal
                onMomentumScrollEnd={(evenement) => {
                  const nouvelIndex = Math.round(
                    evenement.nativeEvent.contentOffset.x / largeurBanniere
                  );
                  definirIndexPlat(Math.min(nouvelIndex, platsDisponibles.length - 1));
                }}
                pagingEnabled
                showsHorizontalScrollIndicator={false}
              >
                {platsDisponibles.map((plat) => {
                  const uriImage = urlImageComplete(plat.url_image);
                  const stock = Number(plat.quantite_disponible ?? plat.quantite_restante);
                  return (
                    <View key={plat.id} style={{ width: largeurBanniere }}>
                      <View style={styles.banniere}>
                        {uriImage && !imagesIndisponibles.has(plat.id) ? (
                          <Image
                            accessibilityLabel={`Photo du plat ${plat.nom}`}
                            onError={() => definirImagesIndisponibles((images) => new Set(images).add(plat.id))}
                            resizeMode="cover"
                            source={{ uri: uriImage }}
                            style={styles.imageBanniere}
                          />
                        ) : (
                          <View style={styles.fondSansImage}>
                            <IconeCantine nom="assiette" taille={64} />
                          </View>
                        )}
                        <View pointerEvents="none" style={styles.voileBanniere} />
                        <View style={styles.contenuBanniere}>
                          <View style={styles.badgeJour}>
                            <Text style={styles.texteBadgeJour}>
                              {plat.date_service === aujourdHui ? "AUJOURD’HUI" : "DEMAIN"}
                            </Text>
                          </View>
                          <View style={styles.basBanniere}>
                            <View style={styles.detailsBanniere}>
                              <Text numberOfLines={1} style={styles.nomPlatBanniere}>{plat.nom}</Text>
                              <Text numberOfLines={1} style={styles.nomCantineBanniere}>
                                {plat.nom_cantine ?? "Cantine"}
                              </Text>
                              <Text style={styles.prixBanniere}>
                                {formaterMonnaie(plat.prix_final ?? plat.prix)}
                                {stock > 0 ? ` · ${stock} disponible(s)` : ""}
                              </Text>
                            </View>
                            <Pressable
                              accessibilityLabel={`Payer le repas ${plat.nom}`}
                              accessibilityRole="button"
                              onPress={() => payerRepas(plat)}
                              style={styles.boutonPayer}
                            >
                              <IconeCantine nom="carte" taille={17} />
                              <Text style={styles.texteBoutonPayer}>Payer</Text>
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
              {platsDisponibles.length > 1 ? (
                <View accessibilityLabel={`Repas ${indexPlat + 1} sur ${platsDisponibles.length}`} style={styles.indicateurs}>
                  {platsDisponibles.map((plat, index) => (
                    <View key={plat.id} style={[styles.indicateur, index === indexPlat && styles.indicateurActif]} />
                  ))}
                </View>
              ) : null}
            </View>
          ) : (
            <View style={styles.etatBanniere}>
              <IconeCantine nom="assiette" taille={32} />
              <Text style={styles.texteEtatBanniere}>Aucun repas disponible pour aujourd’hui ou demain.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => routeur.push({ pathname: "/(etudiant)/menu", params: { vue: "universite" } })}
                style={styles.boutonReessayer}
              >
                <Text style={styles.texteReessayer}>Voir le menu</Text>
              </Pressable>
            </View>
          )}
        </Apparition>

        <Apparition delai={30}>
          <Pressable
            accessibilityRole="button"
            onPress={() => routeur.push({ pathname: "/(etudiant)/menu", params: { vue: "toutes" } })}
            style={styles.actionPrincipale}
          >
            <View style={styles.iconeAction}><IconeCantine nom="plat" taille={25} /></View>
            <View style={styles.texteAction}>
              <Text style={styles.titreAction}>Découvrir les repas</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        </Apparition>

        <Text style={styles.titreSection}>Mes services</Text>
        <View style={styles.grille}>
          <Pressable
            accessibilityRole="button"
            onPress={() => routeur.push({ pathname: "/(etudiant)/menu", params: { vue: "universite" } })}
            style={styles.tuile}
          >
            <IconeCantine nom="plat" taille={32} />
            <Text style={styles.titreTuile}>Menu</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => routeur.push("/(etudiant)/tickets")}
            style={styles.tuile}
          >
            <IconeCantine nom="ticket" taille={32} />
            <Text style={styles.titreTuile}>Mes tickets</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => routeur.push("/(etudiant)/parrainage")}
            style={styles.tuile}
          >
            <IconeCantine nom="parrainage" taille={32} />
            <Text style={styles.titreTuile}>Parrainage</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => routeur.push("/(etudiant)/annonces")}
            style={styles.tuile}
          >
            <IconeCantine nom="promo" taille={32} />
            <Text style={styles.titreTuile}>Annonces</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => routeur.push("/(etudiant)/notifications")}
            style={styles.tuile}
          >
            <IconeCantine nom="file" taille={32} />
            <Text style={styles.titreTuile}>Notifications</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => routeur.push("/(etudiant)/solde")}
            style={styles.tuile}
          >
            <IconeCantine nom="carte" taille={32} />
            <Text style={styles.titreTuile}>Solde</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: { ...stylesCommunsBase.contenu, gap: 18, paddingBottom: 110 },
  enteteEtudiant: { alignItems: "center", flexDirection: "row", gap: 10 },
  identiteEtudiant: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12, minHeight: 52 },
  boutonProfil: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 22, borderWidth: 1, height: 44, justifyContent: "center", width: 44 },
  nomEtudiant: { color: couleurs.encre, flex: 1, fontSize: 18, fontWeight: "900" },
  titreBanniere: { color: couleurs.encre, fontSize: 16, fontWeight: "900", marginBottom: 9 },
  zoneBanniere: { gap: 9 },
  banniere: { backgroundColor: couleurs.surfaceDouce, borderRadius: 20, height: 224, overflow: "hidden", position: "relative" },
  imageBanniere: { height: "100%", position: "absolute", width: "100%" },
  fondSansImage: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, flex: 1, justifyContent: "center" },
  voileBanniere: { backgroundColor: "rgba(0, 0, 0, 0.42)", bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
  contenuBanniere: { flex: 1, justifyContent: "space-between", padding: 14 },
  badgeJour: { alignSelf: "flex-start", backgroundColor: couleurs.feuille, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 6 },
  texteBadgeJour: { color: "#FFFFFF", fontSize: 10, fontWeight: "900", letterSpacing: 0.4 },
  basBanniere: { alignItems: "flex-end", flexDirection: "row", gap: 10 },
  detailsBanniere: { flex: 1, gap: 4 },
  nomPlatBanniere: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  nomCantineBanniere: { color: "#F4F4F5", fontSize: 13, fontWeight: "700" },
  prixBanniere: { color: "#FFFFFF", fontSize: 13, fontWeight: "800", marginTop: 2 },
  boutonPayer: { alignItems: "center", backgroundColor: couleurs.safran, borderRadius: 12, flexDirection: "row", gap: 6, justifyContent: "center", minHeight: 42, paddingHorizontal: 13 },
  texteBoutonPayer: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
  indicateurs: { alignItems: "center", flexDirection: "row", gap: 6, justifyContent: "center" },
  indicateur: { backgroundColor: couleurs.bord, borderRadius: 5, height: 6, width: 6 },
  indicateurActif: { backgroundColor: couleurs.safran, width: 17 },
  etatBanniere: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 16, borderWidth: 1, gap: 10, justifyContent: "center", minHeight: 130, padding: 16 },
  texteEtatBanniere: { color: couleurs.doux, fontSize: 13, textAlign: "center" },
  erreurBanniere: { color: couleurs.danger, fontSize: 13, lineHeight: 19, textAlign: "center" },
  boutonReessayer: { backgroundColor: couleurs.surfaceDouce, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 },
  texteReessayer: { color: couleurs.encre, fontSize: 13, fontWeight: "800" },
  actionPrincipale: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 18, borderWidth: 1, flexDirection: "row", gap: 12, padding: 16 },
  iconeAction: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 14, height: 48, justifyContent: "center", width: 48 },
  texteAction: { flex: 1, gap: 4 },
  titreAction: { color: couleurs.encre, fontSize: 15, fontWeight: "800" },
  chevron: { color: couleurs.safran, fontSize: 28, fontWeight: "800" },
  titreSection: { color: couleurs.encre, fontSize: 16, fontWeight: "900" },
  grille: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tuile: { alignItems: "center", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 14, borderWidth: 1, flexBasis: "47%", flexGrow: 0, gap: 6, justifyContent: "center", minHeight: 84, padding: 10 },
  titreTuile: { color: couleurs.encre, fontSize: 13, fontWeight: "800", textAlign: "center" }
});
