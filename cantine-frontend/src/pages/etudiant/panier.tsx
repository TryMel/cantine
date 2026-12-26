import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";

import { Coquille } from "@/composants/Coquille";
import { utiliserMagasinPanier } from "@/magasins/magasinPanier";
import { creerCommande } from "@/services/serviceCommande";
import { initierPaiement } from "@/services/servicePaiement";
import { messageErreur } from "@/services/clientApi";
import { formaterMonnaie } from "@/utilitaires/aides/formatMonnaie";

export default function PanierEtudiant() {
  const routeur = useRouter();
  const articles = utiliserMagasinPanier((etat) => etat.articles);
  const typeCommande = utiliserMagasinPanier((etat) => etat.typeCommande);
  const vider = utiliserMagasinPanier((etat) => etat.vider);
  const [erreur, definirErreur] = useState("");
  const [enCours, definirEnCours] = useState(false);
  const total = articles.reduce((somme, article) => somme + Number(article.plat.prix) * article.quantite, 0);

  async function payer() {
    definirErreur("");
    definirEnCours(true);
    try {
      const commande = await creerCommande(
        typeCommande,
        articles.map(({ plat, quantite }) => ({ plat_id: plat.id, quantite }))
      );
      if (!commande.code_ticket) {
        throw new Error("Le paiement simulé n'a pas renvoyé de code ticket.");
      }
      vider();
      await routeur.push(`/etudiant/tickets?code=${encodeURIComponent(commande.code_ticket)}`);
    } catch (cause) {
      definirErreur(messageErreur(cause));
    } finally {
      definirEnCours(false);
    }
  }

  async function payerAvecDjamo() {
    definirErreur("");
    definirEnCours(true);
    try {
      const paiement = await initierPaiement(
        typeCommande,
        articles.map(({ plat, quantite }) => ({ plat_id: plat.id, quantite }))
      );
      const urlPaiement = new URL(paiement.url_paiement);
      if (urlPaiement.protocol !== "https:") {
        throw new Error("L'adresse de paiement Djamo reçue n'est pas sécurisée.");
      }
      vider();
      window.location.assign(urlPaiement.toString());
    } catch (cause) {
      definirErreur(cause instanceof Error ? cause.message : messageErreur(cause));
      definirEnCours(false);
    }
  }

  return (
    <Coquille>
      <p className="etiquette">Votre sélection</p>
      <h1 className="titre-page">Panier</h1>
      <section className="mt-6 rounded-3xl bg-white p-6">
        {articles.length === 0 ? (
          <p className="text-encre/60">Votre panier est vide. <Link className="font-semibold text-feuille" href="/etudiant/menu">Voir le menu</Link></p>
        ) : (
          <>
            <p className="mb-5 text-sm text-encre/60">
              {typeCommande === "RESERVATION_J1" ? "Réservation pour demain" : "Achat direct aujourd'hui"}
            </p>
            <div className="divide-y divide-emerald-950/10">
              {articles.map(({ plat, quantite }) => (
                <div className="flex justify-between gap-4 py-4" key={plat.id}>
                  <span>{quantite} × {plat.nom}</span>
                  <span className="font-semibold">{formaterMonnaie(Number(plat.prix) * quantite)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between border-t border-emerald-950/10 pt-5 text-lg font-black">
              <span>Total à payer</span><span>{formaterMonnaie(total)}</span>
            </div>
            <p className="my-4 text-xs text-encre/55">Le ticket est créé après confirmation du paiement. Vous pouvez utiliser Djamo ou conserver le mode de simulation.</p>
            {erreur && <p className="message-erreur mb-4">{erreur}</p>}
            <div className="space-y-3">
              <button className="bouton-primaire w-full" disabled={enCours} onClick={() => void payerAvecDjamo()}>
                {enCours ? "Connexion à Djamo…" : "Payer avec Djamo"}
              </button>
              <button className="w-full rounded-2xl border border-emerald-950/15 bg-white px-5 py-3 font-semibold" disabled={enCours} onClick={() => void payer()}>
                Payer avec la simulation
              </button>
            </div>
          </>
        )}
      </section>
    </Coquille>
  );
}
