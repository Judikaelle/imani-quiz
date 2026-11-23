"use client";

import { DateLocale } from "@/components/ui/date-locale";
import Link from "next/link";
import { useState, useTransition } from "react";
import { leverSignalementAction } from "@/app/debug/actions";
import { marquerTraiteeAction } from "@/app/signalements/actions";
import type { QuestionTrouvee } from "@/lib/debug/questions";
import { playerName } from "@/lib/duel/display";
import type { QuestionSignalee } from "@/lib/signalements/queries";
import { lienDeTicket } from "@/lib/signalements/regles";

const MODES: Record<string, string> = { duel: "Duel", multi: "Multijoueur", royale: "Battle Royale", solo: "Entraînement" };

/**
 * Les questions signalées par les joueurs, une carte par question.
 *
 * On lit, on corrige — dans Debug › Corpus, où mène « Retoucher », ou dans
 * Hyphe — puis on range la question dans « Traitées ». Le ticket GitHub est un lien
 * pré-rempli, pour ce qui demande d'en parler avant de corriger : rien ne part
 * sans un clic sur la page de GitHub.
 */
export function Signalements({
  questions,
  vue,
  aRelire,
  compteARelire,
  page,
}: {
  questions: QuestionSignalee[];
  vue: "a-traiter" | "traitees" | "a-relire";
  /** Les pages se comptent côté serveur : le module qui sait les compter parle à la base. */
  aRelire: { questions: QuestionTrouvee[]; total: number; pages: number } | null;
  compteARelire: number;
  page: number;
}) {
  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Vue des signalements" className="flex flex-wrap gap-2">
        {(
          [
            ["a-traiter", "À traiter"],
            ["traitees", "Traitées"],
            ["a-relire", `À relire · ${compteARelire}`],
          ] as const
        ).map(([id, label]) => (
          <Link
            key={id}
            href={`/debug?onglet=signalements${id === "a-traiter" ? "" : `&vue=${id}`}`}
            aria-current={vue === id ? "page" : undefined}
            className="rounded-lg border-2 px-3 py-1.5 text-xs font-black"
            style={
              vue === id
                ? { background: "var(--accent)", borderColor: "var(--candy-magic)", color: "var(--foreground)" }
                : { background: "var(--card)", borderColor: "var(--border)", color: "var(--muted-foreground)" }
            }
          >
            {label}
          </Link>
        ))}
      </nav>

      {vue === "a-relire" ? (
        <ARelire questions={aRelire?.questions ?? []} total={aRelire?.total ?? 0} pages={aRelire?.pages ?? 1} page={page} />
      ) : questions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {vue === "a-traiter" ? "Rien à traiter : aucun signalement de joueur en attente." : "Aucune question traitée pour l'instant."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {questions.map((q) => (
            <CarteDeQuestion key={q.questionId} q={q} />
          ))}
        </ul>
      )}
    </div>
  );
}

