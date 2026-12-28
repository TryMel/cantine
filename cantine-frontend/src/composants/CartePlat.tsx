import Image from "next/image";
import type { ReactNode } from "react";

import { IconeCantine } from "@/composants/IconeCantine";
import type { Plat } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

interface Proprietes {
  plat: Plat;
  nomCategorie?: string;
  action?: () => void;
  texteAction?: string;
  actions?: ReactNode;
  quantiteDansPanier?: number;
}

export function prixPlatEffectif(plat: Plat): number {
  if (plat.prix_final !== undefined) return Number(plat.prix_final);
  const red = plat.reduction_pourcent ?? 0;
  if (red <= 0) return Number(plat.prix);
  return Math.round(Number(plat.prix) * ((100 - Math.min(80, red)) / 100));
}

export function CartePlat({
  plat,
  nomCategorie,
  action,
  texteAction = "Ajouter",
  actions,
  quantiteDansPanier = 0
}: Proprietes) {
  const adresseImage = plat.url_image
    ? `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}${plat.url_image}`
    : null;
  const dispo = Math.max(
    0,
    plat.quantite_disponible ?? plat.quantite_restante - (plat.quantite_reservee ?? 0)
  );
  const epuise = dispo < 1;
  const red = plat.reduction_pourcent ?? 0;
  const prixFinal = prixPlatEffectif(plat);

  return (
    <article className="carte flex flex-col overflow-hidden transition hover:border-encre/25">
      <div className="relative aspect-[16/10] w-full bg-sable">
        {adresseImage ? (
          <Image
            alt={`Plat : ${plat.nom}`}
            className="h-full w-full object-cover"
            height={260}
            loading="lazy"
            unoptimized
            src={adresseImage}
            width={420}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <IconeCantine nom="plat" taille={58} />
          </div>
        )}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {red > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-basilic px-2 py-0.5 text-xs font-bold text-white">
              <IconeCantine nom="promo" taille={14} /> -{red}%
            </span>
          )}
          {nomCategorie && (
            <span className="rounded-lg bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-encre">
              {nomCategorie}
            </span>
          )}
          {!epuise && dispo <= 5 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-corail px-2 py-0.5 text-[11px] font-bold text-white">
              <IconeCantine nom="flamme" taille={13} /> Plus que {dispo}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-base font-bold leading-snug text-encre">{plat.nom}</h2>
          <div className="shrink-0 text-right">
            <p className="font-mono text-sm font-bold text-safran tabular-nums">
              {formaterMonnaie(prixFinal)}
            </p>
            {red > 0 && (
              <p className="font-mono text-[11px] text-encre/40 line-through tabular-nums">
                {formaterMonnaie(plat.prix)}
              </p>
            )}
          </div>
        </div>

        {plat.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-encre/65">{plat.description}</p>
        )}
        {plat.heure_debut_service && plat.heure_fin_service && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-encre/60">
            <IconeCantine nom="horloge" taille={14} />
            Service {plat.heure_debut_service.slice(0, 5)}–{plat.heure_fin_service.slice(0, 5)}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-1 text-xs font-medium text-encre/60">
          <span>{epuise ? "Épuisé" : `${dispo} part(s) dispo`}</span>
          {quantiteDansPanier > 0 && (
            <span className="inline-flex items-center gap-1 font-bold text-basilic">
              <IconeCantine nom="panier" taille={14} /> {quantiteDansPanier}
            </span>
          )}
        </div>

        {action && (
          <button
            className="bouton-primaire w-full !py-2.5"
            disabled={epuise}
            onClick={action}
            type="button"
          >
            {epuise ? "Épuisé" : texteAction}
          </button>
        )}

        {actions && (
          <section className="space-y-2.5 border-t border-bord pt-3">{actions}</section>
        )}
      </div>
    </article>
  );
}
