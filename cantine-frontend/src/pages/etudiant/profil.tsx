import { Coquille } from "@/composants/Coquille";
import { utiliserMagasinAuth } from "@/magasins/magasinAuth";

export default function ProfilEtudiant() {
  const utilisateur = utiliserMagasinAuth((etat) => etat.utilisateur);
  return (
    <Coquille>
      <p className="etiquette">Compte</p>
      <h1 className="titre-page">Mon profil</h1>
      <section className="mt-6 max-w-xl rounded-3xl bg-white p-6">
        <dl className="space-y-4">
          <div><dt className="text-sm text-encre/55">Nom complet</dt><dd className="font-semibold">{utilisateur?.nom_complet}</dd></div>
          <div><dt className="text-sm text-encre/55">Adresse courriel</dt><dd className="font-semibold">{utilisateur?.email}</dd></div>
          <div><dt className="text-sm text-encre/55">Matricule</dt><dd className="font-semibold">{utilisateur?.matricule_etudiant || "Non renseigné"}</dd></div>
        </dl>
      </section>
    </Coquille>
  );
}
