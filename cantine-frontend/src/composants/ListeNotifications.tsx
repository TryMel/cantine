import { useEffect, useState } from "react";
import { useRouter } from "next/router";

import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import {
  listerNotifications,
  marquerNotificationLue,
  marquerToutesNotificationsLues
} from "@/services/serviceNotifications";
import type { NotificationUtilisateur } from "@/services/serviceNotifications";

export function ListeNotifications() {
  const routeur = useRouter();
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
    if (notification.lien) await routeur.push(notification.lien);
  }

  return (
    <section className="space-y-3">
      {erreur && <p className="message-erreur" role="alert">{erreur}</p>}
      {notifications.some((item) => !item.est_lue) && (
        <div className="flex justify-end">
          <button className="text-sm font-bold text-safran hover:underline" onClick={() => void marquerToutLu()} type="button">
            Tout marquer comme lu
          </button>
        </div>
      )}
      {chargement && <div className="carte p-5 text-sm text-encre/60">Chargement des notifications…</div>}
      {!chargement && notifications.length === 0 && !erreur && (
        <div className="carte flex flex-col items-center gap-3 p-10 text-center text-sm text-encre/60">
          <IconeCantine nom="file" taille={40} />
          Aucune notification pour le moment.
        </div>
      )}
      {notifications.map((notification) => (
        <button
          className={`carte flex w-full items-start gap-3 p-4 text-left transition hover:border-safran ${notification.est_lue ? "" : "border-safran bg-amber-50/60"}`}
          key={notification.id}
          onClick={() => void ouvrir(notification)}
          type="button"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sable">
            <IconeCantine nom={notification.est_lue ? "file" : "attente"} taille={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">{notification.titre}</span>
            <span className="mt-1 block text-sm text-encre/70">{notification.message}</span>
            <span className="mt-2 block text-xs text-encre/50">{new Date(notification.cree_le).toLocaleString("fr-FR")}</span>
          </span>
          {!notification.est_lue && <span aria-label="Non lue" className="mt-1 h-2.5 w-2.5 rounded-full bg-safran" />}
        </button>
      ))}
    </section>
  );
}
