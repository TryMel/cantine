interface Proprietes {
  texte?: string;
  variante?: "cartes" | "liste" | "kpi";
  nombre?: number;
}

export function EtatChargement({
  texte = "Chargement…",
  variante = "cartes",
  nombre = 3
}: Proprietes) {
  if (variante === "kpi") {
    return (
      <div aria-busy="true" aria-label={texte} className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: nombre }).map((_, idx) => (
          <div className="carte space-y-2 p-5" key={idx}>
            <div className="squelette h-4 w-24" />
            <div className="squelette h-8 w-32" />
          </div>
        ))}
      </div>
    );
  }
  if (variante === "liste") {
    return (
      <div aria-busy="true" aria-label={texte} className="space-y-3">
        {Array.from({ length: nombre }).map((_, idx) => (
          <div className="carte flex items-center justify-between gap-4 p-4" key={idx}>
            <div className="flex-1 space-y-2">
              <div className="squelette h-4 w-2/3" />
              <div className="squelette h-3 w-1/3" />
            </div>
            <div className="squelette h-8 w-20" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div aria-busy="true" aria-label={texte} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: nombre }).map((_, idx) => (
        <div className="carte overflow-hidden" key={idx}>
          <div className="squelette aspect-[16/10] w-full rounded-none" />
          <div className="space-y-2.5 p-4">
            <div className="squelette h-5 w-2/3" />
            <div className="squelette h-4 w-1/2" />
            <div className="squelette h-10 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
