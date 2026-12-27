import { Redirect } from "expo-router";

import { utiliserMagasinAuth } from "@/magasin/magasinAuth";

export default function AccueilMobile() {
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);

  if (!utilisateur) return <Redirect href="/connexion" />;
  if (utilisateur.role === "ETUDIANT") {
    return <Redirect href="/(etudiant)/menu" />;
  }
  if (utilisateur.role === "DAME_CANTINE") {
    return <Redirect href="/(cantine)/validation" />;
  }
  return <Redirect href="/connexion" />;
}
