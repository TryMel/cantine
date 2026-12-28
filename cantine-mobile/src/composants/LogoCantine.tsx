import { Image } from "react-native";

interface Proprietes {
  taille?: number;
}

export function LogoCantine({ taille = 40 }: Proprietes) {
  return (
    <Image
      accessibilityLabel="Logo Cantine"
      source={require("../../assets/icon.png")}
      style={{ borderRadius: taille / 2, height: taille, width: taille }}
    />
  );
}
