import Image from "next/image";
import type { ReactNode } from "react";

import type { Plat } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

interface Proprietes {
  plat: Plat;
  action?: () => void;
  texteAction?: string;
  actions?: ReactNode;
}

export function CartePlat({ plat, action, texteAction = "Ajouter au panier", actions }: Proprietes) {
  const adresseImage = plat.url_image
    ? `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}${plat.url_image}`
    : null;

  return (
    <article className="overflow-hidden rounded-3xl border border-emerald-950/10 bg-white shadow-sm">
      {adresseImage ? (
        <Image
          alt={`Plat : ${plat.nom}`}
          className="h-48 w-full object-cover"
          height="192"
          loading="lazy"
          unoptimized
          src={adresseImage}
          width="480"
        />
      ) : (
        <div aria-label="Image non disponible" className="flex h-48 items-center justify-center bg-emerald-50 text-5xl">
          🍲
        </div>
      )}
      <div className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-bold">{plat.nom}</h2>
          <span className="whitespace-nowrap font-bold text-feuille">{formaterMonnaie(plat.prix)}</span>
        </div>
        {plat.description && <p className="text-sm text-encre/65">{plat.description}</p>}
        <p className="text-sm text-encre/65">{plat.quantite_restante} part(s) disponible(s)</p>
        {action && (
          <button className="bouton-primaire w-full" disabled={plat.quantite_restante < 1} onClick={action}>
            {plat.quantite_restante < 1 ? "Épuisé" : texteAction}
          </button>
        )}
        {actions && (
          <section aria-label={`Actions pour ${plat.nom}`} className="space-y-3 border-t border-emerald-950/10 pt-3">
            {actions}
          </section>
        )}
      </div>
    </article>
  );
}
