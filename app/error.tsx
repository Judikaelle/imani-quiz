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
 * — réessayer sur place, ou rentrer au menu. `reset()` refait le rendu du
 * segment sans recharger la page : sur une erreur passagère, c'est tout ce
 * qu'il faut.
 */
export default function Erreur({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    rapporterErreur(error, "limite de rendu", error.digest);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="duel-rise text-xs font-black uppercase tracking-[0.3em] text-muted-foreground">Aïe</p>
      <h1 className="duel-slam candy-title my-3 text-5xl" style={{ color: "var(--candy-lose)" }}>
        Ça a cassé
      </h1>
      <p className="duel-rise mb-8 text-sm text-muted-foreground" style={{ animationDelay: "200ms" }}>
        Quelque chose n&apos;a pas tenu de notre côté. L&apos;incident est remonté ; rien de ce que tu as joué
        n&apos;est perdu.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          data-gamepad-default=""
          className="candy-btn px-8 py-3 text-lg text-white"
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
