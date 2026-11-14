"use client";

import { useState } from "react";
import { useDuelSounds } from "@/components/quiz/duel-sounds";
import { titleFor } from "@/components/quiz/reveal/headline";
import { PlayerColumn } from "@/components/quiz/reveal/player-column";
import { Stinger } from "@/components/quiz/reveal/stinger";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";
import { REGLAGE_ACTIF } from "@/lib/reveal/reglage";
import { VINYLES, type Vinyle } from "@/lib/reveal/vinyle";

/**
 * Le contrôle du projecteur, élément par élément.
 *
 * Il ne recopie rien : il monte les vrais composants du jeu avec des valeurs
 * qu'on choisit. Une carte de projecteur affichée ici est celle qui s'affiche
 * en partie, jouée par le même code — sans quoi l'écran mentirait sur ce
 * qu'il montre, et déboguer dessus n'apprendrait rien.
 *
 * Il ne porte plus que ça : la fabrique de parties et les animations, qui
 * partageaient cet écran sans rapport entre elles, ont leurs onglets.
 */

/** Les stickers que le projecteur sait poser, dans l'ordre où ils se rencontrent. */
const STICKERS = [
  { id: "desert", quoi: "Personne n'a trouvé" },
  { id: "desert-2", quoi: "Personne n'a trouvé, chacun de son côté" },
  { id: "silence", quoi: "Personne n'a tenté" },
  { id: "forfait", quoi: "L'un a joué, l'autre a laissé filer" },
  { id: "double-faute", quoi: "Deux certitudes, deux erreurs" },
  { id: "aucun-ne-cede", quoi: "Deux justes, le chrono tranche" },
  { id: "extremes", quoi: "Le doute contre la certitude" },
  { id: "pari-perdu", quoi: "Annoncé haut, manqué" },
  { id: "la-chatte", quoi: "Deux fois au hasard, deux fois juste" },
  { id: "meme-mise", quoi: "La même certitude des deux côtés" },
  { id: "photo-finish", quoi: "Départagés au centième" },
  { id: "photo-finish-2", quoi: "Même seconde, même mise" },
  { id: "depassement", quoi: "Le score bascule" },
  { id: "verdict", quoi: "Le mot de la fin" },
] as const;

export function ProjecteurPanel() {
  const [sticker, setSticker] = useState<string>("pari-perdu");
  const [gauche, setGauche] = useState<{ juste: boolean; mise: Confidence }>({ juste: true, mise: "certain" });
  const [droite, setDroite] = useState<{ juste: boolean; mise: Confidence }>({ juste: false, mise: "high" });
  // Remonter, c'est rejouer : chaque relance change la clé des composants.
  const [prise, setPrise] = useState(0);
  const [avecSon, setAvecSon] = useState(false);
  // Le vinyle se choisit ici aussi : c'est le seul sticker du debug qu'on
  // peut décoller, donc le seul où regarder le dos de chacun.
  const [vinyle, setVinyle] = useState<Vinyle>(REGLAGE_ACTIF.stickers.vinyle);
  const playFx = useDuelSounds(avecSon, 0.6);

  const rang = (c: Confidence) => CONFIDENCE_OPTIONS.findIndex((o) => o.value === c);
  const carte = titleFor(
    sticker,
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
          {STICKERS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSticker(c.id);
                setPrise((n) => n + 1);
              }}
              title={c.quoi}
              className={bouton}
              style={sticker === c.id ? actif : inactif}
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
                className="candy-btn px-3 py-1.5 text-xs text-[var(--candy-ink)]"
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
          <span className="flex gap-1.5" role="group" aria-label="Vinyle du sticker">
            {VINYLES.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={vinyle === v.id}
                onClick={() => {
                  setVinyle(v.id);
                  setPrise((n) => n + 1);
                }}
                className="candy-btn px-3 py-1.5 text-xs"
                style={vinyle === v.id ? actif : inactif}
              >
                {v.nom}
              </button>
            ))}
          </span>
          <span className="text-xs text-muted-foreground">
            {carte ? `sticker « ${carte.title} »` : "aucun sticker pour cette combinaison"}
          </span>
        </div>

        {/* `transform` fait de ce cadre le bloc conteneur de ses descendants
            en position fixe : le sticker du projecteur, qui se pose à 18 % du
            haut de la fenêtre en partie, se pose ici à 18 % du haut du cadre.
            Sans cela il flottait par-dessus la page — et dès qu'on faisait
            défiler, il venait couvrir les commandes et avalait les clics.
            C'est le mécanisme qui avait causé la bande claire sous Firefox,
            employé cette fois à dessein. */}
        <div
          className="relative min-h-[19rem] overflow-hidden rounded-2xl border-[3px] border-border p-4"
          style={{ transform: "translate(0)" }}
        >
          {carte && (
            <Stinger
              key={`${sticker}-${prise}`}
              title={carte.title}
              subtitle={carte.subtitle}
              tone={carte.tone}
              joker={carte.joker}
              playFx={playFx}
              vinyle={vinyle}
              // Comme en partie : il reste collé jusqu'à ce qu'on le décolle.
              // « Rejouer », ou changer un réglage, en repose un neuf.
              onTear={() => {}}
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
              showStake
              showChoice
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
              showStake
              showChoice
            />
          </div>
        </div>
      </section>


    </div>
  );
}
