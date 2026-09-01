"use client";

import { useState, useTransition } from "react";
import {
  type ReglageJoueur,
  type ReglageQuestion,
  reglageParDefaut,
  reglagesAleatoires,
} from "@/lib/debug/reveal";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";

/**
 * Le formulaire d'une partie fabriquée de toutes pièces.
 *
 * Le même pour le projecteur et pour le récapitulatif : les deux écrans se
 * regardent sur la même partie, et n'ont pas à demander deux fois les mêmes
 * réglages. Seule change la porte qu'on ouvre à la fin.
 *
 * Rien n'est simulé en aval — la partie s'écrit dans les mêmes tables qu'une
 * vraie et se relit par le même code, si bien que ce qu'on voit ensuite est
 * le vrai écran et non une maquette.
 */

/** Le chrono d'une question ordinaire — les temps du formulaire s'y rapportent. */
const CHRONO_MS = 15_000;

/** Allonge ou raccourcit la partie sans perdre les réglages déjà posés. */
function ajuster(partie: ReglageQuestion[], combien: number): ReglageQuestion[] {
  return Array.from({ length: combien }, (_, i) => partie[i] ?? reglageParDefaut(CHRONO_MS));
}

export function PartieReglable({
  titre,
  quoi,
  libelleBouton,
  ouvrir,
}: {
  titre: string;
  quoi: string;
  libelleBouton: string;
  /** L'action serveur qui fabrique la partie et redirige vers l'écran voulu. */
  ouvrir: (reglages: ReglageQuestion[]) => Promise<void>;
}) {
  const [partie, setPartie] = useState<ReglageQuestion[]>(() => ajuster([], 3));
  const [enCours, demarrer] = useTransition();
  const bouton = "candy-btn px-4 py-2 text-sm";
  const actif = { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" };
  const inactif = { background: "var(--card)", borderColor: "var(--border)" };

  return (
      <section>
        <div className="mb-3 flex flex-wrap items-baseline gap-4">
          <h2 className="text-xl font-black">{titre}</h2>
          <p className="text-xs text-muted-foreground">{quoi}</p>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          {[1, 3, 5, 7].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPartie((p) => ajuster(p, n))}
              className={bouton}
              style={partie.length === n ? actif : inactif}
            >
              {n} question{n > 1 ? "s" : ""}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPartie(reglagesAleatoires(partie.length, CHRONO_MS))}
            className={bouton}
            style={inactif}
          >
            🎲 Randomiser
          </button>
        </div>

        <div className="mb-4 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-black">#</th>
                <th className="py-1 pr-2 font-black">Toi</th>
                <th className="py-1 pr-2 font-black">Bot</th>
              </tr>
            </thead>
            <tbody>
              {partie.map((q, i) => (
                <tr key={i} className="border-t-[3px] border-border/60">
                  <td className="py-2 pr-2 font-black tabular-nums">{i + 1}</td>
                  {(["moi", "lui"] as const).map((cote) => {
                    const j = q[cote];
                    const poser = (suite: Partial<ReglageJoueur>) =>
                      setPartie((p) => p.map((r, k) => (k === i ? { ...r, [cote]: { ...r[cote], ...suite } } : r)));
                    return (
                      <td key={cote} className="py-2 pr-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            // Trois états dans un bouton : juste, faux, pas de réponse.
                            // Une case à cocher de plus par joueur et par question
                            // rendait le tableau illisible.
                            onClick={() =>
                              poser(
                                j.ms === null
                                  ? { juste: true, ms: Math.round(CHRONO_MS * 0.4) }
                                  : j.juste
                                    ? { juste: false }
                                    : { juste: false, ms: null },
                              )
                            }
                            className="candy-btn px-3 py-1 text-xs text-white"
                            style={{
                              background:
                                j.ms === null
                                  ? "var(--muted-foreground)"
                                  : j.juste
                                    ? "var(--candy-win)"
                                    : "var(--candy-lose)",
                              borderColor: "var(--border)",
                            }}
                          >
                            {j.ms === null ? "sans réponse" : j.juste ? "juste" : "faux"}
                          </button>
                          <select
                            value={j.confiance}
                            disabled={j.ms === null}
                            onChange={(e) => poser({ confiance: e.target.value as Confidence })}
                            className="rounded-lg border-[3px] border-border bg-card px-2 py-1 text-xs disabled:opacity-40"
                          >
                            {CONFIDENCE_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.emoji} {o.label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="range"
                            min={0}
                            max={CHRONO_MS}
                            step={100}
                            value={j.ms ?? 0}
                            disabled={j.ms === null}
                            onChange={(e) => poser({ ms: Number(e.target.value) })}
                            className="w-24 disabled:opacity-40"
                            aria-label={`Temps de réponse — question ${i + 1}, ${cote === "moi" ? "toi" : "bot"}`}
                          />
                          <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">
                            {j.ms === null ? "—" : `${(j.ms / 1000).toFixed(1)} s`}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={enCours}
            onClick={() => demarrer(async () => void (await ouvrir(partie)))}
            className="candy-btn px-5 py-2.5 text-sm text-white disabled:opacity-50"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            {enCours ? "On fabrique…" : libelleBouton}
          </button>
          <span className="text-xs text-muted-foreground">
            Les questions sont tirées du corpus, hors des derniers duels joués — comme une vraie partie.
          </span>
        </div>
      </section>
  );
}
