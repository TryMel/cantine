import { useCallback, useEffect, useMemo, useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { IconeCantine } from "@/composants/IconeCantine";
import { messageErreur } from "@/services/clientApi";
import { enregistrerHoraire, listerHoraires } from "@/services/serviceHoraires";
import type { HoraireService } from "@/services/serviceHoraires";

function formaterJour(annee: number, mois: number, jour: number): string {
  return `${annee}-${String(mois + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}

export default function HorairesCantine() {
  const [moisCourant, definirMoisCourant] = useState(() => {
    const maintenant = new Date();
    return new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
  });
  const [horaires, definirHoraires] = useState<HoraireService[]>([]);
  const [jourChoisi, definirJourChoisi] = useState("");
  const [ouvert, definirOuvert] = useState(true);
  const [debut, definirDebut] = useState("11:00");
  const [fin, definirFin] = useState("14:00");
  const [chargement, definirChargement] = useState(true);
  const [enregistrement, definirEnregistrement] = useState(false);
  const [erreur, definirErreur] = useState("");
  const [confirmation, definirConfirmation] = useState("");

  const charger = useCallback(async (): Promise<void> => {
    definirErreur("");
    try {
      const liste = await listerHoraires(moisCourant.getFullYear(), moisCourant.getMonth() + 1);
      definirHoraires(liste);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirChargement(false);
    }
  }, [moisCourant]);

  useEffect(() => { void charger(); }, [charger]);

  const jours = useMemo(() => {
    const nombre = new Date(moisCourant.getFullYear(), moisCourant.getMonth() + 1, 0).getDate();
    const decalage = new Date(moisCourant.getFullYear(), moisCourant.getMonth(), 1).getDay();
    return [...Array(decalage).fill(null), ...Array.from({ length: nombre }, (_, index) => index + 1)];
  }, [moisCourant]);

  const aujourdHui = formaterJour(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
  const libelleMois = moisCourant.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  function choisirJour(jour: number): void {
    const dateService = formaterJour(moisCourant.getFullYear(), moisCourant.getMonth(), jour);
    const horaire = horaires.find((item) => item.date_service === dateService);
    definirJourChoisi(dateService);
    definirOuvert(horaire?.est_ouvert ?? true);
    definirDebut(horaire?.heure_debut?.slice(0, 5) ?? "11:00");
    definirFin(horaire?.heure_fin?.slice(0, 5) ?? "14:00");
    definirErreur("");
    definirConfirmation("");
  }

  async function enregistrer(): Promise<void> {
    if (!jourChoisi) return;
    definirErreur("");
    definirConfirmation("");
    definirEnregistrement(true);
    try {
      const horaire = await enregistrerHoraire({
        date_service: jourChoisi,
        est_ouvert: ouvert,
        heure_debut: ouvert ? debut : null,
        heure_fin: ouvert ? fin : null
      });
      definirHoraires((liste) => [...liste.filter((item) => item.date_service !== jourChoisi), horaire]);
      definirConfirmation("Horaire enregistré.");
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnregistrement(false);
    }
  }

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="horloge" taille={30} /> Horaires de service</h1>
      <p className="mt-2 text-sm text-encre/65">Sélectionnez une date pour définir les heures d’ouverture de votre cantine.</p>
      {erreur && <p className="message-erreur mt-4" role="alert">{erreur}</p>}
      <section className="carte mt-5 p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button aria-label="Mois précédent" className="bouton-contour px-3 py-1" onClick={() => { definirJourChoisi(""); definirMoisCourant((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1)); }} type="button">‹</button>
          <h2 className="text-lg font-extrabold capitalize">{libelleMois}</h2>
          <button aria-label="Mois suivant" className="bouton-contour px-3 py-1" onClick={() => { definirJourChoisi(""); definirMoisCourant((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1)); }} type="button">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"].map((jour) => (
            <div className="py-2 text-center text-xs font-bold text-encre/55" key={jour}>{jour}</div>
          ))}
          {jours.map((jour, index) => {
            if (jour === null) return <div aria-hidden="true" className="h-14" key={`vide-${index}`} />;
            const dateService = formaterJour(moisCourant.getFullYear(), moisCourant.getMonth(), jour);
            const horaire = horaires.find((item) => item.date_service === dateService);
            const passe = dateService < aujourdHui;
            return (
              <button
                aria-pressed={jourChoisi === dateService}
                className={`flex h-14 flex-col items-center justify-center rounded-xl text-sm font-bold transition ${jourChoisi === dateService ? "bg-encre text-white" : horaire?.est_ouvert === false ? "bg-rose-50 text-corail" : "hover:bg-sable"} ${passe ? "cursor-not-allowed opacity-35" : ""}`}
                disabled={passe}
                key={dateService}
                onClick={() => choisirJour(jour)}
                type="button"
              >
                {jour}
                {horaire && <span aria-label={horaire.est_ouvert ? "Ouvert" : "Fermé"} className={`mt-1 h-1.5 w-1.5 rounded-full ${horaire.est_ouvert ? "bg-basilic" : "bg-corail"}`} />}
              </button>
            );
          })}
        </div>
        {chargement && <p className="mt-3 text-center text-sm text-encre/55">Chargement…</p>}
      </section>
      {jourChoisi && (
        <section className="carte mt-4 space-y-4 p-5">
          <h2 className="text-base font-extrabold capitalize">
            {new Date(`${jourChoisi}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
          </h2>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input checked={ouvert} onChange={(event) => definirOuvert(event.target.checked)} type="checkbox" />
            Cantine ouverte ce jour
          </label>
          {ouvert && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="champ">Heure de début<input onChange={(event) => definirDebut(event.target.value)} required type="time" value={debut} /></label>
              <label className="champ">Heure de fin<input onChange={(event) => definirFin(event.target.value)} required type="time" value={fin} /></label>
            </div>
          )}
          {confirmation && <p className="message-succes">{confirmation}</p>}
          <button className="bouton-primaire w-full" disabled={enregistrement} onClick={() => void enregistrer()} type="button">
            {enregistrement ? "Enregistrement…" : "Enregistrer l’horaire"}
          </button>
        </section>
      )}
    </Coquille>
  );
}
