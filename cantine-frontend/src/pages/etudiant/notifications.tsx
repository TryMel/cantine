import { Coquille } from "@/composants/Coquille";
import { ListeNotifications } from "@/composants/ListeNotifications";
import { IconeCantine } from "@/composants/IconeCantine";

export default function NotificationsEtudiant() {
  return (
    <Coquille>
      <h1 className="titre-page mb-5 flex items-center gap-2">
        <IconeCantine nom="file" taille={30} /> Notifications
      </h1>
      <ListeNotifications />
    </Coquille>
  );
}
