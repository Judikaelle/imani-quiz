"use client";

import { DateLocale } from "@/components/ui/date-locale";
import Link from "next/link";
import { useTransition } from "react";
import { marquerTraiteeAction } from "@/app/signalements/actions";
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
export function Signalements({ questions, vue }: { questions: QuestionSignalee[]; vue: "a-traiter" | "traitees" }) {
  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Vue des signalements" className="flex flex-wrap gap-2">
        {(
          [
            ["a-traiter", "À traiter"],
            ["traitees", "Traitées"],
          ] as const
        ).map(([id, label]) => (
          <Link
            key={id}
            href={`/debug?onglet=signalements${id === "traitees" ? "&vue=traitees" : ""}`}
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

      {questions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {vue === "a-traiter" ? "Rien à relire : aucune question signalée en attente." : "Aucune question traitée pour l'instant."}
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
        <span className="rounded-full px-2 py-0.5 text-xs font-black text-white" style={{ background: "var(--candy-lose)" }}>
          {q.signalements.length} signalement{q.signalements.length > 1 ? "s" : ""}
        </span>
        <p className="min-w-0 flex-1 font-bold">{q.enonce}</p>
      </div>
      <p className="text-sm">
        Réponse attendue&nbsp;: <span className="font-black" style={{ color: "var(--candy-win)" }}>{q.reponse}</span>
        <span className="ml-3 font-mono text-[0.7rem] text-muted-foreground">{q.questionId}</span>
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
          className="candy-btn px-4 py-2 text-xs text-white disabled:opacity-60"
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
