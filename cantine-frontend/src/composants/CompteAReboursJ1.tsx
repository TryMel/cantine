import { useEffect, useState } from "react";

import { IconeCantine } from "@/composants/IconeCantine";

interface Proprietes {
  heureLimite: string;
}

function calculerRestant(heureLimite: string): { ouvert: boolean; texte: string } {
  const [hStr, mStr] = heureLimite.split(":");
  const cible = new Date();
  cible.setHours(Number(hStr ?? 20), Number(mStr ?? 0), 0, 0);
  const diffMs = cible.getTime() - Date.now();
  if (diffMs <= 0) return { ouvert: false, texte: `Fermé pour demain (${heureLimite})` };
  const s = Math.floor(diffMs / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return { ouvert: true, texte: `Demain ouvert encore ${h}h${String(m).padStart(2, "0")}` };
}

export function CompteAReboursJ1({ heureLimite }: Proprietes) {
  const [etat, definirEtat] = useState<{ ouvert: boolean; texte: string } | null>(null);

  useEffect(() => {
    definirEtat(calculerRestant(heureLimite));
    const id = window.setInterval(() => definirEtat(calculerRestant(heureLimite)), 30000);
    return () => window.clearInterval(id);
  }, [heureLimite]);

  if (!etat) return null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        etat.ouvert ? "bg-amber-100 text-amber-900" : "bg-rose-100 text-rose-900"
      }`}
    >
      <IconeCantine nom={etat.ouvert ? "horloge" : "verrou"} taille={15} />
      <span className="tabular-nums">{etat.texte}</span>
    </span>
  );
}
