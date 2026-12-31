"use client";

import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { Autocollant, Creneau, emojiDe, Figure, libelleDe, secondes, signe, tuilesDe } from "@/components/multi/reveal-pieces";
import { playerName } from "@/lib/duel/display";
import type { EtatDePartie, LigneDeRecap } from "@/lib/multi/etat";
import type { LigneDeClassement } from "@/lib/multi/scoring";
import { batailleALEcran, courseDe, ordreAvantDe } from "@/lib/multi/course-au-classement";
import { APRES_LA_LIGNE_MS, AVANT_LE_DEPART_MS, batailleDe, eclairHorsDesVedettes, etireeDe, quandLeTempsSeLit } from "@/lib/multi/bataille-au-temps";
import { lireOrdresVus, ordreDesTuiles } from "@/lib/multi/ordre-des-tuiles";
import { seriesAvant, type Trappes, trappesDe } from "@/lib/multi/trappes";
import { BulleSi, classesDeLaTuile, etatDeLaTuile, mouvementDuJeton } from "@/components/multi/trappes";
import { mancheDe, type SonDuRecap, sonsDe, sonsDesEmotes, tempsDe } from "@/lib/multi/recap-gros-plan";
import { sonnerEmote } from "@/lib/figure/sons-d-emotes";
import { SceneColonnes, SceneFace, SceneUrnes } from "@/components/multi/reveal-petites-tables";
import { SceneArene } from "@/components/multi/arene";
import {
  ALLURE_DE_LA_COURSE,
  CHUTE_APRES_LE_VERDICT_MS,
  DUREE_DE_LA_CHUTE_MS,
  DUREE_DU_VOL_MS,
  dureeAvantLeVerdict,
  feteDe,
  histoireSansAutocollants,
  horlogeDeLArene,
  type MomentDeLaConfiance,
  numeroDeLaCourse,
  PRELUDE_DE_CONFIANCE_MS,
  quandSaConfianceSeRevele,
  revelationDeConfiance,
  tourDeLAccroche,
} from "@/lib/multi/arene";
import { AstuceEnValeur } from "@/components/quiz/astuce-en-valeur";
import { ExplicationSaillante } from "@/components/quiz/explication-saillante";
import { aRetenir } from "@/lib/quiz/explication";
import { ClassementEnDirect } from "@/components/multi/classement-en-direct";
import { SceneBataille } from "@/components/multi/bataille-au-temps";
import { RecapGrosPlan } from "@/components/multi/recap-gros-plan";
import {
  type Autocollant as DonneesDAutocollant,
  CHUTE_PAR_FIGURE_MS,
  DEBUT_DES_TUILES_MS,
  debutDesTuiles,
  formatDuProjecteur,
  friseDe,
  histoireDe,
  mouvementsDe,
  PAUSE_APRES_LA_QUESTION_MS,
  quandLesAutresAvancent,
  VEDETTE_EN_PLACE_MS,
} from "@/lib/multi/reveal";
import { readRevealMultiAuto, writeRevealMultiAuto } from "@/lib/settings";
import { prendreLesMarges } from "@/lib/stickers/planche";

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
  classement,
  username,
  playFx,
  onAvancer,
  onVoirClassement,
  horlogeImposee = null,
  momentImpose = null,
}: {
  /** Pour retrouver l'ordre où ce joueur a vu les propositions. */
  partieId: string;
  etat: EtatDePartie;
  recap: LigneDeRecap[];
  /** Le classement de la partie, celui de la page de fin : le récap de la finale le suit. */
  classement: LigneDeClassement[];
  username: string;
  playFx: (sound: DuelSound, volume?: number) => void;
  /** Passe tout le monde à la question suivante — ou au classement après la dernière. */
  onAvancer: (depuis: number) => void;
  /** Quitte le projecteur pour soi seul. */
  onVoirClassement: () => void;
  /**
   * L'heure du projecteur, imposée de l'extérieur, en millisecondes — celle
   * du serveur sinon. Le debug s'en sert pour lire, arrêter et rembobiner
   * une partie fabriquée (components/debug/banc-de-l-arene.tsx).
   */
  horlogeImposee?: number | null;
  /** Le debug impose le moment où les confiances se révèlent ; null : la table en décide. */
  momentImpose?: MomentDeLaConfiance | null;
}) {
  const tr = useT();
  const m = tr.multi.reveal;
  const recapMots = tr.multi.recap;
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
  const horlogeDuServeur = useHorlogePartagee(etat.revealElapsedMs, index);
  const horlogePartagee = horlogeImposee ?? horlogeDuServeur;
  // Tenus par leur contenu, pas par l'état que le sondage renouvelle chaque
  // seconde : la course au classement ne se recalcule qu'à chaque question.
  const cleJoueurs = etat.joueurs.map((j) => j.username).join("\n");
  const clePartis = etat.joueurs.filter((j) => j.abandonne).map((j) => j.username).join("\n");
  const joueurs = useMemo(() => (cleJoueurs ? cleJoueurs.split("\n") : []), [cleJoueurs]);
  const partis = useMemo(() => (clePartis ? clePartis.split("\n") : []), [clePartis]);
  const avatarDe = (u: string) => etat.joueurs.find((j) => j.username === u)?.avatar ?? null;

  // L'Éclair ne fait plus partie des vedettes à l'écran : il se colle dans la
  // bataille au temps, quand son couloir passe la ligne.
  // La forme suit la table : le face-à-face, les colonnes, les urnes ou la foule.
  const format = formatDuProjecteur(joueurs.length);
  // Dans l'Arène, plus d'autocollants pour le moment (Tony, 1er décembre 2026) :
  // l'histoire s'y raconte sans eux, et la frise ne leur garde plus de temps.
  const { histoire, eclair } = useMemo(() => {
    if (!ligne) return { histoire: null, eclair: null };
    const h = eclairHorsDesVedettes(histoireDe(ligne, joueurs, partis), ligne.vitesse);
    return format === "arene" ? { histoire: histoireSansAutocollants(h.histoire), eclair: null } : h;
  }, [ligne, joueurs, partis, format]);
  // L'Arène se joue sur son tempo, plus lent (lib/multi/arene.ts) : tout ce
  // qui suit — frise, trappes, sons, classement — lit cette horloge-là.
  const elapsed = format === "arene" ? horlogeDeLArene(horlogePartagee) : horlogePartagee;
  // À trois et plus, le classement s'ajoute à côté des tuiles et la page
  // s'élargit jusqu'aux bords : les autocollants détachés vont dans la pile de
  // la barre plutôt que dans des marges qui n'existent plus (lib/stickers/planche.ts).
  const avecClassement = format !== "face";
  useEffect(() => (avecClassement ? prendreLesMarges() : undefined), [avecClassement]);
  const mouvements = useMemo(
    () => (ligne ? mouvementsDe(index > 0 ? recap[index - 1].cumul : null, ligne.cumul, joueurs, ligne.questionId, partis) : null),
    [ligne, recap, index, joueurs, partis],
  );
  // La course au classement : les points de la question, vague par vague.
  const avant = useMemo(() => (mouvements ? Object.fromEntries(mouvements.lignes.map((l) => [l.username, l.avant])) : null), [mouvements]);
  // La bataille au temps, dès deux bonnes réponses : la course s'arrête
  // pour elle avant la vague du chrono (lib/multi/bataille-au-temps.ts).
  // Dans l'Arène, elle court plus lentement (`ALLURE_DE_LA_COURSE`) : tout ce
  // qui la suit — la course au classement, la frise, ses sons — s'allonge d'autant.
  const bataille = useMemo(() => {
    const b = ligne && avant ? batailleDe({ reponses: ligne.reponses, ordre: ordreAvantDe(avant, joueurs), vitesse: ligne.vitesse }) : null;
    return b && format === "arene" ? etireeDe(b, ALLURE_DE_LA_COURSE) : b;
  }, [ligne, avant, joueurs, format]);
  // Les médailles de l'Arène se fêtent au cou, puis au podium, d'une course à l'autre.
  const fete = useMemo(() => feteDe(numeroDeLaCourse(recap.slice(0, index), joueurs)), [recap, index, joueurs]);
  const course = useMemo(() => {
    if (!ligne || !mouvements || !avant) return null;
    // Sans détail — un récapitulatif d'avant la course —, tout arrive avec la réponse.
    const detail =
      ligne.detail ?? Object.fromEntries(mouvements.lignes.map((l) => [l.username, { retard: 0, reponse: l.apres - l.avant, mise: 0, chrono: 0, serie: 0 }]));
    return courseDe({ avant, detail, reponses: ligne.reponses, joueurs, partis, premiere: mouvements.premiere, bataille: bataille?.duree });
  }, [ligne, mouvements, avant, joueurs, partis, bataille]);
  // La dernière question s'annonce, et la partie finit sur le Récap en gros
  // plan (lib/multi/recap-gros-plan.ts) : la courbe de toute la partie, ses
  // basculements, le sacre — selon le classement de la partie, celui de la page de fin.
  const finale = index >= etat.totalQuestions - 1;
  const grosPlan = useMemo(() => {
    if (!finale || !classement.length || !joueurs.length) return null;
    const M = mancheDe(
      recap,
      joueurs,
      classement.filter((l) => l.rang === 1).map((l) => l.username),
      playerName,
      recapMots,
    );
    const T = tempsDe(M);
    return { M, T, sons: sonsDe(M, T), emotes: sonsDesEmotes(M, T) };
  }, [finale, classement, joueurs, recap, recapMots]);
  // LES MOMENTS DE LA CONFIANCE, dans l'Arène (lib/multi/arene.ts) : selon la table, les
  // confiances se révèlent avant la question, juste avant le verdict, en chute après lui,
  // ou au sort de chacun. Les deux premiers et le dernier allongent la question.
  const revelation = useMemo(
    () => (ligne && format === "arene" ? revelationDeConfiance(ligne, joueurs, momentImpose) : null),
    [ligne, format, joueurs, momentImpose],
  );
  const decalage = revelation?.moment === "avant" ? PRELUDE_DE_CONFIANCE_MS : 0;
  // Le prélude commence quand la question commencerait : après l'annonce, à la finale.
  const debutDuPrelude = debutDesTuiles(finale) - DEBUT_DES_TUILES_MS;
  // Les figures posées sur leurs tuiles : la première trappe attend, et la confiance « juste avant » s'y glisse.
  const finDeLaPose = debutDesTuiles(finale) + decalage + joueurs.length * CHUTE_PAR_FIGURE_MS + (format === "arene" ? DUREE_DU_VOL_MS : 0);
  const pauseAvantLeVerdict = revelation ? dureeAvantLeVerdict(revelation) : 0;
  // Tenu par sa valeur : un nouvel objet à chaque battement relancerait le peintre de la salle.
  // La formule de l'accroche tourne pendant la partie : une autre à chaque fois que la même histoire revient.
  const tour = useMemo(
    () => (revelation ? tourDeLAccroche(revelation.histoire, recap.slice(0, index), joueurs, partieId) : 0),
    [revelation, recap, index, joueurs, partieId],
  );
  const confianceDeLaScene = useMemo(() => (revelation ? { r: revelation, debutDuPrelude, tour } : null), [revelation, debutDuPrelude, tour]);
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
      // Dans l'Arène, les figures volent jusqu'à leur tuile : la première
      // trappe attend qu'elles s'y soient posées (lib/multi/arene.ts).
      finChute: finDeLaPose + pauseAvantLeVerdict,
      finale,
      moi: username,
      mots: tr.multi.si,
    });
  }, [ligne, avant, joueurs, recap, index, finale, username, tr.multi.si, finDeLaPose, pauseAvantLeVerdict]);
  const frise = useMemo(
    () =>
      histoire
        ? friseDe(histoire, joueurs.length, format, course?.duree, trappes?.verdict, finale, grosPlan?.T.fin, decalage, revelation?.moment === "chute" ? DUREE_DE_LA_CHUTE_MS : 0)
        : null,
    [histoire, joueurs.length, format, course, trappes, finale, grosPlan, decalage, revelation],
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
  // `son` est un son du jeu, ou une fonction qui sonne (le son d'une emote, lib/figure/sons-d-emotes.ts).
  const top = (cle: string, t: number | null, son: DuelSound | (() => void), volume?: number) => {
    if (t === null || elapsed < t || elapsed > t + 1_200) return;
    const k = `${index}:${cle}`;
    if (joues.current.has(k)) return;
    joues.current.add(k);
    if (typeof son === "function") son();
    else playFx(son, volume);
  };
  const moi = ligne?.reponses[username];
  useEffect(() => {
    if (!frise || !histoire || !mouvements) return;
    top("tuiles", frise.tuiles, "boing", 0.6);
    // Les confiances qui se révèlent : un petit claquement chacune, et la vedette qui tombe comme un couperet.
    if (revelation && revelation.moment !== "au-sort") {
      const debut = revelation.moment === "avant" ? debutDuPrelude : revelation.moment === "avant-le-verdict" ? finDeLaPose : frise.verdict + CHUTE_APRES_LE_VERDICT_MS;
      if (revelation.moment === "chute") top("confiance-chute", debut + 450, "stinger");
      else
        revelation.ordre.forEach((u) => {
          const k = quandSaConfianceSeRevele(revelation, u);
          if (k !== null) top(`confiance-${u}`, debut + k, u === revelation.vedette ? "stinger" : "pick2", u === revelation.vedette ? 1 : 0.45);
        });
    }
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
    // La bataille : l'horloge qui tourne jusqu'à la décision, chaque ligne
    // franchie, puis l'Éclair — ou l'égalité.
    if (bataille && course?.bataille) {
      const t0 = frise.vagues + course.bataille.debut;
      top("bataille", t0, "waiting", 0.5);
      for (let x = AVANT_LE_DEPART_MS, k = 0; x < bataille.decision; x += 300, k++) top(`horloge-${k}`, t0 + x, "tick", 0.3);
      bataille.couloirs.forEach((u) => top(`ligne-${u}`, t0 + bataille.arrivees[u], "pick2", 0.5));
      const jouee = t0 + bataille.decision + APRES_LA_LIGNE_MS;
      top("eclair", jouee, bataille.eclair ? "stinger" : "boing");
      if (eclair?.sticker.rarete === "legendaire") top("eclair-or", jouee, "sparkle");
    }
    top("reclassement", frise.reclassement, "rollup");
    // La finale : son annonce, puis le récap en gros plan, chacun de ses sons à son instant.
    if (frise.annonce) top("annonce", frise.annonce.de + 150, "stinger");
    if (grosPlan && frise.finDePartie !== null) {
      const t0 = frise.finDePartie;
      grosPlan.sons.forEach((x) => top(`recap-${x.cle}`, t0 + x.t, SONS_DU_RECAP[x.son][0], SONS_DU_RECAP[x.son][1]));
      // Les emotes du récap sonnent comme à la Royale, quand leur bulle paraît : la mienne pleine, celles des autres plus bas.
      grosPlan.emotes.forEach((x) => top(`recap-${x.cle}`, t0 + x.t, () => sonnerEmote(x.texte, x.username === username)));
    }
    if (mouvements.sticker && format !== "arene") {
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
    const seuil = !frise ? 0 : jeMene ? frise.fin + PAUSE_APRES_LA_QUESTION_MS : quandLesAutresAvancent(frise.fin);
    if (!frise && !jeMene) return;
    if (elapsed < seuil || demande.current === index) return;
    demande.current = index;
    onAvancer(index);
  }, [elapsed, frise, jeMene, auto, index, onAvancer]);

  if (!ligne || !histoire || !frise || !mouvements || !course || !avant || !trappes) return null;

  // La bataille prend la place des tuiles, de son départ à la fin de la vague
  // du chrono qui la paie ; au face-à-face, celle des propositions.
  const aLEcran = batailleALEcran(course);
  const enBataille = bataille !== null && aLEcran !== null && elapsed >= frise.vagues + aLEcran.de && elapsed < frise.vagues + aLEcran.a;
  const laBataille =
    bataille && course.bataille ? { bataille, t: elapsed - frise.vagues - course.bataille.debut, eclair, enCours: enBataille } : null;
  // Le temps de chacun, sur son panneau ou sa colonne : pas avant que sa bataille soit jouée.
  const tempsLisible = (u: string) =>
    elapsed >= quandLeTempsSeLit(u, frise.verdict, bataille && course.bataille ? { b: bataille, debut: frise.vagues + course.bataille.debut } : null);

  const derniere = index >= etat.totalQuestions - 1;
  const enRecap = grosPlan !== null && frise.finDePartie !== null && elapsed >= frise.finDePartie;
  const avantLeDepart = elapsed < 0;
  // Le premier temps porte le nom de sa forme.
  const premierTemps = format === "foule" ? "tuiles" : format;
  const scene =
    avantLeDepart
      ? "prelude"
      : elapsed >= frise.tableau
        ? "tableau"
        : frise.vedettes !== null && elapsed >= frise.vedettes
          ? "vedettes"
          : premierTemps;
  // Le classement ne quitte plus l'écran (components/multi/classement-en-direct.tsx) :
  // quand la course part, la scène de gauche revient aux tuiles, décidées —
  // sauf le temps de la bataille au temps.
  // Dans l'Arène, la bataille ne remplace pas la salle : elle se court autour (lib/multi/arene.ts).
  const gauche = enBataille && format !== "face" && format !== "arene" ? "bataille" : scene === "tableau" ? premierTemps : scene;
  const petiteTable = { ligne, histoire, frise, trappes, elapsed, joueurs, partis, username, avatarDe };
  const enArene = format === "arene" && !enRecap;
  const enTete = (
    <div className="mb-3 flex items-center justify-between gap-4 text-sm text-muted-foreground">
      <span className="font-black">{enRecap ? m.touteLaPartie : m.question(index + 1, etat.totalQuestions)}</span>
      <button type="button" onClick={onVoirClassement} className="text-xs underline">
        {m.passer}
      </button>
    </div>
  );
  const enonce = !enRecap && (
    <div className={`candy-card relative flex shrink-0 items-center gap-4 px-8 ${enArene ? "mb-4 justify-center py-4 text-center" : "mb-6 py-6"}`}>
      <p className={`min-w-0 flex-1 break-words font-extrabold leading-snug ${enArene ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"}`}>
        {enArene ? (
          <EnonceRevele key={ligne.question.id} texte={ligne.question.question} elapsed={elapsed} debut={decalage ? debutDuPrelude + decalage : 0} />
        ) : (
          ligne.question.question
        )}
      </p>
      {histoire.surEnonce && (
        <Creneau largeur="9.5rem">
          {elapsed >= frise.verdict + 500 && (
            <Autocollant id={`${ligne.question.id}:enonce:${histoire.surEnonce.titre}`} a={histoire.surEnonce} penche="5deg" echelle={0.8} />
          )}
        </Creneau>
      )}
    </div>
  );
  const boutons = (
    <div className={`flex shrink-0 flex-col gap-2 ${enArene ? "items-start" : "mt-8 items-center text-center"}`}>
      {jeMene ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-gamepad-default=""
            onClick={() => onAvancer(index)}
            className="candy-btn px-8 py-3 text-lg text-[var(--candy-ink)]"
            style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
          >
            {derniere ? m.voirClassement : m.suivante}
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
            title={auto ? m.autoOn : m.autoOff}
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
            {m.auto}
          </button>
        </div>
      ) : (
        <p className="text-xs font-bold text-muted-foreground">
          {etat.meneur ? m.mene(playerName(etat.meneur)) : m.avanceSeul}
        </p>
      )}
    </div>
  );
  const laScene = (
    // Dans l'Arène, la salle se range elle-même dans le cadre commun (plus bas) : pas de boîte autour d'elle.
    <div className={enArene ? "contents" : "min-w-0"}>
      {gauche === "prelude" && (
        <p className="duel-pulse py-16 text-center text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">
          {m.allume}
        </p>
      )}
      {gauche === "tuiles" && (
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
      {gauche === "face" && (
        <SceneFace {...petiteTable} course={course} avant={avant} mouvements={mouvements} bataille={laBataille} tempsLisible={tempsLisible} />
      )}
      {gauche === "arene" && (
        <SceneArene
          {...petiteTable}
          course={bataille && course.bataille ? { bataille, debut: frise.vagues + course.bataille.debut, eclair, fete } : null}
          confiance={confianceDeLaScene}
        />
      )}
      {gauche === "colonnes" && <SceneColonnes {...petiteTable} tempsLisible={tempsLisible} />}
      {gauche === "urnes" && <SceneUrnes {...petiteTable} />}
      {gauche === "vedettes" && (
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
      {gauche === "bataille" && laBataille && (
        <SceneBataille
          bataille={laBataille.bataille}
          t={laBataille.t}
          questionId={ligne.question.id}
          eclair={eclair}
          username={username}
          partis={partis}
          avatarDe={avatarDe}
        />
      )}
    </div>
  );
  const classementEnDirect = (
    <ClassementEnDirect
      questionId={ligne.question.id}
      ligne={ligne}
      course={course}
      avant={avant}
      mouvements={mouvements}
      trappes={trappes}
      elapsed={elapsed}
      vagues={frise.vagues}
      reclassement={frise.reclassement}
      stickerDuTableau={frise.stickerDuTableau}
      avatarDe={avatarDe}
      username={username}
      partis={partis}
      // Les urnes n'ont pas de scène des vedettes : leurs autocollants se collent sur leur ligne.
      vedettes={format === "urnes" && frise.enPlace !== null ? { liste: histoire.vedettes, enPlace: frise.enPlace } : undefined}
      epure={enArene}
      remplir={enArene}
    />
  );

  /*
   * L'ARÈNE EN BOL (Tony, 30 novembre 2026, maquette « L'Arène à l'envers »,
   * planche B, « la colonne arrimée ») : le classement en colonne, sur toute
   * la hauteur, à côté de tout le reste ; l'énoncé centré sur l'arène, et non
   * sur la page ; le bouton à gauche, sous la salle.
   */
  /*
   * Le 9 décembre 2026 (Tony : « intègre le classement dans le design global »),
   * le classement entre DANS le cadre de la salle : un seul panneau, la salle à
   * gauche, le classement à droite derrière un pointillé, de la même hauteur.
   * Ses lignes se partagent cette hauteur — grandes à deux, serrées à huit
   * (components/multi/classement-en-direct.tsx, `remplir`).
   */
  if (enArene) {
    return (
      <div
        className="mx-auto flex h-dvh w-full max-w-[110rem] flex-col overflow-hidden px-10 pb-5 pt-[max(3vh,4.5rem)]"
        data-reveal-multi={scene}
        data-format={format}
      >
        {enTete}
        {enonce}
        <div className="relative flex min-h-0 flex-1 flex-col">
          {frise.annonce && elapsed < frise.annonce.a && <AnnonceDeLaFinale elapsed={elapsed} annonce={frise.annonce} />}
          <div className="arene-cadre min-h-0 min-w-0 flex-1">
            <div className="arene-ensemble" data-arene-ensemble="">
              {gauche === "arene" ? (
                laScene
              ) : (
                // Avant le départ, la place de la salle est gardée : le classement ne saute pas.
                <div className="arene-salle arene-salle--attente">{laScene}</div>
              )}
              <div className="arene-ensemble__classement" data-joueurs={joueurs.length}>
                {classementEnDirect}
              </div>
            </div>
          </div>
        </div>
        {/* Le bouton, et à côté de quoi retenir la bonne réponse, dès que le classement
            bouge : la question ne dure pas plus longtemps, son temps sert à lire (Pierre,
            31 décembre 2026). La place est gardée d'avance : la salle ne bouge pas. */}
        <div className="mt-4 flex shrink-0 flex-col gap-x-8 gap-y-3 lg:flex-row lg:items-center">
          {boutons}
          <ARetenir question={ligne.question} visible={elapsed >= frise.tableau} />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`mx-auto flex w-full flex-col px-10 min-h-dvh pb-10 pt-[max(5vh,4.5rem)] ${avecClassement ? "max-w-7xl" : "max-w-5xl"}`}
      data-reveal-multi={scene}
      data-format={format}
    >
      {enTete}
      {enonce}

      {enRecap && grosPlan && frise.finDePartie !== null ? (
        <RecapGrosPlan
          M={grosPlan.M}
          T={grosPlan.T}
          t={elapsed - frise.finDePartie}
          username={username}
          avatarDe={avatarDe}
          classement={classement}
        />
      ) : (
      <div
        className={`relative ${avecClassement ? "grid flex-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]" : "flex-1"}`}
      >
        {frise.annonce && elapsed < frise.annonce.a && <AnnonceDeLaFinale elapsed={elapsed} annonce={frise.annonce} />}
        {laScene}
        {avecClassement && classementEnDirect}
      </div>
      )}

      {boutons}
    </div>
  );
}

/** L'explication et l'astuce de la question, sous la salle — absentes du Multijoueur depuis le retrait du duel, qui les montrait. */
function ARetenir({ question, visible }: { question: LigneDeRecap["question"]; visible: boolean }) {
  const m = useT().multi.reveal;
  const mot = useMemo(() => aRetenir(question), [question]);
  if (!mot) return null;
  return (
    <div className="flex min-h-[5.5rem] min-w-0 flex-1 items-center" aria-live="polite">
      {visible && (
        <div
          data-a-retenir=""
          className="duel-rise grid w-full gap-x-8 gap-y-2 text-[calc(clamp(0.85rem,0.95vw,1.15rem)*var(--echelle-texte,1))] leading-snug lg:auto-cols-fr lg:grid-flow-col"
        >
          {mot.explication && (
            <p>
              <span className="mb-0.5 block font-black" style={{ color: "var(--candy-p1)" }}>
                {m.explication}
              </span>
              <ExplicationSaillante texte={mot.explication} />
            </p>
          )}
          {mot.astuce && (
            <p className="font-bold">
              <span className="mb-0.5 block font-black" style={{ color: "var(--candy-gold)" }}>
                💡 {m.astuce}
              </span>
              <AstuceEnValeur texte={mot.astuce} />
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * LE REVEAL DE LA QUESTION, SIMPLE (Tony, 2 décembre 2026 : « fais un truc plus
 * simple ») : l'énoncé paraît en fondu en montant à peine. Une animation CSS,
 * calée sur l'horloge au montage : un écran qui arrive en cours de question le
 * trouve déjà là. `debut` : quand il paraît — plus tard quand les confiances se
 * révèlent d'abord (`revelationDeConfiance`, lib/multi/arene.ts).
 */
function EnonceRevele({ texte, elapsed, debut }: { texte: string; elapsed: number; debut: number }) {
  const [depart] = useState(elapsed);
  return (
    <span className="enonce-revele" style={{ animationDelay: `${Math.round(debut - depart)}ms` }}>
      {texte}
    </span>
  );
}

/** « Dernière question », en grand, sur la scène assombrie, avant que les figures ne tombent. */
function AnnonceDeLaFinale({ elapsed, annonce }: { elapsed: number; annonce: { de: number; a: number } }) {
  const tr = useT();
  const m = tr.multi.reveal;
  const entree = Math.min(1, Math.max(0, (elapsed - annonce.de) / 250));
  const sortie = Math.min(1, Math.max(0, (annonce.a - elapsed) / 350));
  return (
    <div
      data-derniere-question=""
      className="pointer-events-none absolute inset-0 z-20 grid min-h-64 place-items-center rounded-3xl"
      style={{ opacity: Math.min(entree, sortie), background: "color-mix(in srgb, var(--candy-ink) 60%, transparent)" }}
    >
      <p
        className="text-center text-6xl leading-none sm:text-7xl"
        style={{ fontFamily: "var(--font-display)", color: "var(--candy-gold)", textShadow: "0 6px 0 var(--candy-ink)" }}
      >
        {m.derniere}
      </p>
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
  const tr = useT();
  const m = tr.multi.reveal;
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
                        <span className="absolute -bottom-1.5 -right-2 text-sm" title={libelleDe(ligne.reponses[u]!.confidence, tr.commun.certitudes, tr.multi.reveal.sansCertitude)}>
                          {emojiDe(ligne.reponses[u]!.confidence)}
                        </span>
                      </span>
                      <span className="max-w-16 truncate text-[calc(0.65rem*var(--echelle-texte,1))] font-bold">{playerName(u)}</span>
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
          {m.sansReponseListe}
          {muets.map((u) => (
            <span key={u} className="flex items-center gap-1 font-bold" style={{ opacity: partis.includes(u) ? 0.55 : 1 }}>
              <Figure avatar={avatarDe(u)} joueur={u} taille="size-7 text-sm" />
              {playerName(u)}
              {partis.includes(u) && <span className="font-normal">{m.aQuitte}</span>}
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
  const tr = useT();
  const m = tr.multi.reveal;
  const langue = useLangue();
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
                  {r?.correct ? "✓" : "✗"} {r?.choice ?? m.sansReponse}
                </span>
                <span className="shrink-0 font-mono text-sm text-muted-foreground">{r ? secondes(r.ms, langue) : "—"}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {emojiDe(r?.confidence)} {libelleDe(r?.confidence, tr.commun.certitudes, m.sansCertitude)}
              </p>
              <p
                className="mt-2 font-mono text-2xl font-black"
                style={{ color: (ligne.points[v.username] ?? 0) > 0 ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}
              >
                {signe(ligne.points[v.username] ?? 0)}
              </p>
            </div>
          );
        })}
      </div>
      {autres.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-foreground/5 px-4 py-3 text-xs text-muted-foreground">
          <span className="font-black uppercase tracking-[0.14em]">{m.autres}</span>
          {autres.map((u) => {
            const r = ligne.reponses[u];
            return (
              <span key={u} className="flex items-center gap-1.5 font-bold" style={{ opacity: r && !partis.includes(u) ? 1 : 0.55 }}>
                <Figure avatar={avatarDe(u)} joueur={u} taille="size-7 text-sm" />
                {playerName(u)}
                {partis.includes(u) && <span className="font-normal">{m.aQuitte}</span>}
                <span style={{ color: r?.correct ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>{r ? (r.correct ? "✓" : "✗") : "—"}</span>
                <span className="font-mono">{signe(ligne.points[u] ?? 0)}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Les sons du récap en gros plan, pris dans ceux du jeu, et leur volume. */
const SONS_DU_RECAP: Record<SonDuRecap, [DuelSound, number?]> = {
  tic: ["tick", 0.3],
  plonge: ["waiting", 0.5],
  croise: ["cheer"],
  exploit: ["stinger"],
  envol: ["pick2", 0.5],
  carte: ["boing", 0.6],
  recule: ["next", 0.35],
  premiere: ["stinger"],
  lumiere: ["sparkle"],
  couronne: ["sparkle", 0.6],
  sacre: ["win"],
  banniere: ["stinger", 0.7],
  ligne: ["coin", 0.45],
  or: ["cheer"],
};
