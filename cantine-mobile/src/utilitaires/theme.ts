import { StyleSheet } from "react-native";

export const couleurs = {
  fond: "#FAF7F2",
  surface: "#FFFFFF",
  encre: "#1F1A17",
  feuille: "#167451",
  safran: "#C84B20",
  bord: "#E7E0D5",
  doux: "#6C655D",
  danger: "#A62D2D",
  succes: "#176B45"
};

export const stylesCommuns = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: couleurs.fond
  },
  contenu: {
    padding: 18,
    gap: 14
  },
  titre: {
    color: couleurs.encre,
    fontSize: 25,
    fontWeight: "800"
  },
  sousTitre: {
    color: couleurs.doux,
    fontSize: 14,
    lineHeight: 20
  },
  carte: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 16
  },
  champ: {
    backgroundColor: couleurs.surface,
    borderColor: couleurs.bord,
    borderRadius: 12,
    borderWidth: 1,
    color: couleurs.encre,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 11
  },
  texte: {
    color: couleurs.encre,
    fontSize: 15
  },
  erreur: {
    color: couleurs.danger,
    fontSize: 14,
    lineHeight: 20
  }
});
