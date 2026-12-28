import * as Updates from "expo-updates";
import { Alert } from "react-native";

export interface EtatOta {
  disponible: boolean;
  message: string;
}

export async function verifierEtAppliquerOta(silencieux = true): Promise<EtatOta> {
  if (__DEV__) {
    if (!silencieux) {
      Alert.alert(
        "Mode développement",
        "Les mises à jour OTA s'activent automatiquement dans l'application compilée (APK / EAS Update)."
      );
    }
    return { disponible: false, message: "Mode développement (OTA inactif)" };
  }
  try {
    const resultat = await Updates.checkForUpdateAsync();
    if (!resultat.isAvailable) {
      if (!silencieux) {
        Alert.alert("À jour", "Vous utilisez déjà la dernière version de Cantine.");
      }
      return { disponible: false, message: "Application à jour" };
    }
    await Updates.fetchUpdateAsync();
    Alert.alert(
      "Mise à jour prête",
      "Une nouvelle version a été téléchargée. Redémarrer maintenant ?",
      [
        { text: "Plus tard", style: "cancel" },
        {
          text: "Redémarrer",
          onPress: () => {
            void Updates.reloadAsync().catch(() => {
              Alert.alert("Mise à jour", "Le redémarrage a échoué.");
            });
          }
        }
      ]
    );
    return { disponible: true, message: "Mise à jour téléchargée" };
  } catch (cause) {
    const texte =
      cause instanceof Error
        ? cause.message
        : "Impossible de vérifier les mises à jour.";
    if (!silencieux) Alert.alert("Mise à jour OTA", texte);
    return { disponible: false, message: texte };
  }
}
