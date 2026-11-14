"use client";

import { useEffect } from "react";
import Link from "next/link";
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
  useEffect(() => {
    rapporterErreur(error, "limite de rendu", error.digest);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="duel-rise text-xs font-black uppercase tracking-[0.3em] text-muted-foreground">Aïe</p>
      <h1 className="duel-slam candy-title my-3 text-5xl" style={{ color: "var(--candy-lose-texte)" }}>
        Ça a cassé
      </h1>
      <p className="duel-rise mb-8 text-sm text-muted-foreground" style={{ animationDelay: "200ms" }}>
        Quelque chose n&apos;a pas tenu de notre côté. L&apos;incident est remonté ; rien de ce que tu as joué
        n&apos;est perdu.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={retry}
          data-gamepad-default=""
          className="candy-btn px-8 py-3 text-lg text-[var(--candy-ink)]"
          style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
        >
          Réessayer
        </button>
        <Link href="/" className="candy-btn bg-card px-6 py-3 text-sm">
          Retour au menu
        </Link>
      </div>
      {error.digest && (
        // De quoi retrouver la trace dans le journal du serveur, si on vient
        // à en parler.
        <p className="mt-8 font-mono text-[0.65rem] text-muted-foreground">réf. {error.digest}</p>
      )}
    </div>
  );
}
