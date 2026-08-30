"use client";

import { useState } from "react";
import Link from "next/link";
import { GamepadDiagnostic } from "@/components/quiz/gamepad-diagnostic";
import { useDuelSounds } from "@/components/quiz/duel-sounds";
import { titleFor } from "@/components/quiz/reveal/headline";
import { PlayerColumn } from "@/components/quiz/reveal/player-column";
import { Stinger } from "@/components/quiz/reveal/stinger";
import { VERSION } from "@/lib/changelog";
import type { CorpusStats, JeuStats } from "@/lib/debug/stats";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";
import { NAV_FORWARD } from "@/lib/nav/transition";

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

function Chiffre({ valeur, quoi, ton }: { valeur: number | string; quoi: string; ton?: string }) {
  return (
    <div className="candy-panel px-4 py-3">
      <p className="text-2xl font-black tabular-nums" style={{ color: ton ?? "var(--foreground)" }}>
        {valeur}
      </p>
      <p className="text-xs text-muted-foreground">{quoi}</p>
    </div>
  );
}

export function DebugPanel({
  username,
  corpus,
  jeu,
  duels,
}: {
  username: string;
  corpus: CorpusStats;
  jeu: JeuStats;
  duels: { id: string; opponent: string | null; createdAt: Date }[];
}) {
  const [carton, setCarton] = useState<string>("pari-perdu");
  const [gauche, setGauche] = useState<{ juste: boolean; mise: Confidence }>({ juste: true, mise: "certain" });
  const [droite, setDroite] = useState<{ juste: boolean; mise: Confidence }>({ juste: false, mise: "high" });
  // Remonter, c'est rejouer : chaque relance change la clé des composants.
  const [prise, setPrise] = useState(0);
  const [anim, setAnim] = useState<string | null>(null);
  const [avecSon, setAvecSon] = useState(false);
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
        <h2 className="mb-3 text-xl font-black">Corpus</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Chiffre valeur={corpus.questions} quoi="questions" />
          <Chiffre valeur={corpus.verifiees} quoi="vérifiées" ton="var(--candy-win)" />
          <Chiffre valeur={corpus.signalees} quoi="signalées" ton="var(--candy-lose)" />
          <Chiffre valeur={corpus.avecAstuce} quoi="avec astuce" ton="var(--candy-gold)" />
          <Chiffre valeur={corpus.avecExplication} quoi="avec explication" />
          <Chiffre
            valeur={corpus.verifieesSansAstuce}
            quoi="vérifiées sans astuce"
            ton={corpus.verifieesSansAstuce > 0 ? "var(--candy-lose)" : "var(--candy-win)"}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-black">Parties</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Chiffre valeur={jeu.duels} quoi="duels créés" />
          <Chiffre valeur={jeu.duelsTermines} quoi="terminés" />
          <Chiffre valeur={jeu.reponses} quoi="réponses" />
          <Chiffre
            valeur={jeu.reponses ? `${Math.round((jeu.bonnesReponses / jeu.reponses) * 100)} %` : "—"}
            quoi="de réussite"
          />
        </div>
      </section>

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

        <div className="relative min-h-[22rem] overflow-hidden rounded-2xl border-[3px] border-border p-4">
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

      <section>
        <h2 className="mb-3 text-xl font-black">Derniers duels</h2>
        {duels.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun duel joué depuis ce compte.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {duels.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/duel/${d.id}`}
                  transitionTypes={[NAV_FORWARD]}
                  className="flex items-baseline justify-between rounded-lg px-3 py-2 text-sm hover:bg-card"
                >
                  <span>contre {d.opponent ?? "?"}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {d.createdAt.toLocaleString("fr-FR")} · {d.id.slice(0, 8)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-black">Manette</h2>
        <div className="candy-card p-5">
          <GamepadDiagnostic />
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        Version {VERSION} · compte {username}
      </p>
    </div>
  );
}
