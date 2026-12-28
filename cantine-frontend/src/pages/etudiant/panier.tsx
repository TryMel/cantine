import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

import { prixPlatEffectif } from "@/composants/CartePlat";
import { Coquille } from "@/composants/Coquille";
import { IconeCantine } from "@/composants/IconeCantine";
import { utiliserMagasinPanier } from "@/magasins/magasinPanier";
import { utiliserMagasinToast } from "@/magasins/magasinToast";
import { messageErreur } from "@/services/clientApi";
import { obtenirParrainage } from "@/services/serviceAuth";
import { creerCommande } from "@/services/serviceCommande";
import { initierPaiement } from "@/services/servicePaiement";
import { obtenirConfigPublique } from "@/services/servicePublic";
import type { ConfigPublique } from "@/types";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function PanierEtudiant() {
  const routeur = useRouter();
  const articles = utiliserMagasinPanier((etat) => etat.articles);
  const typeCommande = utiliserMagasinPanier((etat) => etat.typeCommande);
  const changerQuantite = utiliserMagasinPanier((etat) => etat.changerQuantite);
  const retirer = utiliserMagasinPanier((etat) => etat.retirer);
  const vider = utiliserMagasinPanier((etat) => etat.vider);
  const notifier = utiliserMagasinToast((etat) => etat.notifier);
  const [config, definirConfig] = useState<ConfigPublique | null>(null);
  const [bonusDispo, definirBonusDispo] = useState(0);
  const [utiliserBonus, definirUtiliserBonus] = useState(false);
  const [estCadeau, definirEstCadeau] = useState(false);
  const [aliasDestinataire, definirAliasDestinataire] = useState("");
  const [destNom, definirDestNom] = useState("");
  const [destContact, definirDestContact] = useState("");
  const [messageCadeau, definirMessageCadeau] = useState("");
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState<"djamo" | "sim" | null>(null);

  useEffect(() => {
    void obtenirConfigPublique().then(definirConfig).catch(() => {});
    void obtenirParrainage().then((p) => definirBonusDispo(Number(p.bonus_parrainage || 0))).catch(() => {});
  }, []);

  const sousTotal = articles.reduce((s, a) => s + prixPlatEffectif(a.plat) * a.quantite, 0);
  const remiseBonus = utiliserBonus && bonusDispo > 0 ? Math.min(bonusDispo, Math.max(0, sousTotal - 100)) : 0;
  const totalFinal = Math.max(0, sousTotal - remiseBonus);

  function optionsCommande() {
    return {
      est_cadeau: estCadeau,
      alias_destinataire: estCadeau && aliasDestinataire.trim()
        ? aliasDestinataire.trim().toUpperCase()
        : undefined,
      destinataire_nom: estCadeau && !aliasDestinataire.trim() ? destNom.trim() : undefined,
      destinataire_contact: estCadeau && !aliasDestinataire.trim() ? destContact.trim() || undefined : undefined,
      message_cadeau: estCadeau ? messageCadeau.trim() || undefined : undefined,
      utiliser_bonus: utiliserBonus && remiseBonus > 0
    };
  }

  async function payer(mode: "djamo" | "sim") {
    if (estCadeau && !aliasDestinataire.trim() && !destNom.trim()) {
      definirErreur("Indiquez l’alias de réception ou le nom du destinataire.");
      return;
    }
    definirErreur(""); definirEnCours(mode);
    try {
      const lignes = articles.map(({ plat, quantite }) => ({ plat_id: plat.id, quantite }));
      if (mode === "sim") {
        const commande = await creerCommande(typeCommande, lignes, optionsCommande());
        if (!commande.code_ticket) throw new Error("Code ticket manquant.");
        vider();
        notifier(estCadeau ? "Plat offert !" : `Ticket ${commande.code_ticket} prêt !`, "succes");
        await routeur.push(`/etudiant/tickets?code=${encodeURIComponent(commande.code_ticket)}`);
      } else {
        const paiement = await initierPaiement(typeCommande, lignes, optionsCommande());
        const url = new URL(paiement.url_paiement);
        if (url.protocol !== "https:") throw new Error("Adresse Djamo invalide.");
        vider();
        window.location.assign(url.toString());
      }
    } catch (cause) {
      definirErreur(cause instanceof Error && !("response" in cause) ? cause.message : messageErreur(cause));
      definirEnCours(null);
    }
  }

  const simulationActive = config ? config.mode_simulation_actif : true;

  return (
    <Coquille>
      <h1 className="titre-page flex items-center gap-2"><IconeCantine nom="panier" taille={30} /> Panier</h1>

      {articles.length === 0 ? (
        <section className="carte mt-5 flex flex-col items-center p-10 text-center">
          <IconeCantine nom="assiette" taille={48} />
          <p className="mt-3 font-bold">Votre panier est vide</p>
          <Link className="bouton-primaire mt-4" href="/etudiant/menu">Voir le menu</Link>
        </section>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="space-y-4">
            <section className="carte p-5">
              <div className="mb-3 flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 text-safran">
                  <IconeCantine nom={typeCommande === "RESERVATION_J1" ? "horloge" : "eclair"} taille={15} />
                  {typeCommande === "RESERVATION_J1" ? "Réservation demain (J-1)" : "Achat direct aujourd'hui"}
                </span>
                <button className="text-corail hover:underline" onClick={() => vider()} type="button">Vider</button>
              </div>
              <div className="divide-y divide-bord">
                {articles.map(({ plat, quantite }) => {
                  const unit = prixPlatEffectif(plat);
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-3 py-3" key={plat.id}>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{plat.nom}</p>
                        <p className="font-mono text-xs text-encre/55">
                          {formaterMonnaie(unit)}
                          {(plat.reduction_pourcent ?? 0) > 0 && <span className="ml-1.5 font-sans font-semibold text-basilic">(-{plat.reduction_pourcent}%)</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button className="h-8 w-8 rounded-lg border border-bord font-bold hover:bg-sable" onClick={() => changerQuantite(plat.id, quantite - 1)} type="button">−</button>
                        <span className="w-6 text-center font-mono text-sm font-bold">{quantite}</span>
                        <button className="h-8 w-8 rounded-lg border border-bord font-bold hover:bg-sable" onClick={() => changerQuantite(plat.id, quantite + 1)} type="button">+</button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold tabular-nums">{formaterMonnaie(unit * quantite)}</span>
                        <button aria-label="Retirer" className="text-xs font-bold text-encre/40 hover:text-corail" onClick={() => retirer(plat.id)} type="button">Retirer</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="carte p-5">
              <label className="flex cursor-pointer items-center justify-between gap-3 font-bold">
                <span className="inline-flex items-center gap-2"><IconeCantine nom="cadeau" taille={20} /> Offrir ce plat à un ami</span>
                <input checked={estCadeau} className="h-5 w-5 accent-safran" onChange={(e) => definirEstCadeau(e.target.checked)} type="checkbox" />
              </label>
              {estCadeau && (
                <div className="mt-4 space-y-3 border-t border-bord pt-4">
                  <label className="champ">Alias de réception de tickets<input autoCapitalize="characters" maxLength={30} onChange={(e) => definirAliasDestinataire(e.target.value.toUpperCase())} placeholder="Ex. AWA2026" value={aliasDestinataire} /></label>
                  <p className="text-xs text-encre/55">L’alias est à demander au destinataire dans son écran Tickets. Le ticket ne lui sera visible qu’après confirmation de votre paiement.</p>
                  {!aliasDestinataire.trim() ? (
                    <>
                      <label className="champ">Nom du destinataire<input onChange={(e) => definirDestNom(e.target.value)} placeholder="Ex : Kouassi Paul" required value={destNom} /></label>
                      <label className="champ">Matricule ou téléphone <span className="font-normal text-encre/45">(optionnel, cadeau sans rattachement de compte)</span><input onChange={(e) => definirDestContact(e.target.value)} placeholder="Ex : E018 ou 07..." value={destContact} /></label>
                    </>
                  ) : null}
                  <label className="champ">Petit mot <span className="font-normal text-encre/45">(optionnel)</span><input maxLength={160} onChange={(e) => definirMessageCadeau(e.target.value)} placeholder="Bon appétit !" value={messageCadeau} /></label>
                </div>
              )}
            </section>
          </div>

          <aside className="carte h-fit space-y-4 p-5">
            <h2 className="text-lg font-extrabold">Récapitulatif</h2>
            {bonusDispo > 0 && (
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
                <span className="inline-flex items-center gap-1.5"><IconeCantine nom="parrainage" taille={16} /> Utiliser bonus ({formaterMonnaie(bonusDispo)})</span>
                <input checked={utiliserBonus} className="h-4 w-4 accent-basilic" onChange={(e) => definirUtiliserBonus(e.target.checked)} type="checkbox" />
              </label>
            )}
            <div className="space-y-1.5 border-y border-dashed border-bord py-3 text-sm">
              <div className="flex justify-between text-encre/65"><span>Sous-total</span><span className="font-mono tabular-nums">{formaterMonnaie(sousTotal)}</span></div>
              {remiseBonus > 0 && <div className="flex justify-between font-semibold text-basilic"><span>Bonus parrainage</span><span className="font-mono tabular-nums">−{formaterMonnaie(remiseBonus)}</span></div>}
              <div className="flex justify-between pt-2 text-lg font-extrabold"><span>À payer</span><span className="font-mono text-safran tabular-nums">{formaterMonnaie(totalFinal)}</span></div>
            </div>
            {erreur && <p className="message-erreur">{erreur}</p>}
            <div className="space-y-2.5">
              <button className="bouton-primaire w-full" disabled={enCours !== null} onClick={() => void payer("djamo")} type="button">
                <IconeCantine nom="carte" taille={18} /> {enCours === "djamo" ? "Connexion Djamo…" : "Payer avec Djamo"}
              </button>
              {simulationActive && (
                <button className="bouton-contour w-full" disabled={enCours !== null} onClick={() => void payer("sim")} type="button">
                  <IconeCantine nom="eclair" taille={18} /> {enCours === "sim" ? "Validation…" : "Payer (simulation)"}
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </Coquille>
  );
}
