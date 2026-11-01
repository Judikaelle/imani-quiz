"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { Autocollant, Creneau, emojiDe, Figure, libelleDe, secondes, signe, tuilesDe } from "@/components/multi/reveal-pieces";
import { EnTeteDeLaCourse, etatDeLaCourse, fondDuTotal, MonAddition, Piece, pieceDe } from "@/components/multi/course-au-classement";
import { playerName } from "@/lib/duel/display";
import type { EtatDePartie, LigneDeRecap } from "@/lib/multi/etat";
import { type Course, courseDe } from "@/lib/multi/course-au-classement";
import { lireOrdresVus, ordreDesTuiles } from "@/lib/multi/ordre-des-tuiles";
import { seriesAvant, type Trappes, trappesDe } from "@/lib/multi/trappes";
import { BulleSi, classesDeLaTuile, etatDeLaTuile, mouvementDuJeton } from "@/components/multi/trappes";
import { REPLI_DU_REVEAL_MS } from "@/lib/multi/regles";
import { SceneColonnes, SceneFace, ScenePodium, SceneScoreFace, SceneUrnes } from "@/components/multi/reveal-petites-tables";
import {
  type Autocollant as DonneesDAutocollant,
  CHUTE_PAR_FIGURE_MS,
  DEBUT_DES_TUILES_MS,
  formatDuProjecteur,
  friseDe,
  histoireDe,
  mouvementsDe,
  PAUSE_APRES_LA_QUESTION_MS,
  type Vedette,
  VEDETTE_EN_PLACE_MS,
} from "@/lib/multi/reveal";
import { readRevealMultiAuto, writeRevealMultiAuto } from "@/lib/settings";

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
  partieId,
  etat,
  recap,
  username,
  playFx,
  onAvancer,
  onVoirClassement,
}: {
  /** Pour retrouver l'ordre où ce joueur a vu les propositions. */
  partieId: string;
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
  // Les tuiles dans l'ordre où je les ai vues en jouant — sinon la bonne
  // réponse, rangée la première au contenu, s'affichait toujours en haut à
  // gauche (lib/multi/ordre-des-tuiles.ts).
  const ordresVus = useMemo(() => lireOrdresVus(partieId), [partieId]);
  const brute = recap[index];
  const ligne = useMemo(
    () => (brute?.choices ? { ...brute, choices: ordreDesTuiles(brute.choices, brute.questionId, ordresVus[brute.questionId]) } : brute),
    [brute, ordresVus],
  );
  const elapsed = useHorlogePartagee(etat.revealElapsedMs, index);
  // Tenus par leur contenu, pas par l'état que le sondage renouvelle chaque
  // seconde : la course au classement ne se recalcule qu'à chaque question.
  const cleJoueurs = etat.joueurs.map((j) => j.username).join("\n");
  const clePartis = etat.joueurs.filter((j) => j.abandonne).map((j) => j.username).join("\n");
  const joueurs = useMemo(() => (cleJoueurs ? cleJoueurs.split("\n") : []), [cleJoueurs]);
  const partis = useMemo(() => (clePartis ? clePartis.split("\n") : []), [clePartis]);
  const avatarDe = (u: string) => etat.joueurs.find((j) => j.username === u)?.avatar ?? null;

  const histoire = useMemo(() => (ligne ? histoireDe(ligne, joueurs, partis) : null), [ligne, joueurs, partis]);
  // La forme suit la table : le face-à-face, les colonnes, les urnes ou la foule.
  const format = formatDuProjecteur(joueurs.length);
  const mouvements = useMemo(
    () => (ligne ? mouvementsDe(index > 0 ? recap[index - 1].cumul : null, ligne.cumul, joueurs, ligne.questionId, partis) : null),
    [ligne, recap, index, joueurs, partis],
  );
  // La course au classement : les points de la question, vague par vague.
  const avant = useMemo(() => (mouvements ? Object.fromEntries(mouvements.lignes.map((l) => [l.username, l.avant])) : null), [mouvements]);
  const course = useMemo(() => {
    if (!ligne || !mouvements || !avant) return null;
    // Sans détail — un récapitulatif d'avant la course —, tout arrive avec la réponse.
    const detail =
      ligne.detail ?? Object.fromEntries(mouvements.lignes.map((l) => [l.username, { retard: 0, reponse: l.apres - l.avant, mise: 0, chrono: 0, serie: 0 }]));
    return courseDe({ avant, detail, reponses: ligne.reponses, joueurs, partis, premiere: mouvements.premiere });
  }, [ligne, mouvements, avant, joueurs, partis]);
  // Les trappes et le face-à-face : quand chaque tuile tombe, puis la bonne
  // (lib/multi/trappes.ts). Le verdict de la frise vient d'elles.
  const trappes = useMemo(() => {
    if (!ligne || !avant) return null;
    return trappesDe({
      ligne,
      tuiles: tuilesDe(ligne),
      joueurs,
      avant,
      series: seriesAvant(recap, index, joueurs),
      finChute: DEBUT_DES_TUILES_MS + joueurs.length * CHUTE_PAR_FIGURE_MS,
      finale: index >= etat.totalQuestions - 1,
      moi: username,
    });
  }, [ligne, avant, joueurs, recap, index, etat.totalQuestions, username]);
  const frise = useMemo(
    () => (histoire ? friseDe(histoire, joueurs.length, format, course?.duree, trappes?.verdict) : null),
    [histoire, joueurs.length, format, course, trappes],
  );
  // Les sons de la course : un dépassement sur plusieurs à la fois suffit.
  const sonsDeLaCourse = useMemo(() => {
    const sons: { cle: string; t: number; son: DuelSound }[] = [];
    let dernier = -Infinity;
    course?.evenements.forEach((e, k) => {
      if (e.type === "tete") sons.push({ cle: `tete-${k}`, t: e.t, son: "cheer" });
      else if (e.type === "egaliteTete" || e.type === "egalite") sons.push({ cle: `egal-${k}`, t: e.t, son: "tick" });
      else if (e.t - dernier > 150) {
        sons.push({ cle: `dep-${k}`, t: e.t, son: "pick3" });
        dernier = e.t;
      }
    });
    return sons;
  }, [course]);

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
    // Chaque trappe, et le choc d'un 🎯 qui y tombe ; le face-à-face.
    trappes?.chutes.forEach((c, k) => {
      top(`trappe-${k}`, c.t, "next", 0.7);
      if (c.choc) top(`choc-${k}`, c.t + 250, "fail");
    });
    if (trappes?.face) top("face", trappes.face.debut, "waiting", 0.6);
    // Mon verdict tombe avec ma tuile : plus tôt quand elle est d'une trappe.
    const maTuile = moi?.choice ? trappes?.quand[moi.choice] : undefined;
    top("verdict", maTuile ?? frise.verdict, moi ? (moi.correct ? "right" : "wrong") : "next");
    // Le claquement de chaque vedette : dans sa scène, ou là où son
    // autocollant se colle sur place, aux petites tables.
    const vedettesA = frise.vedettes !== null ? frise.vedettes + 600 : frise.enPlace;
    if (vedettesA !== null) {
      histoire.vedettes.forEach((v, k) => {
        const t = vedettesA + k * VEDETTE_EN_PLACE_MS;
        top(`vedette-${k}`, t, "stinger");
        if (v.sticker.rarete === "legendaire") top(`vedette-or-${k}`, t, "sparkle");
      });
    }
    if (course) {
      course.vagues.forEach((v) => top(`vague-${v.cle}`, frise.vagues + v.debut, "coin", 0.45));
      sonsDeLaCourse.forEach((x) => top(x.cle, frise.vagues + x.t, x.son));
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

  if (!ligne || !histoire || !frise || !mouvements || !course || !avant || !trappes) return null;

  const derniere = index >= etat.totalQuestions - 1;
  const avantLeDepart = elapsed < 0;
  // Le premier temps porte le nom de sa forme. Au face-à-face, le
  // photo-finish court sous les panneaux : il n'a pas de scène à lui.
  const premierTemps = format === "foule" ? "tuiles" : format;
  const scene =
    avantLeDepart
      ? "prelude"
      : elapsed >= frise.tableau
        ? "tableau"
        : format !== "face" && frise.course !== null && elapsed >= frise.course
          ? "course"
          : frise.vedettes !== null && elapsed >= frise.vedettes
            ? "vedettes"
            : premierTemps;
  const petiteTable = { ligne, histoire, frise, trappes, elapsed, joueurs, partis, username, avatarDe };
  const laCourse = { ligne, course, avant };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-10 pb-10 pt-[max(5vh,4.5rem)]" data-reveal-multi={scene} data-format={format}>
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
            trappes={trappes}
            troupeau={histoire.troupeau}
            avatarDe={avatarDe}
            joueurs={joueurs}
            partis={partis}
          />
        )}
        {scene === "face" && <SceneFace {...petiteTable} />}
        {scene === "colonnes" && <SceneColonnes {...petiteTable} />}
        {scene === "urnes" && <SceneUrnes {...petiteTable} />}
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
        {scene === "tableau" && format === "face" && (
          <SceneScoreFace
            {...laCourse}
            questionId={ligne.question.id}
            mouvements={mouvements}
            frise={frise}
            elapsed={elapsed}
            joueurs={joueurs}
            partis={partis}
            username={username}
            avatarDe={avatarDe}
            index={index}
            total={etat.totalQuestions}
          />
        )}
        {scene === "tableau" && format === "colonnes" && (
          <ScenePodium
            {...laCourse}
            questionId={ligne.question.id}
            mouvements={mouvements}
            frise={frise}
            elapsed={elapsed}
            partis={partis}
            username={username}
            avatarDe={avatarDe}
          />
        )}
        {scene === "tableau" && (format === "urnes" || format === "foule") && (
          <SceneTableau
            {...laCourse}
            questionId={ligne.question.id}
            mouvements={mouvements}
            elapsed={elapsed}
            vagues={frise.vagues}
            reclassement={frise.reclassement}
            stickerDuTableau={frise.stickerDuTableau}
            avatarDe={avatarDe}
            username={username}
            partis={partis}
            question={format === "urnes" ? { ligne, vedettes: histoire.vedettes, enPlace: frise.enPlace } : undefined}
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

function SceneTuiles({
  ligne,
  elapsed,
  debut,
  trappes,
  troupeau,
  avatarDe,
  joueurs,
  partis,
}: {
  ligne: LigneDeRecap;
  elapsed: number;
  debut: number;
  /** Quand chaque tuile tombe, et le face-à-face (lib/multi/trappes.ts). */
  trappes: Trappes;
  troupeau: { choice: string; sticker: DonneesDAutocollant } | null;
  avatarDe: (u: string) => string | null;
  joueurs: string[];
  partis: string[];
}) {
  // Les figures tombent dans l'ordre où les réponses ont été données.
  const ordre = joueurs.filter((u) => ligne.reponses[u]).sort((a, b) => ligne.reponses[a]!.ms - ligne.reponses[b]!.ms);
  const muets = joueurs.filter((u) => !ligne.reponses[u]);

  return (
    <div className="duel-rise">
      <div className="grid gap-3 sm:grid-cols-2">
        {tuilesDe(ligne).map((tuile) => {
          const ici = ordre.filter((u) => ligne.reponses[u]!.choice === tuile);
          const juste = tuile === ligne.answer || ici.some((u) => ligne.reponses[u]!.correct);
          const etat = etatDeLaTuile(trappes, tuile, juste, elapsed);
          return (
            <div
              key={tuile}
              data-tuile={tuile}
              data-verdict={etat}
              className={`multi-tuile candy-card relative min-h-28 px-4 pb-4 pt-3 ${classesDeLaTuile(trappes, tuile, juste, elapsed)}`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="break-words text-lg font-black">{tuile}</span>
                <span className="font-mono text-xs text-muted-foreground">{elapsed >= debut + ordre.length * CHUTE_PAR_FIGURE_MS ? ici.length : ""}</span>
              </div>
              <div className="mt-3 flex gap-3">
              <div className="flex min-h-12 min-w-0 flex-1 flex-wrap gap-3">
                {ici.map((u) => {
                  if (elapsed < debut + ordre.indexOf(u) * CHUTE_PAR_FIGURE_MS) return null;
                  const m = mouvementDuJeton(ligne, u, etat);
                  return (
                    <span key={u} className={`multi-jeton flex flex-col items-center gap-1 ${m.className}`} style={m.style} data-joueur={u}>
                      <span className="relative">
                        <Figure avatar={avatarDe(u)} joueur={u} />
                        <span className="absolute -bottom-1.5 -right-2 text-sm" title={libelleDe(ligne.reponses[u]!.confidence)}>
                          {emojiDe(ligne.reponses[u]!.confidence)}
                        </span>
                      </span>
                      <span className="max-w-16 truncate text-[0.65rem] font-bold">{playerName(u)}</span>
                    </span>
                  );
                })}
              </div>
              {troupeau?.choice === tuile && (
                <Creneau largeur="9rem">
                  {/* Collé quand la tuile tombe — à sa trappe, et non au verdict. */}
                  {elapsed >= (trappes.quand[tuile] ?? trappes.verdict) + 500 && (
                    <Autocollant id={`${ligne.question.id}:troupeau:${troupeau.sticker.titre}`} a={troupeau.sticker} penche="7deg" echelle={0.75} />
                  )}
                </Creneau>
              )}
              </div>
              <BulleSi trappes={trappes} tuile={tuile} elapsed={elapsed} />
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
  ligne,
  course,
  avant,
  mouvements,
  elapsed,
  vagues,
  reclassement,
  stickerDuTableau,
  avatarDe,
  username,
  partis,
  question,
}: {
  /** Pour nommer l'autocollant du tableau — voir Autocollant. */
  questionId: string;
  ligne: LigneDeRecap;
  /** La course au classement : les points arrivent en vagues (lib/multi/course-au-classement.ts). */
  course: Course;
  avant: Record<string, number>;
  mouvements: ReturnType<typeof mouvementsDe>;
  elapsed: number;
  vagues: number;
  reclassement: number;
  stickerDuTableau: number;
  avatarDe: (u: string) => string | null;
  username: string;
  partis: string[];
  /**
   * Les urnes, à cinq ou six : des lignes plus hautes, où chacun dit aussi ce
   * qu'il a fait à cette question, et où les vedettes collent leur
   * autocollant — elles n'ont pas eu de scène (lib/multi/reveal.ts).
   */
  question?: { ligne: LigneDeRecap; vedettes: Vedette[]; enPlace: number | null };
}) {
  const apres = elapsed >= reclassement;
  const t = elapsed - vagues;
  const joueurs = mouvements.lignes.map((l) => l.username);
  const c = etatDeLaCourse(course, avant, joueurs, t);
  // Les lignes suivent la course : chaque croisement les échange, sous les yeux.
  const places = c.ordre;
  // Aérées, mais six lignes doivent encore tenir sous un énoncé de trois lignes.
  const pas = question ? (mouvements.lignes.length > 5 ? 4.2 : 4.9) : pasDuTableau(mouvements.lignes.length);
  // La barre de chacun : le plus bas garde de quoi se voir.
  const { bas, haut } = course.bornes;
  const plancher = bas - Math.max(3, (haut - bas) * 0.35);
  const part = (x: number) => Math.min(1, Math.max(0, (x - plancher) / Math.max(1, haut - plancher))) * 100;
  const moi = mouvements.lignes.find((l) => l.username === username);
  return (
    <div className="duel-rise">
      <EnTeteDeLaCourse course={course} t={t} username={username} />
      <ol
        className="relative rounded-3xl transition-shadow"
        aria-label="Classement provisoire"
        style={{
          height: `${mouvements.lignes.length * pas}rem`,
          boxShadow: c.lent ? "0 0 0 4px var(--candy-gold), 0 0 34px color-mix(in srgb, var(--candy-gold) 45%, transparent)" : undefined,
        }}
      >
        {mouvements.lignes.map((l) => {
          const u = l.username;
          const bouge = l.rangAvant - l.rangApres;
          // Avant la première question, il n'y avait pas de rang : on attend la fin de la course.
          const rang = apres ? l.rangApres : mouvements.premiere && !c.finie ? "–" : c.rangs.get(u);
          const piece = c.vague ? pieceDe(c.vague, u, ligne) : c.finie ? { texte: signe(l.apres - l.avant), fond: fondDuTotal(l.apres - l.avant) } : null;
          // Ce que la vague en cours ajoute, ou reprend, au bout de la barre.
          const depart = c.vague && c.vague.delta[u] ? c.vague.depart[u] : null;
          return (
            <li
              key={u}
              data-ligne={u}
              className={`multi-ligne candy-card absolute inset-x-0 isolate grid items-center gap-3 px-4 ${
                question ? "grid-cols-[2rem_3.5rem_1fr_auto_auto_4.5rem]" : "grid-cols-[2rem_2.5rem_1fr_auto_4rem]"
              }`}
              style={{
                top: `${places.indexOf(u) * pas}rem`,
                height: `${pas - 0.5}rem`,
                borderColor: u === username ? "var(--candy-gold)" : undefined,
                opacity: partis.includes(u) ? 0.55 : undefined,
                background:
                  apres && bouge > 0
                    ? "color-mix(in srgb, var(--candy-win) 14%, var(--card))"
                    : apres && bouge < 0
                      ? "color-mix(in srgb, var(--candy-lose) 12%, var(--card))"
                      : undefined,
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 -z-10 rounded-[inherit]"
                style={{
                  width: `${part(c.scores[u])}%`,
                  background: u === username ? "color-mix(in srgb, var(--candy-gold) 24%, transparent)" : "color-mix(in srgb, var(--foreground) 9%, transparent)",
                }}
              />
              {depart !== null && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -z-10"
                  style={{
                    left: `${Math.min(part(depart), part(c.scores[u]))}%`,
                    width: `${Math.abs(part(c.scores[u]) - part(depart))}%`,
                    background:
                      c.scores[u] >= depart
                        ? "color-mix(in srgb, var(--foreground) 22%, transparent)"
                        : "repeating-linear-gradient(135deg, color-mix(in srgb, var(--candy-lose) 70%, transparent) 0 5px, color-mix(in srgb, var(--candy-lose) 30%, transparent) 5px 10px)",
                  }}
                />
              )}
              <span className="font-mono font-black text-muted-foreground">{rang}</span>
              <Figure avatar={avatarDe(u)} joueur={u} taille={question ? "size-12 text-2xl" : "size-9 text-lg"} />
              <span className="flex min-w-0 items-center gap-2 self-stretch">
                <span className={`min-w-0 truncate font-black ${question ? "text-lg" : ""}`}>
                  {playerName(u)}
                  {c.rangs.get(u) === 1 && !(mouvements.premiere && !c.finie) && <span className="ml-1.5">👑</span>}
                  {partis.includes(u) && <span className="ml-2 text-xs font-normal text-muted-foreground">(a quitté)</span>}
                  {apres && bouge !== 0 && (
                    <span className="ml-2 text-xs" style={{ color: bouge > 0 ? "var(--candy-win)" : "var(--candy-lose)" }}>
                      {bouge > 0 ? `▲${bouge}` : `▼${-bouge}`}
                    </span>
                  )}
                </span>
                {question && <AutocollantDeVedetteEnLigne question={question} username={u} elapsed={elapsed} />}
                {mouvements.sticker?.username === u && (
                  <span className="ml-auto flex self-stretch">
                    <Creneau largeur="8rem">
                      {elapsed >= stickerDuTableau && (
                        <Autocollant id={`${questionId}:tableau:${mouvements.sticker.titre}`} a={mouvements.sticker} penche="-5deg" echelle={0.55} />
                      )}
                    </Creneau>
                  </span>
                )}
              </span>
              {question && <CetteQuestion ligne={question.ligne} username={u} />}
              <Piece piece={piece} />
              <span className={`text-right font-mono font-black ${question ? "text-2xl" : "text-lg"}`}>{c.arrondis[u]}</span>
            </li>
          );
        })}
      </ol>
      <MonAddition
        course={course}
        t={t}
        username={username}
        ligne={ligne}
        rangAvant={moi?.rangAvant}
        rangApres={moi?.rangApres}
        premiere={mouvements.premiere}
      />
    </div>
  );
}

/** Ce qu'un joueur a fait à la question, sur sa ligne du tableau des urnes. */
function CetteQuestion({ ligne, username }: { ligne: LigneDeRecap; username: string }) {
  const r = ligne.reponses[username];
  return (
    <span
      className="inline-flex h-8 max-w-[14rem] items-center gap-1.5 rounded-full px-3 text-xs font-black"
      style={{
        background: r
          ? `color-mix(in srgb, ${r.correct ? "var(--candy-win)" : "var(--candy-lose)"} 28%, var(--card))`
          : "color-mix(in srgb, var(--foreground) 8%, transparent)",
      }}
    >
      <span>{r ? (r.correct ? "✓" : "✗") : "—"}</span>
      <span className="min-w-0 truncate">{r ? r.choice : "Sans réponse"}</span>
      {r && <span className="shrink-0 font-mono font-bold text-muted-foreground">{secondes(r.ms)}</span>}
    </span>
  );
}

/** L'autocollant d'une vedette sur sa ligne du tableau, à son tour — voir `Frise.enPlace`. */
function AutocollantDeVedetteEnLigne({
  question,
  username,
  elapsed,
}: {
  question: { ligne: LigneDeRecap; vedettes: Vedette[]; enPlace: number | null };
  username: string;
  elapsed: number;
}) {
  const k = question.vedettes.findIndex((v) => v.username === username);
  if (k < 0 || question.enPlace === null) return null;
  const v = question.vedettes[k];
  return (
    <span className="flex self-stretch">
      <Creneau largeur="9rem">
        {elapsed >= question.enPlace + k * VEDETTE_EN_PLACE_MS && (
          <Autocollant id={`${question.ligne.question.id}:vedette-${k}:${v.sticker.titre}`} a={v.sticker} penche={k % 2 ? "-6deg" : "6deg"} echelle={0.55} />
        )}
      </Creneau>
    </span>
  );
}
