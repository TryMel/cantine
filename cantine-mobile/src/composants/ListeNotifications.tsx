import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { IconeCantine } from "@/composants/IconeCantine";
import { EtatVide } from "@/composants/EtatVide";
import {
  listerNotifications,
  marquerNotificationLue,
  marquerToutesNotificationsLues
} from "@/services/serviceNotifications";
import type { NotificationUtilisateur } from "@/services/serviceNotifications";
import { messageErreur } from "@/services/clientApi";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

export function ListeNotifications() {
  const routeur = useRouter();
  const styles = utiliserStylesThematisees(stylesBase);
  const [notifications, definirNotifications] = useState<NotificationUtilisateur[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [erreur, definirErreur] = useState("");

  async function charger(): Promise<void> {
    definirErreur("");
    try {
      definirNotifications(await listerNotifications());
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
    }
  }

  useEffect(() => { void charger(); }, []);

  async function marquerToutLu(): Promise<void> {
    try {
      await marquerToutesNotificationsLues();
      definirNotifications((liste) => liste.map((item) => ({ ...item, est_lue: true })));
    } catch (cause) {
      definirErreur(messageErreur(cause));
    }
  }

  async function ouvrir(notification: NotificationUtilisateur): Promise<void> {
    if (!notification.est_lue) {
      try {
        const maj = await marquerNotificationLue(notification.id);
        definirNotifications((liste) => liste.map((item) => item.id === maj.id ? maj : item));
      } catch (cause) {
        definirErreur(messageErreur(cause));
        return;
      }
    }
    if (notification.lien?.includes("etudiant/tickets")) {
      routeur.push("/(etudiant)/tickets");
    } else if (notification.lien?.includes("cantine/liste-attente")) {
      routeur.push("/(cantine)/liste-attente");
    } else if (notification.lien?.includes("cantine/reversements")) {
      routeur.push("/(cantine)/reversements");
    } else if (notification.lien?.includes("cantine/historique-solde")) {
      routeur.push("/(cantine)/historique-solde");
    } else if (notification.lien?.includes("cantine/solde")) {
      routeur.push("/(cantine)/solde");
    }
  }

  return (
    <View style={styles.liste}>
      {chargement ? <ActivityIndicator color={couleurs.safran} size="large" /> : null}
      {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
      {!chargement && notifications.some((item) => !item.est_lue) ? (
        <Pressable accessibilityRole="button" onPress={() => void marquerToutLu()} style={styles.actionToutLu}>
          <Text style={styles.texteAction}>Tout marquer comme lu</Text>
        </Pressable>
      ) : null}
      {!chargement && notifications.length === 0 && !erreur ? (
        <EtatVide
          description="Les nouvelles informations apparaîtront ici."
          icone="cloche"
          titre="Aucune notification"
        />
      ) : null}
      {notifications.map((notification) => (
        <Pressable
          accessibilityRole="button"
          key={notification.id}
          onPress={() => void ouvrir(notification)}
          style={[styles.carte, !notification.est_lue && styles.nonLue]}
        >
          <View style={styles.icone}><IconeCantine nom={notification.est_lue ? "file" : "attente"} taille={20} /></View>
          <View style={styles.texte}>
            <Text style={styles.titre}>{notification.titre}</Text>
            <Text style={styles.message}>{notification.message}</Text>
            <Text style={styles.date}>{new Date(notification.cree_le).toLocaleString("fr-FR")}</Text>
          </View>
          {!notification.est_lue ? <View style={styles.point} /> : null}
        </Pressable>
      ))}
    </View>
  );
}

const stylesBase = StyleSheet.create({
  liste: { flexGrow: 1, gap: 12 },
  carte: { alignItems: "flex-start", backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 16, borderWidth: 1, flexDirection: "row", gap: 12, padding: 14 },
  nonLue: { borderColor: couleurs.safran, backgroundColor: "#FFF9EC" },
  icone: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 12, height: 40, justifyContent: "center", width: 40 },
  texte: { flex: 1, gap: 4 },
  titre: { color: couleurs.encre, fontSize: 14, fontWeight: "800" },
  message: { color: couleurs.doux, fontSize: 12, lineHeight: 17 },
  date: { color: couleurs.doux, fontSize: 10 },
  point: { backgroundColor: couleurs.safran, borderRadius: 5, height: 9, width: 9 },
  actionToutLu: { alignSelf: "flex-end", padding: 8 },
  texteAction: { color: couleurs.safran, fontSize: 12, fontWeight: "800" }
});
