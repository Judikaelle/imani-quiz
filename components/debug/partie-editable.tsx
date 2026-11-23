"use client";

import { Crans } from "@/components/quiz/crans";
import { ajuster, formatsProposes, type ReglageJoueur, type ReglageQuestion, reglagesAleatoires } from "@/lib/debug/reveal";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";

/**
 * La partie qu'on fabrique : combien de questions, et ce que chacun y a fait.
 *
 * Extrait du formulaire du projecteur, qui était le seul à le porter. Le Banc
 * veut le même tableau pour régler le reveal sur la situation qui l'intéresse
 * — et non sur un des cas écrits d'avance — et deux tableaux qui se
 * ressemblent finissent toujours par diverger sur un détail qui compte.
 */

/** Le chrono d'une question ordinaire — les temps du formulaire s'y rapportent. */
export const CHRONO_MS = 15_000;

export function TableauDeLaPartie({
  partie,
  onChange,
}: {
  partie: ReglageQuestion[];
  onChange: (suite: ReglageQuestion[]) => void;
}) {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="text-[calc(0.7rem*var(--echelle-texte,1))] font-bold text-muted-foreground">questions</span>
        <Crans
          value={partie.length}
          options={formatsProposes(partie.length)}
          etiquette="Questions"
          onChange={(n) => onChange(ajuster(partie, n, CHRONO_MS))}
        />
        <button
          type="button"
          onClick={() => onChange(reglagesAleatoires(partie.length, CHRONO_MS))}
          className="candy-btn px-4 py-2 text-sm"
          style={{ background: "var(--card)", borderColor: "var(--border)" }}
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
              <th className="py-1 pr-2 font-black">Si les deux ratent</th>
            </tr>
          </thead>
          <tbody>
            {partie.map((q, i) => (
              <tr key={i} className="border-t-[3px] border-border/60">
                <td className="py-2 pr-2 font-black tabular-nums">{i + 1}</td>
                {(["moi", "lui"] as const).map((cote) => {
                  const j = q[cote];
                  const qui = cote === "moi" ? "toi" : "bot";
                  const poser = (suite: Partial<ReglageJoueur>) =>
                    onChange(partie.map((r, k) => (k === i ? { ...r, [cote]: { ...r[cote], ...suite } } : r)));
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
                          className="candy-btn px-3 py-1 text-xs text-[var(--candy-ink)]"
                          style={{
                            background:
                              j.ms === null ? "var(--muted-foreground)" : j.juste ? "var(--candy-win)" : "var(--candy-lose)",
                            borderColor: "var(--border)",
                          }}
                        >
                          {j.ms === null ? "sans réponse" : j.juste ? "juste" : "faux"}
                        </button>
                        {/*
                          Les cinq niveaux à l'écran plutôt qu'une liste
                          déroulante : on les compare d'un coup d'œil, et
                          changer de niveau ne demande plus d'ouvrir, lire,
                          viser, cliquer. Les libellés tiendraient sur trois
                          lignes dans cette cellule, d'où l'emoji seul — le
                          nom complet est porté par chaque cran.
                        */}
                        <Crans
                          value={j.confiance}
                          options={CONFIDENCE_OPTIONS.map((o) => o.value)}
                          label={(v) => CONFIDENCE_OPTIONS.find((o) => o.value === v)?.emoji ?? String(v)}
                          nomDuCran={(v) => {
                            const o = CONFIDENCE_OPTIONS.find((c) => c.value === v);
                            return o ? `${o.emoji} ${o.label}` : String(v);
                          }}
                          etiquette={`Confiance — question ${i + 1}, ${qui}`}
                          desactive={j.ms === null}
                          onChange={(confiance) => poser({ confiance: confiance as Confidence })}
                        />
                        <input
                          type="range"
                          min={0}
                          max={CHRONO_MS}
                          step={100}
                          value={j.ms ?? 0}
                          disabled={j.ms === null}
                          onChange={(e) => poser({ ms: Number(e.target.value) })}
                          className="w-24 disabled:opacity-40"
                          aria-label={`Temps de réponse — question ${i + 1}, ${qui}`}
                        />
                        <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">
                          {j.ms === null ? "—" : `${(j.ms / 1000).toFixed(1)} s`}
                        </span>
                      </div>
                    </td>
                  );
                })}
                {/*
                  Deux erreurs sur la MÊME réponse ou chacun sur la sienne : ça
                  ne change rien aux points et tout au récit — le projecteur
                  raconte le premier cas d'un bloc et le second joueur par
                  joueur. Sans cette case, le Banc ne pourrait montrer qu'un des
                  deux déserts, et c'est justement le genre de choix qu'on vient
                  y juger.

                  Elle ne s'affiche que quand les deux se trompent : partout
                  ailleurs elle ne décide de rien, et une case sans effet est
                  pire qu'une case absente.
                */}
                <td className="py-2 pr-2">
                  {q.moi.ms !== null && !q.moi.juste && q.lui.ms !== null && !q.lui.juste ? (
                    <button
                      type="button"
                      onClick={() =>
                        onChange(partie.map((r, k) => (k === i ? { ...r, memeErreur: !r.memeErreur } : r)))
                      }
                      className="candy-btn bg-card px-3 py-1 text-xs"
                    >
                      {q.memeErreur ? "même erreur" : "erreurs différentes"}
                    </button>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
