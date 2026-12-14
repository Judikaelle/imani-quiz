"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { leverSignalementAction } from "@/app/debug/actions";
import { lienDuContenu } from "@/lib/debug/onglets";
import type { QuestionTrouvee } from "@/lib/debug/questions";
import { Bloc, PETIT_BOUTON } from "./coque";

/**
 * Les questions que la relecture automatique de Hyphe a signalées « à relire »
 * — dans Debug › À traiter (components/debug/boite-de-reception.tsx). Les
 * signalements des joueurs, eux, sont dans la file (file-a-traiter.tsx).
 *
 * Ce ne sont pas des signalements de joueurs. Hyphe a confronté chaque réponse
 * à l'article qu'elle cite, et marque celles dont les mots ne s'y retrouvent
 * pas : un synonyme, un tableau que l'extrait ne garde pas, ou une vraie
 * erreur. Elles vivaient dans un compteur du Corpus, où rien ne permettait de
 * les traiter. Ici, chacune se retouche, ou se rend à la file des « à
 * vérifier » quand le signalement était un faux positif — un lot la reprendra.
 */
export function ARelire({ questions, total, pages, page }: { questions: QuestionTrouvee[]; total: number; pages: number; page: number }) {
  const lien = (p: number) => `/debug?onglet=boite&vue=a-relire${p > 1 ? `&page=${p}` : ""}`;
  return (
    <Bloc titre="À relire" nb={total > 0 ? `${total} question${total > 1 ? "s" : ""}${pages > 1 ? `, page ${page} sur ${pages}` : ""}` : undefined}>
      <p className="border-b border-(--trait) px-[18px] py-3 text-[13px] text-(--doux)">
        La relecture automatique de Hyphe n&apos;a pas retrouvé leur réponse dans l&apos;article qu&apos;elles citent. Souvent un synonyme ou un
        tableau ; parfois une vraie erreur.
      </p>
      {questions.length === 0 ? (
        <p className="px-[18px] py-6 text-(--doux)">Rien à relire : aucune question signalée par Hyphe.</p>
      ) : (
        <ul>
          {questions.map((q) => (
            <LigneARelire key={q.id} q={q} />
          ))}
        </ul>
      )}
      {pages > 1 && (
        <div className="flex items-center gap-3 border-t border-(--trait) px-[18px] py-3 text-[13px]">
          {page > 1 && (
            <Link href={lien(page - 1)} className="text-(--violet) hover:underline">
              ‹ précédente
            </Link>
          )}
          {page < pages && (
            <Link href={lien(page + 1)} className="text-(--violet) hover:underline">
              suivante ›
            </Link>
          )}
        </div>
      )}
    </Bloc>
  );
}

function LigneARelire({ q }: { q: QuestionTrouvee }) {
  const [enCours, demarrer] = useTransition();
  const [erreurs, setErreurs] = useState<string[]>([]);
  // La note dit ce que la relecture n'a pas trouvé, puis une marche à suivre
  // générale, la même partout : on n'en garde que le constat.
  const constat = q.factCheckNote?.split(" Trois causes possibles")[0] ?? null;
  return (
    <li
      className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b border-(--trait) px-[18px] py-[13px] last:border-b-0 max-[560px]:grid-cols-1"
      data-question-a-relire={q.id}
    >
      <div className="min-w-0">
        <b className="font-semibold">« {q.question} »</b>
        <p className="mt-1 text-[12.5px] text-(--pale)">
          Réponse attendue : <span className="text-(--vert)">{q.answer}</span> · <span className="font-mono">{q.id}</span>
        </p>
        {constat && <p className="mt-1 text-[13px] text-(--doux)">{constat}</p>}
        {erreurs.length > 0 && (
          <p role="alert" className="mt-1 text-[13px] text-(--rouge)">
            {erreurs.join(" ")}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Link href={lienDuContenu("corpus", { q: q.id })} className={PETIT_BOUTON}>
          Retoucher
        </Link>
        <button
          type="button"
          disabled={enCours}
          onClick={() =>
            demarrer(async () => {
              const r = await leverSignalementAction(q.id);
              setErreurs(r.ok ? [] : r.erreurs);
            })
          }
          className={PETIT_BOUTON}
        >
          {enCours ? "…" : "Faux positif : rendre à la file"}
        </button>
      </div>
    </li>
  );
}
