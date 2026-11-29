"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { rapporterErreur } from "@/lib/erreurs/rapport";

/**
 * L'écran d'une erreur qui casse un rendu.
 *
 * Il n'y en avait aucun : une exception côté serveur — une question mal
 * formée, une base injoignable — donnait la page nue de Next en production,
 * sans un mot en français, sans issue, et sans que personne n'en soit averti.
 *
 * Trois choses ici : on le dit, on remonte l'erreur, et on laisse deux sorties
 * — réessayer sur place, ou rentrer au menu. `retry()` redemande le segment au
 * serveur, puis le rend, sans recharger la page. `reset()`, qu'on appelait,
 * se contente de refaire le rendu de ce qu'il a déjà : sur une panne du
 * serveur, il rejouait la réponse cassée (voir lib/erreurs/reessayer.test.ts).
 */
export default function Erreur({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useT();
  const titre = useRef<HTMLHeadingElement>(null);
  const reessayer = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    rapporterErreur(error, "limite de rendu", error.digest);
  }, [error]);

  /*
   * L'ÉCRAN SE DIT ET PREND LE FOCUS. Quand la panne venait d'une action sur
   * la même page — « Rejouer » dans l'historique —, l'adresse ne changeait
   * pas : l'annonceur de routes se taisait, le bouton cliqué disparaissait et
   * le focus tombait sur <body>. On n'apprenait pas que la page avait cassé,
   * et le clavier repartait de zéro (audit d'accessibilité du 20 novembre
   * 2026). Le titre reçoit le focus, l'explication est une alerte : chacun
   * dit sa part, sans se répéter. De là, Tab mène à « Réessayer ».
   *
   * À la manette, c'est « Réessayer » qui le prend : sa boucle ne reprend le
   * curseur que s'il est perdu, et un titre focalisé ne l'est pas — elle
   * resterait sans curseur visible.
   */
  useEffect(() => {
    const enManette = document.documentElement.dataset.gamepad === "on";
    (enManette ? reessayer.current : titre.current)?.focus({ preventScroll: true });
  }, [error]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="duel-rise text-xs font-black uppercase tracking-[0.3em] text-muted-foreground">{t.erreur.surtitre}</p>
      <h1 ref={titre} tabIndex={-1} className="duel-slam candy-title my-3 text-5xl outline-none" style={{ color: "var(--candy-lose-texte)" }}>
        {t.erreur.titre}
      </h1>
      <p role="alert" className="duel-rise mb-8 text-sm text-muted-foreground" style={{ animationDelay: "200ms" }}>
        {t.erreur.explication}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          ref={reessayer}
          type="button"
          onClick={retry}
          data-gamepad-default=""
          className="candy-btn px-8 py-3 text-lg text-[var(--candy-ink)]"
          style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
        >
          {t.erreur.reessayer}
        </button>
        <Link href="/" className="candy-btn bg-card px-6 py-3 text-sm">
          {t.commun.retourAuMenu}
        </Link>
      </div>
      {error.digest && (
        // De quoi retrouver la trace dans le journal du serveur, si on vient
        // à en parler.
        <p className="mt-8 font-mono text-[calc(0.65rem*var(--echelle-texte,1))] text-muted-foreground">{t.erreur.reference} {error.digest}</p>
      )}
    </div>
  );
}
