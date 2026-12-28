import { useEffect, useState } from "react";

import { IconeCantine } from "@/composants/IconeCantine";

export function BandeauOta() {
  const [majPrete, definirMajPrete] = useState(false);
  const [travailleur, definirTravailleur] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    let actif = true;
    const suivre = (reg: ServiceWorkerRegistration) => {
      if (reg.waiting && actif) {
        definirTravailleur(reg.waiting);
        definirMajPrete(true);
      }
      reg.addEventListener("updatefound", () => {
        const nouveau = reg.installing;
        if (!nouveau) return;
        nouveau.addEventListener("statechange", () => {
          if (nouveau.state === "installed" && navigator.serviceWorker.controller && actif) {
            definirTravailleur(nouveau);
            definirMajPrete(true);
          }
        });
      });
    };

    void navigator.serviceWorker.ready.then((reg) => {
      suivre(reg);
      void reg.update();
    });

    const surControleurChange = () => {
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", surControleurChange);

    // Vérification OTA silencieuse périodique (version.json)
    const verifierVersion = async () => {
      try {
        const rep = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!rep.ok) return;
        const donnees = (await rep.json()) as { version?: string };
        const actuelle = localStorage.getItem("cantine-version-ota");
        if (donnees.version && actuelle && donnees.version !== actuelle && actif) {
          localStorage.setItem("cantine-version-ota", donnees.version);
          definirMajPrete(true);
        } else if (donnees.version && !actuelle) {
          localStorage.setItem("cantine-version-ota", donnees.version);
        }
      } catch {
        // Hors ligne : ignoré
      }
    };
    void verifierVersion();
    const minuterie = window.setInterval(() => void verifierVersion(), 5 * 60 * 1000);

    return () => {
      actif = false;
      window.clearInterval(minuterie);
      navigator.serviceWorker.removeEventListener("controllerchange", surControleurChange);
    };
  }, []);

  if (!majPrete) return null;

  function appliquer() {
    if (travailleur) {
      travailleur.postMessage({ type: "ACTIVER_MAJ" });
      return;
    }
    window.location.reload();
  }

  return (
    <div
      className="fixed left-4 right-4 top-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-bord bg-encre px-4 py-3 text-sm text-white shadow-lg animate-apparait"
      role="status"
    >
      <div className="flex items-center gap-2.5">
        <IconeCantine nom="eclair" taille={18} />
        <span className="font-semibold">Nouvelle version disponible</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          className="rounded-lg bg-safran px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#AE3F19] active:scale-95"
          onClick={appliquer}
          type="button"
        >
          Mettre à jour
        </button>
        <button
          aria-label="Fermer"
          className="text-xs text-white/70 hover:text-white"
          onClick={() => definirMajPrete(false)}
          type="button"
        >
          Plus tard
        </button>
      </div>
    </div>
  );
}
