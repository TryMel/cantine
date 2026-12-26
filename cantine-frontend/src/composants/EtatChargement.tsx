export function EtatChargement({ texte = "Chargement…" }: { texte?: string }) {
  return (
    <div aria-live="polite" className="animate-pulse rounded-3xl bg-white p-8 text-sm text-encre/60">
      {texte}
    </div>
  );
}
