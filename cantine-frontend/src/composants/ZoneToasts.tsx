import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinToast } from "@/magasins/magasinToast";

export function ZoneToasts() {
  const toasts = utiliserMagasinToast((etat) => etat.toasts);
  const fermer = utiliserMagasinToast((etat) => etat.fermer);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-xs flex-col gap-2 md:bottom-5 md:right-5"
    >
      {toasts.map((toast) => {
        const style =
          toast.type === "erreur"
            ? "bg-corail text-white"
            : toast.type === "info"
              ? "bg-encre text-white"
              : "bg-basilic text-white";
        const icone = toast.type === "erreur" ? "erreur" : toast.type === "info" ? "aide" : "valider";

        return (
          <div
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-md animate-apparait ${style}`}
            key={toast.id}
            role={toast.type === "erreur" ? "alert" : "status"}
          >
            <IconeCantine nom={icone} taille={18} />
            <span className="flex-1">{toast.message}</span>
            <button
              aria-label="Fermer"
              className="opacity-75 hover:opacity-100"
              onClick={() => fermer(toast.id)}
              type="button"
            >
              Fermer
            </button>
          </div>
        );
      })}
    </div>
  );
}
