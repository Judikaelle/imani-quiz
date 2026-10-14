"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { creerPartieAction, rejoindrePartieAction } from "@/app/multi/actions";
import { MultiMatchCreatePanel, MultiMatchJoinPanel } from "@/components/multi/multi-match-create-join";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { IconeMulti, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
import { RangeeDeReglages, Reglage } from "@/components/quiz/reglages-en-rangee";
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
 * Le format d'une partie, en tête de sa configuration.
 *
 * Les Playoffs à plusieurs avaient leur écran, atteint par un lien en bas de
 * celui-ci — et le commentaire qui les y justifiait disait déjà l'essentiel :
 * « une variante de ce mode-ci, pas un mode à part ». Ils sont donc remontés
 * là où l'on choisit comment on joue, à côté de la partie d'une manche.
 *
 * Le choix commande tout l'écran, y compris le code qu'on tape pour rejoindre :
 * les deux salons restent distincts en base (`partie` d'un côté,
 * `partie_match` de l'autre), et leurs codes peuvent se télescoper. Un champ
 * unique qui devine aurait eu à trancher ; l'axe tranche à sa place.
 */
export type FormatDePartie = "rapide" | (typeof MATCH_ROUND_COUNTS)[number];

const FORMATS: { value: FormatDePartie; titre: string; note: string; manches: number }[] = [
  { value: "rapide", titre: "Rapide", note: "Une manche, un classement.", manches: 1 },
  ...MATCH_ROUND_COUNTS.map((n) => ({
    value: n as FormatDePartie,
    titre: `BO${n}`,
    note: `Le premier à ${roundsToWin(n)} manches.`,
    manches: n,
  })),
];

function ChoixDuFormat({ value, onChange }: { value: FormatDePartie; onChange: (v: FormatDePartie) => void }) {
  return (
    <fieldset className="border-0 p-0">
      <legend className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">
        Le format
      </legend>
      <div className="grid gap-3 sm:grid-cols-4">
        {FORMATS.map((f) => {
          const choisi = f.value === value;
          // L'or pour la manche unique, le magenta pour les matchs : les deux
          // couleurs que les portes de ces deux modes portaient déjà.
          const teinte = f.value === "rapide" ? "var(--candy-gold)" : "var(--candy-magic)";
          return (
            <button
              key={String(f.value)}
              type="button"
              aria-pressed={choisi}
              onClick={() => onChange(f.value)}
              className="candy-card flex flex-col gap-1 p-4 text-left transition"
              style={
                choisi
                  ? { background: `color-mix(in srgb, ${teinte} 22%, var(--card))`, borderColor: teinte }
                  : undefined
              }
            >
              <span
                className="candy-title text-3xl leading-none"
                style={{ color: choisi ? "var(--foreground)" : "var(--muted-foreground)" }}
              >
                {f.titre}
              </span>
              <span className="text-xs font-bold text-muted-foreground">{f.note}</span>
              <span aria-hidden="true" className="mt-1 flex gap-1">
                {Array.from({ length: f.manches }, (_, i) => (
                  <span key={i} className="h-2 w-5 rounded" style={{ background: choisi ? teinte : "var(--border)" }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * L'écran Multijoueur en entier : le format, puis ce qu'il commande.
 *
 * Un seul composant plutôt que deux posés côte à côte par la page, parce que
 * le format est un état partagé entre la création et le fait de rejoindre.
 */
export function MultiConfig({ themes }: { themes: ThemeWithCount[] }) {
  const [format, setFormat] = useState<FormatDePartie>("rapide");
  return (
    <div className="flex flex-col gap-4">
      <ChoixDuFormat value={format} onChange={setFormat} />
      {format === "rapide" ? (
        <>
          <MultiCreatePanel themes={themes} />
          <MultiJoinPanel />
        </>
      ) : (
        <>
          <MultiMatchCreatePanel themes={themes} format={format} />
          <MultiMatchJoinPanel />
        </>
      )}
    </div>
  );
}

/**
 * Créer une partie à plusieurs, ou en rejoindre une.
 *
 * Un seul geste : on choisit ses réglages — questions, temps, matière, et le
 * nombre de bots à la table — puis on lance. « Lancer la partie » crée
 * toujours la salle et s'arrête là, quel que soit le nombre de bots : elle
 * s'ouvre en salon, le temps qu'un code circule. Démarrer aussitôt aurait
 * fermé la porte à qui rejoint après coup — un salon à trois bots n'aurait
 * plus jamais accueilli personne d'autre, alors qu'il reste cinq places.
 */
export function MultiCreatePanel({ themes }: { themes: ThemeWithCount[] }) {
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
    <div className="flex flex-col gap-4">
      <RangeeDeReglages titre="Réglages de la partie">
        <Reglage nom="Questions" enveloppe="div">
          <Crans value={count} options={QUESTION_COUNTS} etiquette="Questions" onChange={setCount} />
        </Reglage>
        <Reglage nom="Temps" enveloppe="div">
          <Crans value={timerSeconds} options={TIMER_OPTIONS} label={(v) => `${v} s`} etiquette="Temps par question" onChange={setTimerSeconds} />
        </Reglage>
        <Reglage nom="Bots" enveloppe="div">
          <Crans value={bots} options={BOT_COUNTS} etiquette="Bots à la table" onChange={setBots} />
        </Reglage>
        <Reglage nom="Matières" enveloppe="div" seul>
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette="Matières" />
        </Reglage>
      </RangeeDeReglages>

      <PorteDeJeu
        titre="Lancer la partie"
        note={note}
        resume={resume}
        teinte="var(--candy-gold)"
        bordure="#b8860b"
        encre="#2a1c00"
        principal
        enCours={pending}
        onClick={lancer}
      >
        <IconeMulti />
      </PorteDeJeu>

      {error && <p className="text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
    </div>
  );
}

export function MultiJoinPanel() {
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
              ? "Cette partie est complète — huit personnes, c'est le maximum."
              : "Toutes les parties en attente sont complètes — crées-en une."
            : code.trim()
              ? "Code introuvable, ou la partie a déjà commencé."
              : "Aucune partie en attente — crées-en une.",
        );
        return;
      }
      router.push(`/multi/${result.id}`, { transitionTypes: [NAV_FORWARD] });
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
