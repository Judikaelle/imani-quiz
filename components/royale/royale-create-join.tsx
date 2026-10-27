"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { creerPartieAction } from "@/app/multi/actions";
import { rejoindreRoyaleAction } from "@/app/royale/actions";
import { Affiche, AreneDeLAffiche, Ajustements, JaiUnCode, Tuile } from "@/components/quiz/affiche";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { COULEURS_DES_MODES, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
import { BORNES } from "@/lib/duel/bornes";
import { bornesDesBots, plafondDe } from "@/lib/multi/regles";
import { NAV_FORWARD } from "@/lib/nav/transition";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";
import { CRANS } from "@/lib/multi/reglages-du-salon";

/** Les mêmes crans de temps que partout ailleurs : on ne réapprend pas les réglages en changeant de mode. */
const TIMER_OPTIONS = CRANS.temps;

/**
 * Les vies distribuées au départ — décision de l'hôte.
 *
 * Une vie fait une royale courte et brutale, cinq une royale qui dure. Trois
 * est ce que le jeu annonce, et c'est le défaut de `BORNES.vies`. Les crans
 * restent dans ces bornes : la création est une action serveur, donc une
 * adresse qu'on appelle avec la valeur qu'on veut, et c'est `borner()` qui
 * tranche — pas cette liste.
 */
const VIES_OPTIONS = CRANS.vies;

/**
 * Combien de bots à la table.
 *
 * Quarante-neuf est la table pleine sans personne d'autre, et c'est le seul
 * cran qui compte vraiment : on ne réunira pas cinquante personnes pour
 * vérifier un correctif. Les deux du milieu sont là pour les royales qu'on joue
 * réellement à quelques-uns, en complétant la table.
 */
const BOT_COUNTS = [0, 9, 24, bornesDesBots("royale").max];

/**
 * Créer un Battle Royale, ou en rejoindre un.
 *
 * PAS DE RÉGLAGE « QUESTIONS », ET CE N'EST PAS UN OUBLI : une royale ne
 * s'arrête pas au bout de sa liste, elle s'arrête quand il ne reste qu'une
 * personne — le tampon rallonge la liste en cours de partie. Un cran
 * « 10 questions » promettrait une longueur que le mode ne tient pas, et c'est
 * la même raison qui fait taire le « /M » du compteur pendant la partie. La
 * jauge du mode est le nombre de joueurs encore en lice.
 *
 * `creerPartieAction` est empruntée au Multijoueur telle quelle : elle accepte
 * déjà le mode et les vies initiales. Seul « Rejoindre » sans code demandait sa
 * propre action — voir `app/royale/actions.ts`.
 */
export function RoyaleConfig({ themes }: { themes: ThemeWithCount[] }) {
  return (
    <div className="flex flex-col gap-6">
      <JaiUnCode>
        <RoyaleJoinPanel />
      </JaiUnCode>
      <RoyaleCreatePanel themes={themes} />
    </div>
  );
}

function RoyaleCreatePanel({ themes }: { themes: ThemeWithCount[] }) {
  const router = useRouter();
  const [timerSeconds, setTimerSeconds] = useState(15);
  const [vies, setVies] = useState<number>(BORNES.vies.defaut);
  const [theme, setTheme] = useState<string | null>(null);
  const [bots, setBots] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const lancer = () => {
    setError(null);
    startTransition(async () => {
      try {
        const cree = await creerPartieAction({ timerSeconds, theme, bots, mode: "royale", viesInitiales: vies });
        if ("refus" in cree) {
          // Le quota des comptes de démonstration (lib/securite/quota.ts) :
          // un refus qui se dit, pas une panne.
          setError(cree.refus);
          return;
        }
        const { id } = cree;
        router.push(`/royale/${id}`, { transitionTypes: [NAV_FORWARD] });
      } catch {
        setError("Aucune question disponible pour ce thème — essaie un autre réglage.");
      }
    });
  };

  const resume = `${timerSeconds} s · ${vies} vie${vies > 1 ? "s" : ""} · ${bots > 0 ? `${bots} bot${bots > 1 ? "s" : ""}` : "sans bot"} · ${libelleDesMatieres(theme, (slug) => themes.find((t) => t.slug === slug)?.name)}`;
  // Ce que la porte promet, une fois les bots assis. Jamais « ça démarre » :
  // la salle s'ouvre en salon, et c'est l'hôte qui lance quand il veut.
  const placesRestantes = plafondDe("royale") - 1 - bots;
  const note =
    placesRestantes > 0
      ? `Tu reçois un code à partager — encore ${placesRestantes} place${placesRestantes > 1 ? "s" : ""}.`
      : "La table est pleine ; tu lances quand tu veux, depuis le salon.";

  return (
    <>
      <Affiche
        titre="Battle Royale"
        accroche={`Jusqu’à ${plafondDe("royale")} à table. Une erreur coûte une vie, le silence aussi. Le dernier debout gagne.`}
        teinte={COULEURS_DES_MODES.royale.teinte}
        visuel={<AreneDeLAffiche bots={bots} places={plafondDe("royale")} />}
      >
        <PorteDeJeu titre="Ouvrir une royale" note={note} resume={resume} {...COULEURS_DES_MODES.royale} principal enCours={pending} onClick={lancer} />
        {error && <p className="text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
      </Affiche>

      <Ajustements titre="Ajuster la royale" colonnes={3}>
        <Tuile
          nom="Vies"
          valeur={
            <>
              {vies}
              <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 20.5s-8-4.8-8-11A4.5 4.5 0 0 1 12 6.6 4.5 4.5 0 0 1 20 9.5c0 6.2-8 11-8 11z"
                  fill="var(--candy-lose)"
                  stroke="var(--candy-ink)"
                  strokeWidth="1.8"
                />
              </svg>
            </>
          }
          note="au départ, pour tout le monde"
        >
          <Crans value={vies} options={VIES_OPTIONS} etiquette="Vies au départ" onChange={setVies} />
        </Tuile>
        {/* CE RÉGLAGE EST UNE DURÉE, et il l'est redevenu : une question longue
            s'allongeait d'une seconde par quinze caractères, jusqu'à deux fois
            et demie le réglage, et cette phrase l'annonçait. Le chrono dure
            maintenant le temps réglé (`questionTimerSeconds`) ; la lecture de
            l'énoncé a sa propre phase, avant qu'il ne parte. */}
        <Tuile
          nom="Temps"
          valeur={`${timerSeconds} s`}
          note={`Chaque question dure exactement ${timerSeconds} s. L’énoncé a son propre temps de lecture, avant que le chrono ne parte.`}
        >
          <Crans
            value={timerSeconds}
            options={TIMER_OPTIONS}
            label={(v) => `${v} s`}
            etiquette="Temps par question"
            onChange={setTimerSeconds}
          />
        </Tuile>
        <Tuile nom="Bots" valeur={bots} note="pour remplir l’arène">
          <Crans value={bots} options={BOT_COUNTS} etiquette="Bots à la table" onChange={setBots} />
        </Tuile>
        <Tuile nom="Matières" large>
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette="Matières" />
        </Tuile>
      </Ajustements>
    </>
  );
}

function RoyaleJoinPanel() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const rejoindre = () => {
    setError(null);
    startTransition(async () => {
      const result = await rejoindreRoyaleAction(code);
      if ("error" in result) {
        setError(
          result.error === "full"
            ? code.trim()
              ? `Cette royale est complète — ${plafondDe("royale")} personnes, c'est le maximum.`
              : "Toutes les royales en attente sont complètes — ouvres-en une."
            : code.trim()
              ? "Code introuvable, ou la royale a déjà commencé."
              : "Aucune royale en attente — ouvres-en une.",
        );
        return;
      }
      router.push(`/royale/${result.id}`, { transitionTypes: [NAV_FORWARD] });
    });
  };

  return (
    <div className="candy-panel p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">
          On t&apos;a donné un code ?
        </h2>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="XXXXX"
          maxLength={5}
          aria-label="Code de la royale"
          className="min-w-0 flex-1 rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-center font-mono text-sm font-semibold tracking-[0.35em] outline-none transition placeholder:text-border focus:border-foreground/35"
        />
        <button
          type="button"
          disabled={pending}
          onClick={rejoindre}
          className="candy-btn px-5 py-2.5 text-sm disabled:opacity-50"
          style={{ background: "var(--candy-magic)", borderColor: "#6f3fd0", color: "#150a2c" }}
        >
          Rejoindre
        </button>
      </div>
      {error && <p className="mt-2 text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
    </div>
  );
}
