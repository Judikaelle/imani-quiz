"use client";

import { lectureDe, phaseDeQuestion } from "@/lib/duel/lecture";
import type { DuelState } from "@/lib/duel/queries";
import { saigneePour } from "@/lib/duel/scoring";

/**
 * Le chrono de mise au point, pendant une partie lancée depuis le debug.
 *
 * Il répond à une question qu'aucun écran ne permettait de trancher : le temps
 * de réponse retenu est-il bien celui du geste ? Le navigateur date le clic,
 * le serveur date la réception, et les deux valeurs n'étaient visibles nulle
 * part — on ne pouvait que constater un chiffre au projecteur, sans savoir
 * d'où il venait.
 *
 * Il montre donc les deux, côte à côte, avec leur écart : la latence du
 * réseau, qui est exactement ce que ce duel coûte au joueur sur son bonus de
 * vitesse. Et il montre à quoi sert chacun des deux instants — la proposition
 * départage la vitesse, l'engagement décide de la saignée.
 *
 * Réservé au mode debug, et à une partie ouverte depuis lui : la panoplie n'a
 * rien à faire sur une vraie partie, où elle dirait aussi à l'adversaire où en
 * est l'autre.
 */
export function ChronoDebug({
  state,
  elapsedMs,
  clicReponseMs,
  clicCertitudeMs,
}: {
  state: DuelState;
  /** Le temps écoulé de la question, déjà ancré — la même horloge que l'écran de jeu. */
  elapsedMs: number;
  /** Quand le navigateur a vu le clic, en ms depuis le départ du chrono. Null tant qu'il n'a pas eu lieu. */
  clicReponseMs: number | null;
  clicCertitudeMs: number | null;
}) {
  if (state.questionElapsedMs === null) return null;

  const ecoule = elapsedMs;
  const limitMs = state.timerSeconds * 1000;
  const lectureMs = lectureDe(state.question?.question ?? "");
  const phase = phaseDeQuestion(ecoule, state.currentIndex === 0, lectureMs);
  // La saignée court depuis la fin du chrono jusqu'à l'engagement — ou
  // jusqu'à maintenant, tant qu'on n'a pas engagé.
  const engageMs = state.myStakedAtMs ?? Math.max(0, ecoule);
  const retardMs = Math.max(0, engageMs - limitMs);

  const s = (ms: number | null) => (ms === null ? "—" : `${(ms / 1000).toFixed(2)} s`);
  const ecart = (client: number | null, serveur: number | null) =>
    client === null || serveur === null ? "" : `${serveur - client >= 0 ? "+" : "−"}${Math.abs(serveur - client)} ms`;

  const lignes: { quoi: string; client: number | null; serveur: number | null; note?: string }[] = [
    { quoi: "clic proposition", client: clicReponseMs, serveur: state.myAnsweredAtMs, note: "départage la vitesse" },
    { quoi: "clic certitude", client: clicCertitudeMs, serveur: state.myStakedAtMs, note: "arrête le chrono" },
  ];

  return (
    <aside className="pointer-events-none fixed bottom-3 left-3 z-40 w-[26rem] max-w-[calc(100vw-1.5rem)] rounded-xl border-[3px] border-foreground/20 bg-card/95 p-3 font-mono text-[0.7rem] leading-relaxed shadow-xl">
      <p className="mb-1.5 font-black uppercase tracking-widest text-muted-foreground">chrono · debug</p>

      <div className="grid grid-cols-[7.5rem_1fr] gap-x-2">
        <span className="text-muted-foreground">question</span>
        <span className="truncate">
          {state.currentIndex + 1}/{state.totalQuestions} · {state.question?.id ?? "—"}
        </span>

        <span className="text-muted-foreground">phase</span>
        <span>
          {phase} · lecture {(-lectureMs / 1000).toFixed(1)} s → 0 · chrono {(limitMs / 1000).toFixed(1)} s
        </span>

        <span className="text-muted-foreground">maintenant</span>
        <span className="tabular-nums">{s(ecoule)}</span>
      </div>

      <table className="mt-1.5 w-full">
        <thead className="text-muted-foreground">
          <tr>
            <th className="text-left font-normal">geste</th>
            <th className="text-right font-normal">navigateur</th>
            <th className="text-right font-normal">serveur</th>
            <th className="text-right font-normal">écart</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {lignes.map((l) => (
            <tr key={l.quoi}>
              <td className="text-left" title={l.note}>
                {l.quoi}
              </td>
              <td className="text-right">{s(l.client)}</td>
              <td className="text-right font-black">{s(l.serveur)}</td>
              <td className="text-right text-muted-foreground">{ecart(l.client, l.serveur)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-1.5 border-t-2 border-border pt-1.5">
        retard <span className="tabular-nums font-black">{Math.round(retardMs)} ms</span> · saignée{" "}
        <span className="tabular-nums font-black" style={{ color: retardMs > 0 ? "var(--candy-lose)" : undefined }}>
          {saigneePour(retardMs) === 0 ? "0" : `−${saigneePour(retardMs)}`} pt
        </span>
        {state.myStakedAtMs === null && retardMs > 0 && <span className="text-muted-foreground"> (court toujours)</span>}
      </p>
    </aside>
  );
}