function CarteDeQuestion({ q }: { q: QuestionSignalee }) {
  const [enCours, demarrer] = useTransition();
  return (
    <li className="candy-card flex flex-col gap-3 p-5" data-question-signalee={q.questionId}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="rounded-full px-2 py-0.5 text-xs font-black text-[var(--candy-ink)]" style={{ background: "var(--candy-lose)" }}>
          {q.signalements.length} signalement{q.signalements.length > 1 ? "s" : ""}
        </span>
        <p className="min-w-0 flex-1 font-bold">{q.enonce}</p>
      </div>
      <p className="text-sm">
        Réponse attendue&nbsp;: <span className="font-black" style={{ color: "var(--candy-win-texte)" }}>{q.reponse}</span>
        <span className="ml-3 font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">{q.questionId}</span>
      </p>

      <ul className="flex flex-col gap-1.5 border-t-2 border-border pt-3">
        {q.signalements.map((s) => (
          <li key={s.id} className="text-sm">
            <span className="font-bold">{playerName(s.username)}</span>
            <span className="ml-2 text-xs text-muted-foreground">
              {MODES[s.mode] ?? s.mode} · <DateLocale ms={s.createdAt.getTime()} options={{ dateStyle: "short", timeStyle: "medium" }} />
            </span>
            <p className={s.raison ? "" : "italic text-muted-foreground"}>{s.raison ?? "Sans raison donnée."}</p>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={enCours}
          onClick={() => demarrer(async () => void (await marquerTraiteeAction(q.questionId, !q.traitee)))}
          className="candy-btn px-4 py-2 text-xs text-[var(--candy-ink)] disabled:opacity-60"
          style={
            q.traitee
              ? { background: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }
              : { background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }
          }
        >
          {enCours ? "…" : q.traitee ? "Rouvrir" : "Marquer traitée"}
        </button>
        <Link href={`/debug?onglet=corpus&q=${encodeURIComponent(q.questionId)}`} className="text-xs font-bold underline">
          Retoucher
        </Link>
        <a
          href={lienDeTicket({ enonce: q.enonce, reponse: q.reponse, questionId: q.questionId, raisons: q.signalements.map((s) => s.raison) })}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs underline"
        >
          Ouvrir un ticket GitHub
        </a>
      </div>
    </li>
  );
}

/**
 * Les questions que la relecture automatique de Hyphe a signalées « à relire ».
 *
 * Ce ne sont pas des signalements de joueurs. Hyphe a confronté chaque réponse
 * à l'article qu'elle cite, et marque celles dont les mots ne s'y retrouvent
 * pas : un synonyme, un tableau que l'extrait ne garde pas, ou une vraie
 * erreur. Elles vivaient dans un compteur du Corpus, où rien ne permettait de
 * les traiter. Ici, chacune se retouche, ou se rend à la file des « à
 * vérifier » quand le signalement était un faux positif — un lot la reprendra.
 */
function ARelire({ questions, total, pages, page }: { questions: QuestionTrouvee[]; total: number; pages: number; page: number }) {
  const lien = (p: number) => `/debug?onglet=signalements&vue=a-relire${p > 1 ? `&page=${p}` : ""}`;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        La relecture automatique de Hyphe n&apos;a pas retrouvé leur réponse dans l&apos;article qu&apos;elles citent. Souvent un
        synonyme ou un tableau ; parfois une vraie erreur.
        {total > 0 && ` ${total} question${total > 1 ? "s" : ""}${pages > 1 ? `, page ${page} sur ${pages}` : ""}.`}
      </p>
      {questions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Rien à relire : aucune question signalée par Hyphe.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {questions.map((q) => (
            <CarteARelire key={q.id} q={q} />
          ))}
        </ul>
      )}
      {pages > 1 && (
        <div className="flex items-center gap-3 text-xs">
          {page > 1 && (
            <Link href={lien(page - 1)} className="underline">
              ‹ précédente
            </Link>
          )}
          {page < pages && (
            <Link href={lien(page + 1)} className="underline">
              suivante ›
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function CarteARelire({ q }: { q: QuestionTrouvee }) {
  const [enCours, demarrer] = useTransition();
  const [erreurs, setErreurs] = useState<string[]>([]);
  // La note dit ce que la relecture n'a pas trouvé, puis une marche à suivre
  // générale, la même partout : on n'en garde que le constat.
  const constat = q.factCheckNote?.split(" Trois causes possibles")[0] ?? null;
  return (
    <li className="candy-card flex flex-col gap-3 p-5" data-question-a-relire={q.id}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="rounded-full px-2 py-0.5 text-xs font-black text-white" style={{ background: "var(--candy-gold)" }}>
          à relire
        </span>
        <p className="min-w-0 flex-1 font-bold">{q.question}</p>
      </div>
      <p className="text-sm">
        Réponse attendue&nbsp;: <span className="font-black" style={{ color: "var(--candy-win-texte)" }}>{q.answer}</span>
        <span className="ml-3 font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">{q.id}</span>
      </p>
      {constat && <p className="text-xs text-muted-foreground">{constat}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/debug?onglet=corpus&q=${encodeURIComponent(q.id)}`} className="text-xs font-bold underline">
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
          className="candy-btn px-4 py-2 text-xs disabled:opacity-60"
          style={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }}
        >
          {enCours ? "…" : "Faux positif : rendre à la file"}
        </button>
      </div>
      {erreurs.length > 0 && (
        <p role="alert" className="text-xs font-bold" style={{ color: "var(--candy-lose-texte)" }}>
          {erreurs.join(" ")}
        </p>
      )}
    </li>
  );
}
