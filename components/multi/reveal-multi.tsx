"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { FigureDuJoueur } from "@/components/figure/figure";
import { playerName } from "@/lib/duel/display";
import type { EtatDePartie, LigneDeRecap } from "@/lib/multi/etat";
import { REPLI_DU_REVEAL_MS } from "@/lib/multi/regles";
import {
  type Autocollant as DonneesDAutocollant,
  CHUTE_PAR_FIGURE_MS,
  friseDe,
  histoireDe,
  mouvementsDe,
  PAUSE_APRES_LA_QUESTION_MS,
} from "@/lib/multi/reveal";
import { CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { REGLAGE_ACTIF } from "@/lib/reveal/reglage";
import { readRevealMultiAuto, writeRevealMultiAuto } from "@/lib/settings";
import { Pelable } from "@/components/stickers/pelable";
import { useConnu } from "@/components/stickers/planche";

/**
 * Le projecteur à plusieurs : la foule, les vedettes, le classement.
 *
 * Tout ce qui paraît se déduit du temps écoulé depuis le départ de la
 * question, servi par le serveur et ancré ici (useHorlogePartagee) : les huit
 * écrans sont donc au même temps au même instant, et un joueur qui recharge
 * la page retombe au bon endroit au lieu de tout revoir depuis le début.
 *
 * Ce que chaque question raconte vient de lib/multi/reveal.ts, où c'est testé.
 */
export function RevealMulti({
  etat,
  recap,
  username,
  playFx,
  onAvancer,
  onVoirClassement,
}: {
  etat: EtatDePartie;
  recap: LigneDeRecap[];
  username: string;
  playFx: (sound: DuelSound, volume?: number) => void;
  /** Passe tout le monde à la question suivante — ou au classement après la dernière. */
  onAvancer: (depuis: number) => void;
  /** Quitte le projecteur pour soi seul. */
  onVoirClassement: () => void;
}) {
  const index = etat.revealIndex;
  const ligne = recap[index];
  const elapsed = useHorlogePartagee(etat.revealElapsedMs, index);
  const joueurs = useMemo(() => etat.joueurs.map((j) => j.username), [etat.joueurs]);
  const partis = useMemo(() => etat.joueurs.filter((j) => j.abandonne).map((j) => j.username), [etat.joueurs]);
  const avatarDe = (u: string) => etat.joueurs.find((j) => j.username === u)?.avatar ?? null;

  const histoire = useMemo(() => (ligne ? histoireDe(ligne, joueurs, partis) : null), [ligne, joueurs, partis]);
  const frise = useMemo(() => (histoire ? friseDe(histoire, joueurs.length) : null), [histoire, joueurs.length]);
  const mouvements = useMemo(
    () => (ligne ? mouvementsDe(index > 0 ? recap[index - 1].cumul : null, ligne.cumul, joueurs, ligne.questionId, partis) : null),
    [ligne, recap, index, joueurs, partis],
  );

  // Les sons, une fois par temps et par question — et pas pour un temps déjà
  // passé depuis longtemps quand on arrive : recharger la page en pleine
  // question ne doit pas faire claquer six sons d'un coup.
  const joues = useRef(new Set<string>());
  const top = (cle: string, t: number | null, son: DuelSound, volume?: number) => {
    if (t === null || elapsed < t || elapsed > t + 1_200) return;
    const k = `${index}:${cle}`;
    if (joues.current.has(k)) return;
    joues.current.add(k);
    playFx(son, volume);
  };
  const moi = ligne?.reponses[username];
  useEffect(() => {
    if (!frise || !histoire || !mouvements) return;
    top("tuiles", frise.tuiles, "boing", 0.6);
    top("verdict", frise.verdict, moi ? (moi.correct ? "right" : "wrong") : "next");
    if (frise.vedettes !== null) {
      histoire.vedettes.forEach((v, k) => {
        const t = frise.vedettes! + k * 900 + 600;
        top(`vedette-${k}`, t, "stinger");
        if (v.sticker.rarete === "legendaire") top(`vedette-or-${k}`, t, "sparkle");
      });
    }
    top("reclassement", frise.reclassement, "rollup");
    if (mouvements.sticker) {
      top("rang", frise.stickerDuTableau, mouvements.sticker.titre === "Dégringolade" ? "fail" : "cheer");
    }
  });

  // Le meneur enchaîne tout seul après une pause — sauf s'il a coupé « Auto »,
  // et c'est alors son clic qui avance ; les autres ne prennent la main que si
  // le meneur ne le fait plus (voir peutMenerLeReveal).
  const jeMene = etat.meneur === username;
  const [auto, setAuto] = useState(readRevealMultiAuto);
  const demande = useRef(-1);
  useEffect(() => {
    // Une question absente du récapitulatif — retirée du contenu depuis —
    // n'a rien à montrer : on passe, plutôt que de laisser un écran vide que
    // personne ne ferait avancer.
    if (frise && jeMene && !auto) return;
    const seuil = !frise ? 0 : jeMene ? frise.fin + PAUSE_APRES_LA_QUESTION_MS : REPLI_DU_REVEAL_MS + 1_000;
    if (!frise && !jeMene) return;
    if (elapsed < seuil || demande.current === index) return;
    demande.current = index;
    onAvancer(index);
  }, [elapsed, frise, jeMene, auto, index, onAvancer]);

  if (!ligne || !histoire || !frise || !mouvements) return null;

  const derniere = index >= etat.totalQuestions - 1;
  const avantLeDepart = elapsed < 0;
  const scene =
    avantLeDepart
      ? "prelude"
      : elapsed >= frise.tableau
        ? "tableau"
        : frise.course !== null && elapsed >= frise.course
          ? "course"
          : frise.vedettes !== null && elapsed >= frise.vedettes
            ? "vedettes"
            : "tuiles";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-10 pb-10 pt-[max(5vh,4.5rem)]" data-reveal-multi={scene}>
      <div className="mb-3 flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <span className="font-black">
          Question {index + 1}/{etat.totalQuestions}
        </span>
        <button type="button" onClick={onVoirClassement} className="text-xs underline">
          Passer au classement
        </button>
      </div>

      <div className="candy-card relative mb-6 flex items-center gap-4 px-8 py-6">
        <p className="min-w-0 flex-1 break-words text-xl font-extrabold leading-snug sm:text-2xl">{ligne.question.question}</p>
        {histoire.surEnonce && (
          <Creneau largeur="9.5rem">
            {elapsed >= frise.verdict + 500 && (
              <Autocollant id={`${ligne.question.id}:enonce:${histoire.surEnonce.titre}`} a={histoire.surEnonce} penche="5deg" echelle={0.8} />
            )}
          </Creneau>
        )}
      </div>

      <div className="flex-1">
        {scene === "prelude" && (
          <p className="duel-pulse py-16 text-center text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">
            Le projecteur s&apos;allume…
          </p>
        )}
        {scene === "tuiles" && (
          <SceneTuiles
            ligne={ligne}
            elapsed={elapsed}
            debut={frise.tuiles}
            verdict={frise.verdict}
            troupeau={histoire.troupeau}
            avatarDe={avatarDe}
            joueurs={joueurs}
            partis={partis}
          />
        )}
        {scene === "vedettes" && (
          <SceneVedettes
            ligne={ligne}
            histoire={histoire}
            elapsed={elapsed}
            debut={frise.vedettes!}
            avatarDe={avatarDe}
            joueurs={joueurs}
            partis={partis}
          />
        )}
        {scene === "course" && <SceneCourse ligne={ligne} elapsed={elapsed} debut={frise.course!} avatarDe={avatarDe} />}
        {scene === "tableau" && (
          <SceneTableau
            questionId={ligne.question.id}
            mouvements={mouvements}
            elapsed={elapsed}
            gains={frise.gains}
            reclassement={frise.reclassement}
            stickerDuTableau={frise.stickerDuTableau}
            avatarDe={avatarDe}
            username={username}
            partis={partis}
          />
        )}
      </div>

      <div className="mt-8 flex flex-col items-center gap-2 text-center">
        {jeMene ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-gamepad-default=""
              onClick={() => onAvancer(index)}
              className="candy-btn px-8 py-3 text-lg text-white"
              style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
            >
              {derniere ? "Voir le classement" : "Question suivante"}
            </button>
            {/* La bascule contre le bouton qu'elle remplace, comme au projecteur
                du duel : c'est là qu'on se dit « encore un clic ». */}
            <button
              type="button"
              aria-pressed={auto}
              data-reveal-auto=""
              onClick={() => {
                const suite = !auto;
                setAuto(suite);
                writeRevealMultiAuto(suite);
              }}
              title={auto ? "Le projecteur enchaîne tout seul" : "Enchaîner les questions sans cliquer"}
              className="candy-btn flex items-center gap-1.5 px-3 py-3 text-xs"
              style={
                auto
                  ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
                  : { background: "var(--card)" }
              }
            >
              <span
                aria-hidden="true"
                className={`inline-block size-2 rounded-full ${auto ? "duel-pulse" : ""}`}
                style={{ background: auto ? "var(--candy-ink)" : "var(--muted-foreground)" }}
              />
              Auto
            </button>
          </div>
        ) : (
          <p className="text-xs font-bold text-muted-foreground">
            {etat.meneur ? `${playerName(etat.meneur)} mène le projecteur.` : "Le projecteur avance tout seul."}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Un autocollant, collé sur quelque chose — sa rareté et son vinyle compris.
 *
 * Il se décolle à la souris, et ne s'en va que comme ça : quand ce sur quoi
 * il est collé quitte l'écran (la scène change, la question passe), il s'en
 * détache et va se ranger dans la pile, en haut de l'écran
 * (lib/stickers/planche.ts).
 *
 * Il se pose au centre du créneau que sa carte lui réserve (voir Creneau),
 * à la taille `echelle` : il ne recouvre plus rien d'autre.
 *
 * `id` le suit de scène en scène : décollé ou détaché, il n'est plus repeint
 * ici — sans quoi un écran qui redessine la scène le ressusciterait, ou le
 * doublerait.
 */
function Autocollant({ id, a, penche, echelle }: { id: string; a: DonneesDAutocollant; penche: string; echelle: number }) {
  const parti = useConnu(id);
  if (parti) return null;
  const vinyle = REGLAGE_ACTIF.stickers.vinyle;
  const peau = (
    <span
      className={`multi-autocollant candy-sticker-peau sticker--${a.rarete} sticker--vinyle-${vinyle}`}
      data-sticker={a.titre}
    >
      {vinyle === "transparent" && <span className="sticker-brillance" aria-hidden="true" />}
      {a.rarete !== "commune" && (
        <span className="sticker-reflet" aria-hidden="true">
          <span className="sticker-reflet__fx" />
          <span className="sticker-reflet__lueur" />
        </span>
      )}
      <span className="multi-autocollant__titre">{a.titre}</span>
      <span className="multi-autocollant__sous">{a.sous}</span>
    </span>
  );
  // Détaché, il garde son inclinaison : c'est la place, et non la peau, qui la portait.
  return (
    <span className="multi-autocollant__place" style={{ ["--penche" as string]: penche, ["--echelle" as string]: echelle }}>
      <Pelable
        libelle={a.titre}
        dos={vinyle === "transparent" ? "envers" : "papier"}
        marge={4.8}
        persistant={{ id, rendu: <span className="block" style={{ transform: `rotate(${penche})` }}>{peau}</span> }}
      >
        {peau}
      </Pelable>
    </span>
  );
}

/**
 * La place qu'une carte réserve à son autocollant, à côté de ce qu'elle dit
 * et non par-dessus. Posée dès que la carte sait qu'elle en aura un : il y
 * arrive plus tard, et rien ne bouge quand il arrive.
 */
function Creneau({ largeur, children }: { largeur: string; children: ReactNode }) {
  return (
    <span className="multi-autocollant__creneau" style={{ width: largeur }} data-creneau="">
      {children}
    </span>
  );
}

function Figure({ avatar, joueur, taille = "size-10 text-xl" }: { avatar: string | null; joueur: string; taille?: string }) {
  return (
    <span className={`multi-jeton__fig inline-grid shrink-0 place-items-center rounded-full border-[3px] border-foreground/15 bg-card ${taille}`}>
      <FigureDuJoueur avatar={avatar} joueur={joueur} className="size-[1.3em]" />
    </span>
  );
}

const emojiDe = (c: string | null | undefined) => CONFIDENCE_OPTIONS.find((o) => o.value === c)?.emoji ?? "";
const libelleDe = (c: string | null | undefined) => CONFIDENCE_OPTIONS.find((o) => o.value === c)?.label ?? "Sans certitude";
const secondes = (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
const signe = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "±0");

/**
 * Les propositions de la question, dans leur ordre, plus ce qu'on a tapé
 * ailleurs en texte libre — chaque réponse donnée doit avoir sa tuile.
 */
function tuilesDe(ligne: LigneDeRecap): string[] {
  const tuiles = [...(ligne.choices ?? [])];
  for (const r of Object.values(ligne.reponses)) {
    if (r?.choice && !tuiles.includes(r.choice)) tuiles.push(r.choice);
  }
  if (!tuiles.includes(ligne.answer)) tuiles.push(ligne.answer);
  return tuiles;
}

function SceneTuiles({
  ligne,
  elapsed,
  debut,
  verdict,
  troupeau,
  avatarDe,
  joueurs,
  partis,
}: {
  ligne: LigneDeRecap;
  elapsed: number;
  debut: number;
  verdict: number;
  troupeau: { choice: string; sticker: DonneesDAutocollant } | null;
  avatarDe: (u: string) => string | null;
  joueurs: string[];
  partis: string[];
}) {
  // Les figures tombent dans l'ordre où les réponses ont été données.
  const ordre = joueurs.filter((u) => ligne.reponses[u]).sort((a, b) => ligne.reponses[a]!.ms - ligne.reponses[b]!.ms);
  const muets = joueurs.filter((u) => !ligne.reponses[u]);
  const verdictDonne = elapsed >= verdict;

  return (
    <div className="duel-rise">
      <div className="grid gap-3 sm:grid-cols-2">
        {tuilesDe(ligne).map((tuile) => {
          const ici = ordre.filter((u) => ligne.reponses[u]!.choice === tuile);
          const juste = tuile === ligne.answer || ici.some((u) => ligne.reponses[u]!.correct);
          return (
            <div
              key={tuile}
              data-tuile={tuile}
              data-verdict={verdictDonne ? (juste ? "juste" : "fausse") : undefined}
              className={`multi-tuile candy-card relative min-h-28 px-4 pb-4 pt-3 ${
                verdictDonne ? (juste ? "multi-tuile--juste" : "multi-tuile--fausse") : ""
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="break-words text-lg font-black">{tuile}</span>
                <span className="font-mono text-xs text-muted-foreground">{elapsed >= debut + ordre.length * CHUTE_PAR_FIGURE_MS ? ici.length : ""}</span>
              </div>
              <div className="mt-3 flex gap-3">
              <div className="flex min-h-12 min-w-0 flex-1 flex-wrap gap-3">
                {ici.map((u) =>
                  elapsed >= debut + ordre.indexOf(u) * CHUTE_PAR_FIGURE_MS ? (
                    <span key={u} className="multi-jeton flex flex-col items-center gap-1" data-joueur={u}>
                      <span className="relative">
                        <Figure avatar={avatarDe(u)} joueur={u} />
                        <span className="absolute -bottom-1.5 -right-2 text-sm" title={libelleDe(ligne.reponses[u]!.confidence)}>
                          {emojiDe(ligne.reponses[u]!.confidence)}
                        </span>
                      </span>
                      <span className="max-w-16 truncate text-[0.65rem] font-bold">{playerName(u)}</span>
                    </span>
                  ) : null,
                )}
              </div>
              {troupeau?.choice === tuile && (
                <Creneau largeur="9rem">
                  {elapsed >= verdict + 500 && (
                    <Autocollant id={`${ligne.question.id}:troupeau:${troupeau.sticker.titre}`} a={troupeau.sticker} penche="7deg" echelle={0.75} />
                  )}
                </Creneau>
              )}
              </div>
            </div>
          );
        })}
      </div>
      {muets.length > 0 && (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          Sans réponse&nbsp;:
          {muets.map((u) => (
            <span key={u} className="flex items-center gap-1 font-bold" style={{ opacity: partis.includes(u) ? 0.55 : 1 }}>
              <Figure avatar={avatarDe(u)} joueur={u} taille="size-7 text-sm" />
              {playerName(u)}
              {partis.includes(u) && <span className="font-normal">(a quitté)</span>}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

function SceneVedettes({
  ligne,
  histoire,
  elapsed,
  debut,
  avatarDe,
  joueurs,
  partis,
}: {
  ligne: LigneDeRecap;
  histoire: ReturnType<typeof histoireDe>;
  elapsed: number;
  debut: number;
  avatarDe: (u: string) => string | null;
  joueurs: string[];
  partis: string[];
}) {
  const vedettes = histoire.vedettes.map((v) => v.username);
  const autres = joueurs.filter((u) => !vedettes.includes(u));
  return (
    <div className="duel-rise flex flex-col gap-5">
      <div className={`grid gap-5 ${histoire.vedettes.length > 1 ? "sm:grid-cols-2" : "mx-auto w-full max-w-md"}`}>
        {histoire.vedettes.map((v, k) => {
          const t = debut + k * 900;
          if (elapsed < t) return <div key={v.username} />;
          const r = ligne.reponses[v.username];
          return (
            <div
              key={v.username}
              data-vedette={v.username}
              className="multi-vedette candy-card relative px-6 py-5"
              style={{ borderColor: r?.correct ? "var(--candy-win)" : "var(--candy-lose)" }}
            >
              <div className="flex items-center gap-3">
                <Figure avatar={avatarDe(v.username)} joueur={v.username} taille="size-14 text-3xl" />
                <span className="min-w-0 flex-1 truncate text-xl font-black">{playerName(v.username)}</span>
                <Creneau largeur="10.5rem">
                  {elapsed >= t + 600 && (
                    <Autocollant id={`${ligne.question.id}:vedette-${k}:${v.sticker.titre}`} a={v.sticker} penche={k % 2 ? "-6deg" : "7deg"} echelle={0.7} />
                  )}
                </Creneau>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-foreground/5 px-4 py-2.5 font-bold">
                <span className="break-words">
                  {r?.correct ? "✓" : "✗"} {r?.choice ?? "Sans réponse"}
                </span>
                <span className="shrink-0 font-mono text-sm text-muted-foreground">{r ? secondes(r.ms) : "—"}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {emojiDe(r?.confidence)} {libelleDe(r?.confidence)}
              </p>
              <p
                className="mt-2 font-mono text-2xl font-black"
                style={{ color: (ligne.points[v.username] ?? 0) > 0 ? "var(--candy-win)" : "var(--candy-lose)" }}
              >
                {signe(ligne.points[v.username] ?? 0)}
                {ligne.vitesse === v.username ? " ⚡" : ""}
              </p>
            </div>
          );
        })}
      </div>
      {autres.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-foreground/5 px-4 py-3 text-xs text-muted-foreground">
          <span className="font-black uppercase tracking-[0.14em]">Les autres</span>
          {autres.map((u) => {
            const r = ligne.reponses[u];
            return (
              <span key={u} className="flex items-center gap-1.5 font-bold" style={{ opacity: r && !partis.includes(u) ? 1 : 0.55 }}>
                <Figure avatar={avatarDe(u)} joueur={u} taille="size-7 text-sm" />
                {playerName(u)}
                {partis.includes(u) && <span className="font-normal">(a quitté)</span>}
                <span style={{ color: r?.correct ? "var(--candy-win)" : "var(--candy-lose)" }}>{r ? (r.correct ? "✓" : "✗") : "—"}</span>
                <span className="font-mono">{signe(ligne.points[u] ?? 0)}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** La course, pour un photo-finish : chacun court jusqu'à son engagement, contre le temps imparti. */
function SceneCourse({
  ligne,
  elapsed,
  debut,
  avatarDe,
}: {
  ligne: LigneDeRecap;
  elapsed: number;
  debut: number;
  avatarDe: (u: string) => string | null;
}) {
  const coureurs = Object.keys(ligne.reponses).sort((a, b) => ligne.reponses[a]!.ms - ligne.reponses[b]!.ms);
  const partis = elapsed >= debut + 300;
  const arrives = elapsed >= debut + 2_300;
  return (
    <div className="duel-rise">
      <p className="mb-4 text-center text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">Photo-finish</p>
      <div className="flex flex-col gap-2.5">
        {coureurs.map((u) => {
          const r = ligne.reponses[u]!;
          const part = Math.min(1, r.ms / ligne.limitMs);
          return (
            <div key={u} className="grid grid-cols-[8.5rem_1fr_4.5rem] items-center gap-3" data-couloir={u}>
              <span className="flex min-w-0 items-center gap-2 text-sm font-bold">
                <Figure avatar={avatarDe(u)} joueur={u} taille="size-8 text-base" />
                <span className="truncate">{playerName(u)}</span>
              </span>
              <span className="relative h-5 overflow-hidden rounded-full bg-foreground/10">
                <span
                  className="multi-couloir__barre absolute inset-y-0 left-0 rounded-full"
                  style={{
                    width: partis ? `${part * 100}%` : "0%",
                    transitionDuration: `${Math.round(2_000 * part)}ms`,
                    background: r.correct ? "var(--candy-win)" : "color-mix(in srgb, var(--candy-lose) 70%, var(--card))",
                  }}
                />
              </span>
              <span className="text-right font-mono text-xs text-muted-foreground">
                {secondes(r.ms)}
                {arrives && ligne.vitesse === u ? " ⚡" : ""}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** L'écart entre deux lignes du tableau : resserré au-delà de six, pour que huit tiennent avec le bouton sous elles. */
const pasDuTableau = (lignes: number) => (lignes > 6 ? 3.25 : 3.75);

function SceneTableau({
  questionId,
  mouvements,
  elapsed,
  gains,
  reclassement,
  stickerDuTableau,
  avatarDe,
  username,
  partis,
}: {
  /** Pour nommer l'autocollant du tableau — voir Autocollant. */
  questionId: string;
  mouvements: ReturnType<typeof mouvementsDe>;
  elapsed: number;
  gains: number;
  reclassement: number;
  stickerDuTableau: number;
  avatarDe: (u: string) => string | null;
  username: string;
  partis: string[];
}) {
  const apres = elapsed >= reclassement;
  // L'ordre d'affichage : par score, puis dans l'ordre d'arrivée pour les
  // ex æquo — le même sur tous les écrans.
  const ordre = (cle: "avant" | "apres") =>
    [...mouvements.lignes].sort((a, b) => b[cle] - a[cle]).map((l) => l.username);
  const places = ordre(apres ? "apres" : "avant");
  const pas = pasDuTableau(mouvements.lignes.length);
  return (
    <div className="duel-rise">
      <ol
        className="relative"
        aria-label="Classement provisoire"
        style={{ height: `${mouvements.lignes.length * pas}rem` }}
      >
        {mouvements.lignes.map((l) => {
          const gain = l.apres - l.avant;
          const bouge = l.rangAvant - l.rangApres;
          // Avant la première question, il n'y a pas encore de rang à montrer.
          const rang = apres ? l.rangApres : mouvements.premiere ? "–" : l.rangAvant;
          return (
            <li
              key={l.username}
              data-ligne={l.username}
              className="multi-ligne candy-card absolute inset-x-0 grid grid-cols-[2rem_2.5rem_1fr_auto_4rem] items-center gap-3 px-4"
              style={{
                top: `${places.indexOf(l.username) * pas}rem`,
                height: `${pas - 0.5}rem`,
                borderColor: l.username === username ? "var(--candy-gold)" : undefined,
                opacity: partis.includes(l.username) ? 0.55 : undefined,
                background:
                  apres && bouge > 0
                    ? "color-mix(in srgb, var(--candy-win) 14%, var(--card))"
                    : apres && bouge < 0
                      ? "color-mix(in srgb, var(--candy-lose) 12%, var(--card))"
                      : undefined,
              }}
            >
              <span className="font-mono font-black text-muted-foreground">{rang}</span>
              <Figure avatar={avatarDe(l.username)} joueur={l.username} taille="size-9 text-lg" />
              <span className="flex min-w-0 items-center gap-2 self-stretch">
                <span className="min-w-0 truncate font-black">
                  {playerName(l.username)}
                  {partis.includes(l.username) && <span className="ml-2 text-xs font-normal text-muted-foreground">(a quitté)</span>}
                  {apres && bouge !== 0 && (
                    <span className="ml-2 text-xs" style={{ color: bouge > 0 ? "var(--candy-win)" : "var(--candy-lose)" }}>
                      {bouge > 0 ? `▲${bouge}` : `▼${-bouge}`}
                    </span>
                  )}
                </span>
                {mouvements.sticker?.username === l.username && (
                  <span className="ml-auto flex self-stretch">
                    <Creneau largeur="8rem">
                      {elapsed >= stickerDuTableau && (
                        <Autocollant id={`${questionId}:tableau:${mouvements.sticker.titre}`} a={mouvements.sticker} penche="-5deg" echelle={0.55} />
                      )}
                    </Creneau>
                  </span>
                )}
              </span>
              <span
                className="font-mono text-sm font-black transition-opacity"
                style={{
                  opacity: elapsed >= gains ? 1 : 0,
                  color: gain > 0 ? "var(--candy-win)" : gain < 0 ? "var(--candy-lose)" : "var(--muted-foreground)",
                }}
              >
                {signe(gain)}
              </span>
              <span className="text-right font-mono text-lg font-black">{apres ? l.apres : l.avant}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
