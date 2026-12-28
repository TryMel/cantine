import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { Bouton } from "@/composants/Bouton";
import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import { formaterMonnaie } from "@/utilitaires/format";
import { couleurs, stylesCommuns, utiliserStylesThematisees } from "@/utilitaires/theme";

interface ProprietesFormulaireVersement {
  montantDisponible: number;
  telephone: string;
  onDemander: (montant: number) => Promise<void>;
  onOuvrirCompte: () => void;
  onVoirDemandes: () => void;
}

export function FormulaireVersement({
  montantDisponible,
  telephone,
  onDemander,
  onOuvrirCompte,
  onVoirDemandes
}: ProprietesFormulaireVersement) {
  const styles = utiliserStylesThematisees(stylesBase);
  const [montant, definirMontant] = useState("");
  const [envoi, definirEnvoi] = useState(false);
  const [erreur, definirErreur] = useState("");
  const [confirmation, definirConfirmation] = useState("");
  const montantSaisi = Number(montant);

  async function soumettre(): Promise<void> {
    if (!telephone) {
      definirErreur("Renseignez d’abord le téléphone de reversement dans votre compte.");
      return;
    }
    if (!Number.isInteger(montantSaisi) || montantSaisi <= 0) {
      definirErreur("Saisissez un montant entier en FCFA, supérieur à zéro.");
      return;
    }
    if (montantSaisi > montantDisponible) {
      definirErreur(`Le montant dépasse le disponible : ${formaterMonnaie(montantDisponible)}.`);
      return;
    }

    definirErreur("");
    definirConfirmation("");
    definirEnvoi(true);
    try {
      await onDemander(montantSaisi);
      definirMontant("");
      definirConfirmation("Votre demande est envoyée et en attente de validation. Vous recevrez une notification lors de son traitement.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnvoi(false);
    }
  }

  return (
    <View style={styles.carte}>
      <View style={styles.entete}>
        <View style={styles.icone}><IconeCantine nom="sortir" taille={21} /></View>
        <View style={styles.titres}>
          <Text style={styles.titre}>Demander un retrait</Text>
          <Text style={styles.description}>Le montant sera réservé jusqu’à validation par l’administration.</Text>
        </View>
      </View>

      <View style={styles.ligne}>
        <Text style={styles.libelle}>Disponible à retirer</Text>
        <Text style={styles.valeur}>{formaterMonnaie(montantDisponible)}</Text>
      </View>
      <View style={styles.ligne}>
        <Text style={styles.libelle}>Téléphone de réception</Text>
        <Text style={styles.valeur}>{telephone || "Non renseigné"}</Text>
      </View>

      {!telephone ? (
        <Bouton
          icone="profil"
          onPress={onOuvrirCompte}
          titre="Renseigner mon téléphone"
          variante="secondaire"
        />
      ) : null}

      <TextInput
        accessibilityLabel="Montant du versement en francs CFA"
        keyboardType="number-pad"
        maxLength={9}
        onChangeText={(valeur) => {
          definirMontant(valeur);
          definirErreur("");
          definirConfirmation("");
        }}
        placeholder="Montant en FCFA"
        placeholderTextColor={couleurs.doux}
        style={stylesCommuns.champ}
        value={montant}
      />
      <Text style={styles.description}>Maximum disponible : {formaterMonnaie(montantDisponible)}</Text>
      {erreur ? <Text accessibilityRole="alert" style={stylesCommuns.erreur}>{erreur}</Text> : null}
      {confirmation ? <Text accessibilityLiveRegion="polite" style={styles.confirmation}>{confirmation}</Text> : null}

      <Bouton
        chargement={envoi}
        desactive={!telephone || !Number.isInteger(montantSaisi) || montantSaisi <= 0 || montantSaisi > montantDisponible}
        icone="sortir"
        onPress={() => void soumettre()}
        titre="Envoyer la demande"
      />
      <Bouton
        onPress={onVoirDemandes}
        titre="Voir mes demandes Cash"
        variante="secondaire"
      />
    </View>
  );
}

const stylesBase = StyleSheet.create({
  carte: { backgroundColor: couleurs.surface, borderColor: couleurs.bord, borderRadius: 18, borderWidth: 1, gap: 13, padding: 16 },
  entete: { alignItems: "center", flexDirection: "row", gap: 11 },
  icone: { alignItems: "center", backgroundColor: couleurs.surfaceDouce, borderRadius: 12, height: 42, justifyContent: "center", width: 42 },
  titres: { flex: 1, gap: 3 },
  titre: { color: couleurs.encre, fontSize: 15, fontWeight: "900" },
  description: { color: couleurs.doux, fontSize: 12, lineHeight: 18 },
  ligne: { alignItems: "center", borderTopColor: couleurs.bord, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
  libelle: { color: couleurs.doux, flex: 1, fontSize: 12 },
  valeur: { color: couleurs.encre, fontSize: 13, fontWeight: "800" },
  confirmation: { backgroundColor: couleurs.succesFond, borderRadius: 12, color: couleurs.succes, fontSize: 13, fontWeight: "700", lineHeight: 19, paddingHorizontal: 13, paddingVertical: 11 }
});
