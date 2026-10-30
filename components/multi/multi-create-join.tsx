"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";
import { creerPartieAction, rejoindrePartieAction } from "@/app/multi/actions";
import { MultiMatchCreatePanel, MultiMatchJoinPanel } from "@/components/multi/multi-match-create-join";
import { Affiche, Ajustements, JaiUnCode, Tuile } from "@/components/quiz/affiche";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { COULEURS_DES_MODES, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
import { MATCH_ROUND_COUNTS, roundsToWin } from "@/lib/multi/match-format";
import { CRANS } from "@/lib/multi/reglages-du-salon";
import { MULTI_MAX_JOUEURS } from "@/lib/multi/regles";
import { NAV_FORWARD } from "@/lib/nav/transition";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";

/** Les mêmes crans que le duel : on ne réapprend pas les réglages en changeant de mode. */
const QUESTION_COUNTS = CRANS.questions;
const TIMER_OPTIONS = CRANS.temps;
/** De zéro — de vrais joueurs rejoindront au code — à sept, la table pleine sans personne d'autre. */
const BOT_COUNTS = [0, 1, 3, MULTI_MAX_JOUEURS - 1];

/**
 * Le format d'une partie, en tête de ses réglages.
 *
 * Les Playoffs à plusieurs avaient leur écran, atteint par un lien en bas de
 * celui-ci — et le commentaire qui les y justifiait disait déjà l'essentiel :
 * « une variante de ce mode-ci, pas un mode à part ». Ils sont donc remontés
 * là où l'on choisit comment on joue, à côté de la partie d'une manche.
 *
 * Le choix commande tout l'écran, sauf le code qu'on tape pour rejoindre. Il
 * le commandait aussi — les deux salons restent distincts en base (`partie`
 * d'un côté, `partie_match` de l'autre), et leurs codes peuvent se
 * télescoper —, et le code d'un match tapé sur « Rapide » restait introuvable.
 * Depuis le 30 octobre 2026, un code se cherche dans les deux, et le salon qui
 * attend tranche une collision (lib/multi/rejoindre.ts). Le format ne choisit
 * plus que le salon d'un « Rejoindre » sans code.
 */
export type FormatDePartie = "rapide" | (typeof MATCH_ROUND_COUNTS)[number];

const FORMATS: readonly FormatDePartie[] = ["rapide", ...MATCH_ROUND_COUNTS];

const libelleDuFormat = (f: FormatDePartie) => (f === "rapide" ? "Rapide" : `BO${f}`);

/** La tuile du format : la première des réglages, puisqu'elle décide des autres. */
function TuileDuFormat({ value, onChange }: { value: FormatDePartie; onChange: (v: FormatDePartie) => void }) {
  return (
    <Tuile
      nom="Format"
      valeur={libelleDuFormat(value)}
      note={value === "rapide" ? "Une manche, un classement." : `${roundsToWin(value)} manches gagnantes.`}
    >
      <Crans value={value} options={FORMATS} label={libelleDuFormat} etiquette="Format" onChange={onChange} />
    </Tuile>
  );
}

/**
 * L'écran Multijoueur en entier : rejoindre au code, l'affiche du format
 * choisi, puis ses réglages.
 *
 * Un seul composant plutôt que deux posés côte à côte par la page, parce que
 * le format est un état partagé entre la création et le fait de rejoindre.
 *
 * @param formatInitial Les Playoffs pour `/multi/match`, qui reste servi pour
 * les liens directs : c'est le même écran, ouvert sur un BO3.
 */
export function MultiConfig({
  themes,
  formatInitial = "rapide",
}: {
  themes: ThemeWithCount[];
  formatInitial?: FormatDePartie;
}) {
  const [format, setFormat] = useState<FormatDePartie>(formatInitial);
  const tuileDuFormat = <TuileDuFormat value={format} onChange={setFormat} />;
  const jaiUnCode = <JaiUnCode>{format === "rapide" ? <MultiJoinPanel /> : <MultiMatchJoinPanel />}</JaiUnCode>;
  return (
    <div className="flex flex-col gap-4">
      {format === "rapide" ? (
        <MultiCreatePanel themes={themes} tuileDuFormat={tuileDuFormat} jaiUnCode={jaiUnCode} />
      ) : (
        <MultiMatchCreatePanel themes={themes} format={format} tuileDuFormat={tuileDuFormat} jaiUnCode={jaiUnCode} />
      )}
    </div>
  );
}

/**
 * Créer une partie à plusieurs.
 *
 * Un seul geste : on choisit ses réglages — questions, temps, matière, et le
 * nombre de bots à la table — puis on lance. « Lancer la partie » crée
 * toujours la salle et s'arrête là, quel que soit le nombre de bots : elle
 * s'ouvre en salon, le temps qu'un code circule. Démarrer aussitôt aurait
 * fermé la porte à qui rejoint après coup — un salon à trois bots n'aurait
 * plus jamais accueilli personne d'autre, alors qu'il reste cinq places.
 */
function MultiCreatePanel({
  themes,
  tuileDuFormat,
  jaiUnCode,
}: {
  themes: ThemeWithCount[];
  tuileDuFormat: ReactNode;
  jaiUnCode: ReactNode;
}) {
  const router = useRouter();
  const [count, setCount] = useState(10);
  const [timerSeconds, setTimerSeconds] = useState(15);
  const [theme, setTheme] = useState<string | null>(null);
  const [bots, setBots] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const lancer = () => {
    setError(null);
    startTransition(async () => {
      try {
        const cree = await creerPartieAction({ count, timerSeconds, theme, bots });
        if ("refus" in cree) {
          // Le quota des comptes de démonstration (lib/securite/quota.ts) :
          // un refus qui se dit, pas une panne.
          setError(cree.refus);
          return;
        }
        const { id } = cree;
        router.push(`/multi/${id}`, { transitionTypes: [NAV_FORWARD] });
      } catch {
        setError("Aucune question disponible pour ce thème — essaie un autre réglage.");
      }
    });
  };

  const resume = `${count} questions · ${timerSeconds} s · ${bots > 0 ? `${bots} bot${bots > 1 ? "s" : ""}` : "sans bot"} · ${libelleDesMatieres(theme, (slug) => themes.find((t) => t.slug === slug)?.name)}`;
  // Ce que la porte promet, une fois les bots assis : encore de la place pour
  // du monde, ou déjà la table pleine — jamais « ça démarre », puisque ça
  // n'arrive qu'au salon, d'un geste qu'on choisit.
  const placesRestantes = MULTI_MAX_JOUEURS - 1 - bots;
  const note =
    bots === 0
      ? "Tu reçois un code à partager — jusqu'à huit personnes."
      : placesRestantes > 0
        ? `Tu reçois un code à partager — encore ${placesRestantes} place${placesRestantes > 1 ? "s" : ""}.`
        : "La table est pleine ; tu lances quand tu veux, depuis le salon.";

  return (
    <>
      <Affiche
        surtitre="Multijoueur"
        titre="Partie rapide"
        accroche="De deux à huit, les mêmes questions en même temps."
        teinte={COULEURS_DES_MODES.multi.teinte}
      >
        <PorteDeJeu titre="Lancer la partie" note={note} resume={resume} {...COULEURS_DES_MODES.multi} principal enCours={pending} onClick={lancer} />
        {error && <p className="text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
      </Affiche>

      <Ajustements titre="Ajuster la partie" action={jaiUnCode}>
        {tuileDuFormat}
        <Tuile nom="Questions" valeur={count} note="dans la partie">
          <Crans value={count} options={QUESTION_COUNTS} etiquette="Questions" onChange={setCount} />
        </Tuile>
        <Tuile nom="Temps" valeur={`${timerSeconds} s`} note="pour répondre">
          <Crans value={timerSeconds} options={TIMER_OPTIONS} label={(v) => `${v} s`} etiquette="Temps par question" onChange={setTimerSeconds} />
        </Tuile>
        <Tuile nom="Bots" valeur={bots} note="déjà à la table">
          <Crans value={bots} options={BOT_COUNTS} etiquette="Bots à la table" onChange={setBots} />
        </Tuile>
        <Tuile nom="Matières" large>
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette="Matières" />
        </Tuile>
      </Ajustements>
    </>
  );
}

function MultiJoinPanel() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const rejoindre = () => {
    setError(null);
    startTransition(async () => {
      const result = await rejoindrePartieAction(code);
      if ("error" in result) {
        setError(
          result.error === "full"
            ? code.trim()
              ? "Cette table est complète."
              : "Toutes les parties en attente sont complètes — crées-en une."
            : code.trim()
              ? "Code introuvable, ou la partie a déjà commencé."
              : "Aucune partie en attente — crées-en une.",
        );
        return;
      }
      // Le code mène où il mène : des Playoffs ou une royale aussi.
      router.push(result.ou, { transitionTypes: [NAV_FORWARD] });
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
          aria-label="Code de la partie"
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
