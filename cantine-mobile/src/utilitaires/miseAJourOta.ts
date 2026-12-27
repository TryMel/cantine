import * as Updates from "expo-updates";
import { Alert } from "react-native";

export async function verifierEtAppliquerOta(silencieux = true): Promise<void> {
  if (__DEV__) return;
  try {
    const resultat = await Updates.checkForUpdateAsync();
    if (!resultat.isAvailable) return;
    await Updates.fetchUpdateAsync();
    Alert.alert(
      "Mise à jour disponible",
      "Nouvelle mise à jour disponible. Redémarrer maintenant ?",
      [
        { text: "Plus tard", style: "cancel" },
        {
          text: "Redémarrer",
          onPress: () => {
            void Updates.reloadAsync().catch(() => {
              Alert.alert("Mise à jour", "Le redémarrage de l'application a échoué.");
            });
          }
        }
      ]
    );
  } catch (cause) {
    if (!silencieux) {
      Alert.alert(
        "Mise à jour",
        cause instanceof Error
          ? cause.message
          : "Impossible de vérifier les mises à jour pour le moment."
      );
    }
  }
}
