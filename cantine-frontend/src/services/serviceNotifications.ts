import { clientApi } from "@/services/clientApi";

export interface NotificationUtilisateur {
  id: number;
  type_notification: string;
  titre: string;
  message: string;
  lien: string | null;
  est_lue: boolean;
  cree_le: string;
}

export async function listerNotifications(): Promise<NotificationUtilisateur[]> {
  const { data } = await clientApi.get<NotificationUtilisateur[]>("/api/v1/notifications/");
  return data;
}

export async function marquerNotificationLue(id: number): Promise<NotificationUtilisateur> {
  const { data } = await clientApi.patch<NotificationUtilisateur>(
    `/api/v1/notifications/${id}/lecture`
  );
  return data;
}

export async function marquerToutesNotificationsLues(): Promise<void> {
  await clientApi.post("/api/v1/notifications/lecture-tout");
}
