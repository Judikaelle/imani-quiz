"use client";

import { useState, useTransition } from "react";
import { effacerUnPseudoAction } from "@/app/debug/actions";
import { Modale } from "@/components/ui/modale";
import { BOUTON } from "./coque";

/**
 * Effacer un pseudo d'invité, après confirmation : ses identités deviennent
 * « Anonyme » partout, comme à la purge d'un an (lib/db/conservation.ts). La
 * fenêtre dit ce qui va se passer et ce qui ne se défait pas.
 */
export function EffacerUnPseudo({ pseudo }: { pseudo: string }) {
  const [ouverte, setOuverte] = useState(false);
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState<string | null>(null);

  const effacer = () =>
    demarrer(async () => {
      setErreur(null);
      const r = await effacerUnPseudoAction(pseudo).catch(() => ({ ok: false as const }));
      if (r.ok) setOuverte(false);
      else setErreur("Le pseudo n’a pas pu être effacé.");
    });

  return (
    <>
      <button
        type="button"
        onClick={() => setOuverte(true)}
        aria-label={`Effacer le pseudo ${pseudo}`}
        title="Effacer ce pseudo"
        className="rounded-md p-1 text-(--pale) hover:bg-[rgba(255,90,99,.1)] hover:text-(--rouge)"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true" className="block size-[15px]">
          <circle cx="12" cy="12" r="9" />
          <path d="M5.6 5.6l12.8 12.8" />
        </svg>
      </button>
      <Modale titre={`Effacer le pseudo « ${pseudo} » ?`} ouverte={ouverte} onFermer={() => setOuverte(false)}>
        <div className="flex max-w-xl flex-col gap-3 text-(--doux)">
          <p>
            Chaque identité qui l’a porté devient « Anonyme », partout où elle est écrite : parties, séances, signalements, retours. Les scores
            restent, aux parties des autres comme aux siennes — c’est ce que fait la purge d’un an.
          </p>
          <p>Ça ne se défait pas. Et qui joue encore sous ce pseudo le réécrira à sa prochaine partie : sa session reste ouverte.</p>
          {erreur && (
            <p role="alert" className="text-(--rouge)">
              {erreur}
            </p>
          )}
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={enCours}
              onClick={effacer}
              className="inline-flex items-center rounded-lg border border-(--rouge) bg-(--rouge) px-3 py-2 text-[13px] font-semibold text-[#160b28] disabled:opacity-60"
            >
              {enCours ? "Effacement…" : "Effacer le pseudo"}
            </button>
            <button type="button" autoFocus onClick={() => setOuverte(false)} className={BOUTON}>
              Annuler
            </button>
          </div>
        </div>
      </Modale>
    </>
  );
}
