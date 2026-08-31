"use client";

import { useState, useTransition } from "react";
import { ouvrirRevealDeDebug } from "@/app/debug/actions";
import { useDuelSounds } from "@/components/quiz/duel-sounds";
import { titleFor } from "@/components/quiz/reveal/headline";
import { PlayerColumn } from "@/components/quiz/reveal/player-column";
import { Stinger } from "@/components/quiz/reveal/stinger";
import {
  type ReglageJoueur,
  type ReglageQuestion,
  reglageParDefaut,
  reglagesAleatoires,
} from "@/lib/debug/reveal";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";

/** Le chrono d'une question ordinaire — les temps du formulaire s'y rapportent. */
const CHRONO_MS = 15_000;

/** Allonge ou raccourcit la partie sans perdre les réglages déjà posés. */
function ajuster(partie: ReglageQuestion[], combien: number): ReglageQuestion[] {
  return Array.from({ length: combien }, (_, i) => partie[i] ?? reglageParDefaut(CHRONO_MS));
}

/**
 * Le tableau de bord de mise au point.
 *
 * Il ne recopie rien : il monte les vrais composants du jeu avec des valeurs
 * qu'on choisit. Une carte de projecteur affichée ici est celle qui s'affiche
 * en partie, jouée par le même code — sans quoi l'écran mentirait sur ce
 * qu'il montre, et déboguer dessus n'apprendrait rien.
 */

/** Les cartons que le projecteur sait poser, dans l'ordre où ils se rencontrent. */
const CARTONS = [
  { id: "desert", quoi: "Personne n'a trouvé" },
  { id: "double-faute", quoi: "Deux certitudes, deux erreurs" },
  { id: "aucun-ne-cede", quoi: "Deux justes, le chrono tranche" },
  { id: "extremes", quoi: "Le doute contre la certitude" },
  { id: "pari-perdu", quoi: "Annoncé haut, manqué" },
  { id: "la-chatte", quoi: "Deux fois au hasard, deux fois juste" },
  { id: "meme-mise", quoi: "La même certitude des deux côtés" },
  { id: "photo-finish", quoi: "Départagés au centième" },
  { id: "depassement", quoi: "Le score bascule" },
  { id: "verdict", quoi: "Le mot de la fin" },
] as const;

/** Les animations du jeu, rejouables une à une : le remontage est la relance. */
const ANIMATIONS = [
  "duel-boing",
  "duel-drop",
  "duel-rise",
  "duel-pop",
  "duel-slam",
  "duel-shake",
  "duel-wobble",
  "duel-flash",
  "duel-from-left",
  "duel-from-right",
  "duel-gain",
  "duel-curtain",
] as const;

