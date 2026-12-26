import { useEffect, useState } from "react";

import { CartePlat } from "@/composants/CartePlat";
import { Coquille } from "@/composants/Coquille";
import { EtatChargement } from "@/composants/EtatChargement";
import { utiliserMagasinPanier } from "@/magasins/magasinPanier";
import { listerPlats } from "@/services/servicePlat";
import { messageErreur } from "@/services/clientApi";
import type { Plat } from "@/types";

function dateLocale(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function MenuEtudiant() {
  const [demain, definirDemain] = useState(false);
  const [plats, definirPlats] = useState<Plat[]>([]);
  const [chargement, definirChargement] = useState(true);
  const [erreur, definirErreur] = useState("");
  const ajouter = utiliserMagasinPanier((etat) => etat.ajouter);
  const definirType = utiliserMagasinPanier((etat) => etat.definirType);
  const jourService = new Date();
  if (demain) jourService.setDate(jourService.getDate() + 1);
  const dateService = dateLocale(jourService);

  useEffect(() => {
    let actif = true;
    definirChargement(true);
    void listerPlats(dateService)
      .then((resultat) => { if (actif) definirPlats(resultat); })
      .catch((cause: unknown) => { if (actif) definirErreur(messageErreur(cause)); })
      .finally(() => { if (actif) definirChargement(false); });
    return () => { actif = false; };
  }, [dateService]);

  function ajouterAuPanier(plat: Plat) {
    definirType(demain ? "RESERVATION_J1" : "ACHAT_DIRECT_JOUR_J");
    ajouter(plat);
  }

  return (
    <Coquille>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="etiquette">Au menu</p><h1 className="titre-page">Choisissez votre repas</h1></div>
        <div className="flex rounded-full bg-white p-1 shadow-sm">
          <button className={`onglet ${!demain ? "onglet-actif" : ""}`} onClick={() => definirDemain(false)}>Aujourd&apos;hui</button>
          <button className={`onglet ${demain ? "onglet-actif" : ""}`} onClick={() => definirDemain(true)}>Demain</button>
        </div>
      </div>
      {erreur && <p className="message-erreur mb-5">{erreur}</p>}
      {chargement ? <EtatChargement texte="Préparation du menu…" /> : plats.length === 0 ? (
        <p className="rounded-3xl bg-white p-8 text-encre/60">Aucun plat disponible pour cette date.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plats.map((plat) => <CartePlat action={() => ajouterAuPanier(plat)} key={plat.id} plat={plat} />)}
        </div>
      )}
    </Coquille>
  );
}
