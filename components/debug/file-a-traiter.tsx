"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { marquerRetourAction } from "@/app/retours/actions";
import { marquerTraiteeAction } from "@/app/signalements/actions";
import { lienDuContenu } from "@/lib/debug/onglets";
import type { ElementDeLaFile } from "@/lib/debug/tableau";
import { Bloc, PETIT_BOUTON } from "./coque";
import { LienJoueur } from "./lien-joueur";

/**
 * La file À traiter : les questions signalées par les joueurs et leurs
 * retours, mêlés, le plus récent en tête (lib/debug/tableau.ts). Sur le
 * tableau de bord, une ligne par élément ; dans l'onglet À traiter, chaque
 * question déplie tous ses reports, et chaque retour son message entier.
 *
 * Les gestes sont ceux d'avant : retoucher la question (Debug › Questions),
 * ouvrir un ticket GitHub pré-rempli — rien ne part sans un clic sur la page
 * de GitHub —, et classer, ou rouvrir ce qui l'a été.
 */

type Filtre = "tout" | "signalement" | "retour";

const DRAPEAU = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true" className="size-[13px]">
    <path d="M5 21V4h11l-1.5 4L16 12H5" />
  </svg>
);
const BULLE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true" className="size-[13px]">
    <path d="M4 4h16v12H8l-4 4z" />
  </svg>
);

export function FileATraiter({
  elements,
  complet = false,
  titre,
  lien,
  vide,
}: {
  elements: ElementDeLaFile[];
  complet?: boolean;
  titre: string;
  lien?: { href: string; label: string };
  /** Ce que dit une file vide. */
  vide: string;
}) {
  const [filtre, setFiltre] = useState<Filtre>("tout");
  const compte = (f: Filtre) => (f === "tout" ? elements.length : elements.filter((e) => e.genre === f).length);
  const visibles = filtre === "tout" ? elements : elements.filter((e) => e.genre === filtre);
  const filtres: [Filtre, string][] = [
    ["tout", "Tout"],
    ["signalement", "Signalements"],
    ["retour", "Retours"],
  ];

  return (
    <Bloc
      titre={titre}
      lien={lien}
      entete={
        <div role="group" aria-label="Filtrer la file" className="ml-2 flex gap-1">
          {filtres.map(([f, label]) => (
            <button
              key={f}
              type="button"
              aria-pressed={filtre === f}
              onClick={() => setFiltre(f)}
              className="rounded-full px-[9px] py-1 text-[12.5px] text-(--doux) hover:text-(--texte) aria-pressed:bg-(--plan-2) aria-pressed:text-(--texte) aria-pressed:shadow-[inset_0_0_0_1px_var(--trait)]"
            >
              {label} {compte(f)}
            </button>
          ))}
        </div>
      }
    >
      {visibles.length === 0 ? (
        <p className="px-[18px] py-6 text-(--doux)">{vide}</p>
      ) : (
        <ul>
          {visibles.map((e) => (
            <Ligne key={e.cle} e={e} complet={complet} />
          ))}
        </ul>
      )}
    </Bloc>
  );
}

function Ligne({ e, complet }: { e: ElementDeLaFile; complet: boolean }) {
  const [enCours, demarrer] = useTransition();
  const classer = () =>
    demarrer(async () => {
      if (e.genre === "signalement") await marquerTraiteeAction(e.questionId, !e.traite);
      else await marquerRetourAction(e.id, !e.traite);
    });
  const signalement = e.genre === "signalement";

  return (
    <li
      className="group grid grid-cols-[22px_minmax(0,1fr)_auto] items-start gap-3 border-b border-(--trait) px-[18px] py-[13px] last:border-b-0 hover:bg-[rgba(164,107,255,.05)] max-[560px]:grid-cols-[22px_minmax(0,1fr)]"
      {...(signalement ? { "data-question-signalee": e.questionId } : { "data-retour": String(e.id) })}
    >
      <span
        aria-label={signalement ? "Signalement" : "Retour"}
        role="img"
        className={`mt-px grid size-[22px] place-items-center rounded-md ${signalement ? "bg-[rgba(255,90,99,.15)] text-(--rouge)" : "bg-[rgba(255,198,61,.15)] text-(--or)"}`}
      >
        {signalement ? DRAPEAU : BULLE}
      </span>

      <div className="min-w-0">
        <b className="font-semibold">
          {signalement ? (
            `« ${e.enonce} »`
          ) : (
            <>
              Retour de <LienJoueur pseudo={e.pseudo} />
            </>
          )}
        </b>
        {signalement ? (
          !complet && <p className={`mt-[3px] truncate ${e.reports[0]?.raison ? "text-(--doux)" : "text-(--pale) italic"}`}>{e.reports[0]?.raison ?? "Sans raison donnée."}</p>
        ) : (
          <p className={`mt-[3px] text-(--doux) ${complet ? "whitespace-pre-wrap" : "truncate"}`}>{e.message}</p>
        )}
        {!(signalement && complet) && <div className="mt-1 text-[12.5px] text-(--pale)">{e.meta}</div>}
        {signalement && complet && (
          <>
            <p className="mt-1 text-[12.5px] text-(--pale)">
              Réponse attendue : <span className="text-(--vert)">{e.reponse}</span> · <span className="font-mono">{e.questionId}</span>
            </p>
            <ul className="mt-2 flex flex-col gap-1.5 border-l-2 border-(--trait) pl-3">
              {e.reports.map((r) => (
                <li key={r.id}>
                  <p className={r.raison ? "text-(--doux)" : "text-(--pale) italic"}>{r.raison ?? "Sans raison donnée."}</p>
                  <p className="text-[12.5px] text-(--pale)">
                    <LienJoueur pseudo={r.qui} />, {r.quand}, en {r.mode}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="flex flex-wrap justify-end gap-1.5 opacity-55 group-focus-within:opacity-100 group-hover:opacity-100 max-[560px]:col-start-2 max-[560px]:justify-start max-[560px]:opacity-100">
        {signalement && (
          <>
            <Link href={lienDuContenu("corpus", { q: e.questionId })} className={PETIT_BOUTON}>
              Retoucher
            </Link>
            <a href={e.ticket} target="_blank" rel="noopener noreferrer" className={PETIT_BOUTON}>
              Ticket GitHub
            </a>
          </>
        )}
        <button type="button" disabled={enCours} onClick={classer} className={PETIT_BOUTON}>
          {enCours ? "…" : e.traite ? (signalement ? "Rouvrir" : "Remettre à traiter") : "Classer"}
        </button>
      </div>
    </li>
  );
}