export function DebugPanel() {
  const [carton, setCarton] = useState<string>("pari-perdu");
  const [gauche, setGauche] = useState<{ juste: boolean; mise: Confidence }>({ juste: true, mise: "certain" });
  const [droite, setDroite] = useState<{ juste: boolean; mise: Confidence }>({ juste: false, mise: "high" });
  // Remonter, c'est rejouer : chaque relance change la clé des composants.
  const [prise, setPrise] = useState(0);
  const [anim, setAnim] = useState<string | null>(null);
  const [avecSon, setAvecSon] = useState(false);
  const [partie, setPartie] = useState<ReglageQuestion[]>(() => ajuster([], 3));
  const [enCours, demarrer] = useTransition();
  const playFx = useDuelSounds(avecSon, 0.6);

  const rang = (c: Confidence) => CONFIDENCE_OPTIONS.findIndex((o) => o.value === c);
  const carte = titleFor(
    carton,
    "Toi",
    "L'autre",
    gauche.juste,
    droite.juste,
    3400,
    5900,
    gauche.juste ? 42 : 30,
    droite.juste ? 38 : 30,
    rang(gauche.mise),
    rang(droite.mise),
    `debug-${prise}`,
  );

  const bouton = "candy-btn px-4 py-2 text-sm";
  const actif = { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" };
  const inactif = { background: "var(--card)", borderColor: "var(--border)" };

  return (
    <div className="flex flex-col gap-8">
      <section>
        <div className="mb-3 flex flex-wrap items-baseline gap-4">
          <h2 className="text-xl font-black">Projecteur</h2>
          <p className="text-xs text-muted-foreground">
            Les vrais composants du duel, montés avec les valeurs choisies. Relancer remonte tout.
          </p>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {CARTONS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCarton(c.id);
                setPrise((n) => n + 1);
              }}
              title={c.quoi}
              className={bouton}
              style={carton === c.id ? actif : inactif}
            >
              {c.id}
            </button>
          ))}
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          {[
            { qui: "Toi", etat: gauche, poser: setGauche },
            { qui: "L'autre", etat: droite, poser: setDroite },
          ].map(({ qui, etat, poser }) => (
            <div key={qui} className="candy-panel flex flex-wrap items-center gap-2 px-4 py-3">
              <span className="w-16 text-sm font-black">{qui}</span>
              <button
                type="button"
                onClick={() => {
                  poser({ ...etat, juste: !etat.juste });
                  setPrise((n) => n + 1);
                }}
                className="candy-btn px-3 py-1.5 text-xs text-white"
                style={{
                  background: etat.juste ? "var(--candy-win)" : "var(--candy-lose)",
                  borderColor: "var(--border)",
                }}
              >
                {etat.juste ? "juste" : "faux"}
              </button>
              <select
                value={etat.mise}
                onChange={(e) => {
                  poser({ ...etat, mise: e.target.value as Confidence });
                  setPrise((n) => n + 1);
                }}
                className="rounded-lg border-[3px] border-border bg-card px-2 py-1.5 text-xs"
              >
                {CONFIDENCE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.emoji} {o.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setPrise((n) => n + 1)} className={bouton} style={actif}>
            Rejouer
          </button>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input type="checkbox" checked={avecSon} onChange={(e) => setAvecSon(e.target.checked)} />
            avec le son
          </label>
          <span className="text-xs text-muted-foreground">
            {carte ? `carton « ${carte.title} »` : "aucun carton pour cette combinaison"}
          </span>
        </div>

        {/* `transform` fait de ce cadre le bloc conteneur de ses descendants
            en position fixe : le carton du projecteur, qui se pose à 18 % du
            haut de la fenêtre en partie, se pose ici à 18 % du haut du cadre.
            Sans cela il flottait par-dessus la page — et dès qu'on faisait
            défiler, il venait couvrir les commandes et avalait les clics.
            C'est le mécanisme qui avait causé la bande claire sous Firefox,
            employé cette fois à dessein. */}
        <div
          className="relative min-h-[26rem] overflow-hidden rounded-2xl border-[3px] border-border p-4"
          style={{ transform: "translate(0)" }}
        >
          {carte && (
            <Stinger
              key={`${carton}-${prise}`}
              title={carte.title}
              subtitle={carte.subtitle}
              tone={carte.tone}
              joker={carte.joker}
              playFx={playFx}
              onTear={() => {}}
              // Le carton est en plein écran, comme en partie : sans retrait
              // automatique il couvrirait les chiffres jusqu'au clic, et
              // enchaîner deux essais demanderait un geste de trop.
              autoTearMs={2600}
            />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <PlayerColumn
              key={`g-${prise}`}
              who="Toi"
              avatar="renard"
              tone="var(--candy-p1)"
              side="left"
              stake={gauche.mise}
              choice="Le lac Tchad"
              correct={gauche.juste}
              answeredMs={3400}
              breakdown={null}
              showStake
              showChoice
              showPoints={false}
            />
            <PlayerColumn
              key={`d-${prise}`}
              who="L'autre"
              avatar="poulpe"
              tone="var(--candy-p2)"
              side="right"
              stake={droite.mise}
              choice="Le lac Assal"
              correct={droite.juste}
              answeredMs={5900}
              breakdown={null}
              showStake
              showChoice
              showPoints={false}
            />
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-baseline gap-4">
          <h2 className="text-xl font-black">Une partie entière</h2>
          <p className="text-xs text-muted-foreground">
            Fabrique une partie déjà jouée sur de vraies questions, et ouvre son reveal. Les réponses s&apos;écrivent
            dans les mêmes tables qu&apos;en partie : ce qu&apos;on voit ensuite est le vrai écran, pas une maquette.
          </p>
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
            onClick={() => demarrer(async () => void (await ouvrirRevealDeDebug(partie)))}
            className="candy-btn px-5 py-2.5 text-sm text-white disabled:opacity-50"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            {enCours ? "On fabrique…" : "Ouvrir le reveal"}
          </button>
          <span className="text-xs text-muted-foreground">
            Les questions sont tirées du corpus, hors des derniers duels joués — comme une vraie partie.
          </span>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-black">Animations</h2>
        <div className="flex flex-wrap gap-2">
          {ANIMATIONS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => {
                setAnim(null);
                // Le temps d'un rendu sans l'élément : sans ce passage par
                // null, remonter la même classe ne relance rien.
                requestAnimationFrame(() => setAnim(a));
              }}
              className={bouton}
              style={anim === a ? actif : inactif}
            >
              {a}
            </button>
          ))}
        </div>
        <div className="mt-4 grid min-h-24 place-items-center rounded-2xl border-[3px] border-border">
          {anim && (
            <span key={anim} className={`${anim} candy-btn px-8 py-4 text-lg`} style={{ background: "var(--card)" }}>
              {anim}
            </span>
          )}
        </div>
      </section>

    </div>
  );
}
