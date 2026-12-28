import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";

import { Apparition } from "@/composants/Apparition";
import { EtatVide } from "@/composants/EtatVide";
import { IconeCantine } from "@/composants/IconeCantine";
import { LogoCantine } from "@/composants/LogoCantine";
import { utiliserMagasinAuth } from "@/magasin/magasinAuth";
import { couleurs, stylesCommuns, stylesCommunsBase, utiliserStylesThematisees } from "@/utilitaires/theme";

const services = [
  {
    titre: "Valider",
    icone: "valider",
    route: "/(cantine)/validation"
  },
  {
    titre: "File d’attente",
    icone: "file",
    route: "/(cantine)/liste-attente"
  },
  {
    titre: "Produits",
    icone: "cuisiniere",
    route: "/(cantine)/plats"
  },
  {
    titre: "Solde",
    icone: "solde",
    route: "/(cantine)/solde"
  },
  {
    titre: "Notifications",
    icone: "cloche",
    route: "/(cantine)/notifications"
  },
  {
    titre: "Horaires",
    icone: "horloge",
    route: "/(cantine)/horaires"
  }
] as const;

export default function AccueilCantine() {
  const styles = utiliserStylesThematisees(stylesBase);
  const routeur = useRouter();
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  const codeCantine = utilisateur?.code_cantine?.trim();

  return (
    <SafeAreaView edges={["top"]} style={stylesCommuns.ecran}>
      <ScrollView contentContainerStyle={styles.contenu}>
        <Apparition>
          <View style={styles.entete}>
            <LogoCantine taille={48} />
            <Text numberOfLines={1} style={styles.nomDame}>
              {utilisateur?.nom_complet ?? "Espace cantine"}
            </Text>
            <Pressable
              accessibilityLabel="Ouvrir le compte de la cantine"
              accessibilityRole="button"
              onPress={() => routeur.push("/(cantine)/compte")}
              style={styles.boutonCompte}
            >
              <IconeCantine nom="profil" taille={21} />
            </Pressable>
          </View>
        </Apparition>

        <Apparition delai={30}>
          <View style={styles.carteQr}>
            <Text style={styles.titreQr}>QR code de la cantine</Text>
            <View style={styles.zoneQr}>
              {codeCantine ? (
                <QRCode
                  backgroundColor={couleurs.surface}
                  color={couleurs.encre}
                  size={132}
                  value={codeCantine}
                />
              ) : (
                <EtatVide
                  compact
                  description="Le code sera visible après le chargement du compte."
                  icone="erreur"
                  titre="Code cantine indisponible"
                />
              )}
            </View>
            {codeCantine ? <Text selectable style={styles.codeCantine}>{codeCantine}</Text> : null}
          </View>
        </Apparition>

        <Text style={styles.titreServices}>Services</Text>
        <View style={styles.grille}>
          {services.map((service) => (
            <Pressable
              accessibilityRole="button"
              key={service.titre}
              onPress={() => routeur.push(service.route)}
              style={({ pressed }) => [styles.tuile, pressed && styles.tuileAppuye]}
            >
              <IconeCantine nom={service.icone} taille={40} />
              <Text style={styles.nomService}>{service.titre}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesBase = StyleSheet.create({
  contenu: {
    ...stylesCommunsBase.contenu,
    gap: 18,
    paddingBottom: 110
  },
  entete: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12
  },
  nomDame: {
    color: couleurs.encre,
    flex: 1,
    fontSize: 18,
    fontWeight: "900"
  },
  boutonCompte: {
    alignItems: "center",
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  carteQr: {
    alignItems: "center",
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 22,
    borderWidth: 1,
    gap: 12,
    padding: 18
  },
  titreQr: {
    color: couleurs.encre,
    fontSize: 16,
    fontWeight: "800"
  },
  zoneQr: {
    alignItems: "center",
    backgroundColor: couleurs.surface,
    borderRadius: 12,
    justifyContent: "center",
    minHeight: 132,
    minWidth: 132,
    padding: 8
  },
  codeCantine: {
    color: couleurs.feuille,
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1.5
  },
  titreServices: {
    color: couleurs.encre,
    fontSize: 16,
    fontWeight: "900"
  },
  grille: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  tuile: {
    alignItems: "center",
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 14,
    borderWidth: 1,
    flexBasis: "47%",
    flexGrow: 0,
    gap: 6,
    justifyContent: "center",
    minHeight: 96,
    padding: 10
  },
  tuileAppuye: {
    opacity: 0.7
  },
  nomService: {
    color: couleurs.encre,
    fontSize: 13,
    fontWeight: "800",
    textAlign: "center"
  }
});
