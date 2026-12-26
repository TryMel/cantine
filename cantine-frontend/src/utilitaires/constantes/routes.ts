import type { RoleUtilisateur } from "@/types";

export const routesRole: Record<RoleUtilisateur, string> = {
  ETUDIANT: "/etudiant/menu",
  DAME_CANTINE: "/cantine/tableau-de-bord",
  ADMIN: "/admin/tableau-de-bord"
};
