import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { DUEL_STAKE_GRACE_SECONDS, nextWholeSecond, propositionRecevable, tempsRetenu } from "@/lib/duel/chrono";
import { getDuelDb } from "@/lib/duel/db";
import { lectureDe } from "@/lib/duel/lecture";
import { langueDeLaPartie, type Langue } from "@/lib/i18n/langues";
import { choixTraduit, questionsDuLecteur } from "@/lib/multi/langue-du-lecteur";
import { getQuestionsByIds, lotHorsPartie } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { botsQuiRepondent, caractereDe, choixDuBot, estBot, planDuBot } from "@/lib/multi/bots";
import {
  DEPART_DU_REVEAL_MS,
  doitArbitrerMulti,
  joueursActifs,
  peutMenerLeReveal,
  questionCloseMulti,
} from "@/lib/multi/regles";
import {
  dureeDeRevelation,
  dureeDuBalayage,
  estElimine,
  fautRallonger,
  LOT_ROYALE,
  PASSAGE_D_ENTREE_MS,
  perdentUneVie,
  questionCloseRoyale,
  REPLI_D_ARBITRAGE_ROYALE_MS,
  royaleTerminee,
  survivants,
} from "@/lib/multi/royale";
import { joueursDe, membreDe, partiePourJoueur } from "@/lib/multi/salle";
import { estEntreeDeSaisie, MAX_PAS_DE_TRAJET, type PasDeTrajet } from "@/lib/multi/trajet";
import { choixRecevable } from "@/lib/quiz/choix";
import { type Confidence, estConfiance } from "@/lib/quiz/confidence";
import { answerMatches } from "@/lib/quiz/match";

/**
 * Pendant la partie : répondre, s'engager, et faire tourner les questions.
 *
 * Les deux gestes sont ceux du duel, retiré depuis le 4 octobre 2026, gardes comprises :
 * corrigé et chronométré ici, jamais par le navigateur ; une réponse engagée
 * ne se réécrit plus ; un geste arrivé après la question ne compte pas.
 */

/**
 * Répond à la question en cours, et dit si la réponse est retenue.
 *
 * `false` quand elle ne l'est pas — trop tard, hors jeu, ou un choix
 * qu'aucune proposition ne porte. Le refus était muet : l'action se résolvait
 * comme une réussite, et l'écran gardait la tuile allumée sur une réponse que
 * le serveur avait jetée ; en royale, elle coûtait une vie à la charnière sans
 * que rien ne l'ait annoncé.
 */
export async function repondreMulti(
  partieId: string,
  username: string,
  questionId: string,
  choixLu: string,
  annonceMs?: number,
  /** Ce qui a choisi la case, pour le trajet d'une royale (lib/multi/trajet.ts). */
  entree?: unknown,
  /** La langue où ce joueur lit la question : son choix revient dans celle-là (lib/multi/langue-du-lecteur.ts). */
  langue?: Langue,
): Promise<boolean> {
  // L'HEURE D'ARRIVÉE, AVANT TOUTE LECTURE. Lue après la partie, le membre et
  // le contenu — qui va à la base sur une instance froide —, elle comptait ces
  // allers-retours contre la joueuse : un clic arrivé dans les temps pouvait
  // être jugé en retard, et coûter une vie en royale. Le démarrage à froid de
  // la fonction, lui, précède cette ligne et reste compté.
  const recuMs = Date.now();
  const db = getDuelDb();
  const p = await db.select().from(partie).where(eq(partie.id, partieId)).get();
  if (!p) return false;
  if (p.status !== "playing" || !p.questionStartedAt) return false;
  if (p.questionIds[p.currentIndex] !== questionId) return false;
  // Une ligne, pas cinquante : voir membreDe. L'ordre compte — les gardes qui
  // ne coûtent rien passent avant celle qui lit la base.
  const moi = await membreDe(db, partieId, username);
  // Parti ou éliminé : dans les deux cas on ne joue plus. La différence est
  // ailleurs — l'éliminé, lui, continue de recevoir l'état et de regarder.
  if (!moi || moi.abandonne) return false;
  if (p.modeDeJeu === "royale" && estElimine(moi)) return false;

  const question = (await getQuestionsByIds([questionId], langueDeLaPartie(p))).get(questionId) ?? null;
  if (!question) return false;
  const lue = (await questionsDuLecteur(p, new Map([[questionId, question]]), langue)).get(questionId)!;
  const choice = choixTraduit(choixLu, lue, question);
  // Le choix revient aux autres — une tuile par choix distinct à la révélation
  // d'une royale, au projecteur du Multijoueur : n'importe quel texte envoyé à
  // la main s'y affichait. Voir choixRecevable.
  if (!choixRecevable(question, choice)) return false;
  const limitMs = questionTimerSeconds(question, p) * 1000;
  const elapsedMs = recuMs - p.questionStartedAt.getTime();
  // La royale ferme au chrono, tolérance d'arrivée comprise, et sur la règle
  // même qui ferme la question : rien n'est accepté sur une question close,
  // rien n'est refusé tant qu'elle ne l'est pas. Le classique reste jouable
  // pendant la saignée, jusqu'au bout de la grâce — voir propositionRecevable.
  if (p.modeDeJeu === "royale" ? questionCloseRoyale(elapsedMs, limitMs) : !propositionRecevable(elapsedMs, limitMs)) {
    return false;
  }
  // AUCUN MODE N'ACCEPTE UN ÉCOULÉ NÉGATIF.
  //
  // Le classique l'acceptait, par une convention héritée du duel : un clic
  // pendant le « 3, 2, 1 » passait pour une réponse très rapide, parce que les
  // propositions étaient à l'écran pendant le décompte. Elles n'y sont plus
  // depuis le temps de lecture (lib/duel/lecture.ts) : elles n'apparaissent
  // qu'à zéro. Il n'y a donc aucun clic légitime à protéger, et une requête
  // forgée répondait au temps 0 — le point de vitesse à chaque question
  // (audit du 1er décembre 2026). La royale le refusait déjà, pour une vie.
  //
  // Sans tolérance de dérive d'horloge, et c'est volontaire : le temps retenu
  // est celui du serveur (voir tempsRetenu), qui est l'autorité.
  if (elapsedMs < 0) return false;

  const correct =
    question.mode === "qcm" ? choice === question.answer : answerMatches(choice, question.answer, question.acceptedAnswers);
  const answeredAtMs = Math.min(tempsRetenu(annonceMs, elapsedMs), limitMs);

  // LE TRAJET, ROYALE SEULEMENT : chaque case choisie s'ajoute au bout, avec
  // son instant — celui qu'on retient pour la réponse — et ce qui l'a choisie.
  // La scène de la trappe le rejoue au moment de dire la bonne réponse.
  //
  // Ajouté par SQLite dans la même écriture, et non relu puis réécrit : deux
  // clics rapprochés se croiseraient, et l'un effacerait l'autre. Passé la
  // borne, le trajet ne s'allonge plus ; la réponse, elle, se met toujours à
  // jour — c'est elle qui compte.
  const royale = p.modeDeJeu === "royale";
  const pas: PasDeTrajet = { choix: choice, ms: answeredAtMs, entree: estEntreeDeSaisie(entree) ? entree : "souris" };
  const pasEnJson = JSON.stringify(pas);
  const trajetAllonge = sql`case when json_array_length(coalesce(${partieReponse.trajet}, '[]')) >= ${MAX_PAS_DE_TRAJET}
    then ${partieReponse.trajet}
    else json_insert(coalesce(${partieReponse.trajet}, '[]'), '$[#]', json(${pasEnJson})) end`;

  await db
    .insert(partieReponse)
    .values({ partieId, username, questionId, correct, choice, answeredAtMs, confidence: null, trajet: royale ? [pas] : null })
    .onConflictDoUpdate({
      target: [partieReponse.partieId, partieReponse.username, partieReponse.questionId],
      set: royale ? { correct, choice, answeredAtMs, trajet: trajetAllonge } : { correct, choice, answeredAtMs },
      setWhere: isNull(partieReponse.confidence),
    })
    .run();
  return true;
}

export async function miserMulti(
  partieId: string,
  username: string,
  questionId: string,
  confidence: Confidence,
  annonceMs?: number,
) {
  // Voir estConfiance : une valeur inconnue rendrait le classement NaN.
  if (!estConfiance(confidence)) return;
  const db = getDuelDb();
  const p = await db.select().from(partie).where(eq(partie.id, partieId)).get();
  if (!p) return;
  if (p.status !== "playing") return;
  if (p.questionIds[p.currentIndex] !== questionId) return;
  const moi = await membreDe(db, partieId, username);
  // Parti ou éliminé : dans les deux cas on ne joue plus.
  if (!moi || moi.abandonne) return;
  if (p.modeDeJeu === "royale" && estElimine(moi)) return;
  const elapsedMs = p.questionStartedAt ? Date.now() - p.questionStartedAt.getTime() : null;
  // La même garde que repondreMulti, et pour la même raison : un geste daté
  // d'avant l'affichage porte sur une question que personne ne voit.
  if (elapsedMs !== null && elapsedMs < 0) return;
  // Et, au classique, rien après la grâce : la question est close, et une
  // certitude posée alors ne se mesure plus à rien (audit du 1er décembre 2026).
  if (elapsedMs !== null && p.modeDeJeu !== "royale") {
    const question = (await getQuestionsByIds([questionId], langueDeLaPartie(p))).get(questionId) ?? null;
    if (!question || !propositionRecevable(elapsedMs, questionTimerSeconds(question, p) * 1000)) return;
  }
  const stakedAtMs = elapsedMs === null ? null : tempsRetenu(annonceMs, elapsedMs);
  await db
    .update(partieReponse)
    .set({ confidence, stakedAtMs })
    .where(
      and(
        eq(partieReponse.partieId, partieId),
        eq(partieReponse.username, username),
        eq(partieReponse.questionId, questionId),
        isNull(partieReponse.confidence),
      ),
    )
    .run();
}

/** Le souffle entre la dernière réponse et le projecteur. */

/**
 * Fait tourner la question quand elle est close — sur le sondage de celui
 * qui arbitre (voir doitArbitrerMulti).
 *
 * Même garde que l'arbitre du duel : la mise à jour exige le currentIndex lu, si
 * bien que deux arbitres qui se croisent n'avancent la partie qu'une fois.
 */
export async function arbitrerPartie(
  partieId: string,
  arbitre: string,
  /**
   * La partie et ses joueurs, quand l'appelant vient de les lire : le relevé
   * les relisait trois fois chacun (voir etatDePartiePourLecteur).
   */
  deja?: { partie: typeof partie.$inferSelect; joueurs: (typeof partieJoueur.$inferSelect)[] },
): Promise<boolean> {
  const db = getDuelDb();
  const p = deja?.partie ?? (await db.select().from(partie).where(eq(partie.id, partieId)).get());
  if (!p || p.status !== "playing" || !p.questionStartedAt) return false;
  const joueurs = deja?.joueurs ?? (await joueursDe(db, partieId));
  const questionId = p.questionIds[p.currentIndex];
  const question = (await getQuestionsByIds([questionId], langueDeLaPartie(p))).get(questionId) ?? null;
  // Le chrono EFFECTIF de cette question, lu avant la garde parce qu'elle en
  // a besoin. Une lecture de plus pour qui n'arbitrera pas, mais elle passe
  // par le cache de lib/duel/cache-questions.ts : le contenu ne bouge pas.
  const limitMs = questionTimerSeconds(question, p) * 1000;
  const elapsedMs = Date.now() - p.questionStartedAt.getTime();
  const royale = p.modeDeJeu === "royale";
  if (
    !doitArbitrerMulti(p, joueurs, arbitre, Date.now(), {
      // Le chrono effectif et le repli court sont propres à la royale. Le
      // classique garde les siens : son repli est fait pour un meneur devenu
      // muet sur une question DÉJÀ close, et le retarder n'allongerait que
      // l'écran figé des autres. L'ouvrir trop tôt, en revanche, ne coûte
      // rien — questionCloseMulti refuse de fermer.
      limitMs: royale ? limitMs : undefined,
      repliMs: royale ? REPLI_D_ARBITRAGE_ROYALE_MS : undefined,
    })
  ) {
    return false;
  }

  const reponses = await db
    .select({ username: partieReponse.username, confidence: partieReponse.confidence })
    .from(partieReponse)
    .where(and(eq(partieReponse.partieId, partieId), eq(partieReponse.questionId, questionId)))
    .all();

  // Les bots jouent ici, sur le sondage de l'arbitre — comme le bot du duel :
  // pas de tâche de fond, ils n'existent que quand quelqu'un regarde. Une
  // seule écriture, pour ceux dont c'est le tour ; voir botsQuiRepondent.
  // Qui est encore en jeu. En royale un éliminé ne joue plus : il ne répond
  // pas — bot compris, puisque les bots écrivent sans passer par repondreMulti
  // — et il ne repasse pas par le décompte des vies, où il retomberait à
  // chaque tour et serait redaté à chacun.
  //
  // La clôture, elle, ne dépend plus de cette liste en royale : depuis
  // questionCloseRoyale, `attendus` n'est plus consulté pour fermer. Ce que
  // cette ligne évite encore, c'est un bot éliminé qui continue de répondre et
  // un éliminé recompté parmi ceux qui perdent une vie.
  const enJeu = royale ? survivants(joueurs) : joueursActifs(joueurs);

  // `caractereDe` rend aussi le numéro de l'exemplaire, et les deux partent
  // ensemble au plan : c'est lui qui distingue Bip 3 de Bip 4, sans quoi une
  // royale à cinquante donne sept blocs de bots qui répondent à la même
  // milliseconde, avec le même verdict et la même erreur.
  const bots = enJeu.flatMap((u) => {
    const c = caractereDe(u);
    if (!c) return [];
    // `enJeu.length` est l'effectif ENCORE EN LICE au moment de cette question,
    // et c'est lui qui use les bots quand le champ se vide (`usureDesBots`) :
    // sans cette pression, trois bots à trois vies demandaient six questions
    // pour se départager, qu'on regardait sans pouvoir rien y faire.
    const plan = planDuBot(c.id, c.numero, partieId, questionId, limitMs, enJeu.length);
    return [{ username: u, id: c.id, numero: c.numero, plan }];
  });
  const plans = new Map(bots.map((b) => [b.username, b.plan]));
  const aJouer = question ? botsQuiRepondent(bots, new Set(reponses.map((r) => r.username)), elapsedMs) : [];
  if (aJouer.length > 0) {
    // Réponse et certitude d'un seul tenant, datées du même instant. Le bot
    // du duel l'a appris à ses dépens : sans `stakedAtMs`, l'engagement forcé
    // juste en dessous estampillait sa ligne `chrono + 45 s` — quarante-cinq
    // points de saignée par question, jamais le point de vitesse, et un
    // projecteur qui l'annonçait à quatre-vingt-trois secondes.
    await db
      .insert(partieReponse)
      .values(
        aJouer.map(({ username, id, numero, plan }) => ({
          partieId,
          username,
          questionId,
          correct: plan.correct,
          choice: choixDuBot(plan, id, numero, partieId, question!),
          answeredAtMs: plan.answeredAtMs,
          stakedAtMs: plan.answeredAtMs,
          confidence: plan.confidence,
        })),
      )
      .onConflictDoNothing()
      .run();
    reponses.push(...aJouer.map((b) => ({ username: b.username, confidence: b.plan.confidence })));
  }

  // On attend les humains encore là, et les bots qui comptent répondre — pas
  // celui qui laisse passer la question, qui ferait attendre la grâce. Sans
  // objet en royale, qui ferme au chrono : laissé calculé plutôt que de
  // découper le bloc, il est inoffensif.
  const attendus = enJeu.filter((u) => !estBot(u) || plans.get(u)?.repond);
  // La royale ferme au chrono ; le classique au dernier engagement, ou à la
  // grâce. Deux règles, et non un paramètre : voir questionCloseRoyale.
  const close = royale
    ? questionCloseRoyale(elapsedMs, limitMs)
    : questionCloseMulti(attendus, reponses, elapsedMs, limitMs);
  if (!close) return aJouer.length > 0;

  // Une réponse jamais engagée l'est de force, datée de la fin de la grâce —
  // la même convention que le duel, que scorePlayer suppose.
  await db
    .update(partieReponse)
    .set({ stakedAtMs: limitMs + DUEL_STAKE_GRACE_SECONDS * 1000 })
    .where(
      and(
        eq(partieReponse.partieId, partieId),
        eq(partieReponse.questionId, questionId),
        isNull(partieReponse.stakedAtMs),
      ),
    )
    .run();

  // LE DÉCOMPTE DES VIES — royale seulement.
  //
  // Ici et pas ailleurs : la question vient de se fermer, les réponses sont
  // toutes écrites, et `currentIndex` n'a pas encore bougé — c'est donc le
  // seul instant où l'on sait à la fois ce qui a été répondu et à quelle
  // question l'attribuer.
  let finParElimination = false;
  if (royale) {
    const verdicts = await db
      .select({ username: partieReponse.username, correct: partieReponse.correct })
      .from(partieReponse)
      .where(and(eq(partieReponse.partieId, partieId), eq(partieReponse.questionId, questionId)))
      .all();
    // On ne prend de vie qu'à ceux qui en ont encore : un éliminé ne tombe pas
    // deux fois, et un parti ne tombe pas du tout.
    //
    // ET PERSONNE NE TOMBE SUR UNE QUESTION DONT LE CONTENU A DISPARU. Hyphe
    // peut la retirer en cours de partie : plus personne ne peut y répondre —
    // repondreMulti la refuse, les bots se taisent —, et ce silence comptait
    // comme une erreur pour toute la table, jusqu'à l'élimination générale.
    // Le tour passe, neutre.
    const perdants = question ? perdentUneVie(enJeu, verdicts) : [];
    if (perdants.length > 0) {
      // Une seule instruction, et elle porte sa propre garde : `arbitrerPartie`
      // écrit ici AVANT la garde de concurrence, et à chaque question expirée
      // — le cas normal en royale — tous les joueurs actifs arbitrent en même
      // temps. Sans `dernier_tour_perdu` dans le `where`, trois arbitres
      // coûtaient trois vies, et le champ se vidait sur la première question.
      await db
        .update(partieJoueur)
        .set({ vies: sql`max(0, ${partieJoueur.vies} - 1)`, dernierTourPerdu: p.currentIndex })
        .where(
          and(
            eq(partieJoueur.partieId, partieId),
            inArray(partieJoueur.username, perdants),
            or(isNull(partieJoueur.dernierTourPerdu), lt(partieJoueur.dernierTourPerdu, p.currentIndex)),
          ),
        )
        .run();
      // Qui vient de tomber à zéro est éliminé à CETTE question : c'est ce
      // numéro qui départagera l'ex aequo si tout le monde tombe ensemble.
      await db
        .update(partieJoueur)
        .set({ elimineAuTour: p.currentIndex })
        .where(
          and(
            eq(partieJoueur.partieId, partieId),
            inArray(partieJoueur.username, perdants),
            eq(partieJoueur.vies, 0),
            isNull(partieJoueur.elimineAuTour),
          ),
        )
        .run();
    }
    finParElimination = royaleTerminee(await joueursDe(db, partieId));
  }

  const suivante = p.currentIndex + 1;
  // LE TAMPON — royale seulement, et un lot d'avance.
  //
  // Tiré ici, puis posé dans le `set` de l'UPDATE juste en dessous : c'est sa
  // garde — where(id, currentIndex lu, status 'playing') — qui rend cinquante
  // tirages concurrents inoffensifs. `melange` étant aléatoire, cinquante
  // arbitres tirent cinquante lots DIFFÉRENTS ; un seul atterrit, les autres
  // sont jetés avec l'écriture qui les portait. Un UPDATE séparé perdrait la
  // garde et appendrait mille questions.
  //
  // Pas quand la partie se termine par élimination : la liste est alors
  // ramenée à ce qui a été joué, et lui ajouter un lot pour le retrancher
  // aussitôt serait un tirage payé pour rien.
  const lot =
    royale && !finParElimination && fautRallonger(p.questionIds.length, suivante)
      ? await lotHorsPartie(LOT_ROYALE, p.mode, p.theme, p.questionIds, langueDeLaPartie(p))
      : [];
  const questionIds = lot.length > 0 ? [...p.questionIds, ...lot] : p.questionIds;
  // En royale, la fin ne vient pas de l'épuisement des questions — il n'y en a
  // pas de nombre fixé — mais du dernier debout. Sauf quand le vivier est
  // vraiment à sec : on finit alors sur cette question, plutôt que de rejouer
  // une question déjà posée, ce qui casserait le tour au lieu de le répéter.
  const derniere = finParElimination || suivante >= questionIds.length;
  const enonce = derniere
    ? ""
    : ((await getQuestionsByIds([questionIds[suivante]], langueDeLaPartie(p))).get(questionIds[suivante])?.question ?? "");
  await db
    .update(partie)
    .set(
      derniere
        ? // Le projecteur démarre de lui-même, un temps après la dernière
          // réponse : pas de porte à pousser comme en duel, où il s'agit
          // d'attendre l'autre — à huit, on attendrait toujours quelqu'un.
          {
            status: "finished" as const,
            revealIndex: 0,
            // La DERNIÈRE révélation a la même piste que les autres, et c'est
            // la plus importante du mode : la dernière élimination et le
            // vainqueur. Une grille la suivait, qui tournait encore quand le
            // projecteur partait faute de réserve ; il ne reste que le temps
            // de sortie (`dureeDuBalayage`). La même liste d'avant le décompte
            // que la branche voisine, pour la même raison.
            //
            // `resolution.ts` DÉFAIT cette formule pour dater le balayage d'une
            // fin de partie (`revealStartedAt` moins le balayage et le départ) :
            // les deux ne se lisent qu'ensemble, et `salle.ts` date le même
            // projecteur de la même façon quand le dernier debout termine.
            //
            // LE PASSAGE ET LA RÉVÉLATION PASSENT AVANT, comme devant toute
            // question : sans leur réserve, l'écran sautait au classement sans
            // qu'on voie tomber les dernières figures.
            revealStartedAt: nextWholeSecond(
              Date.now() +
                (royale ? PASSAGE_D_ENTREE_MS + dureeDeRevelation(p.currentIndex) + dureeDuBalayage(enJeu.length) : 0) +
                DEPART_DU_REVEAL_MS,
            ),
            // Une royale s'arrête sur une élimination, ou sur la dernière
            // question quand le vivier est à sec — les deux se distinguent
            // par `finParElimination`. Seule la première laisse une queue
            // jamais posée : la liste garde alors des questions qui suivaient
            // le dernier tour joué, que le projecteur ferait défiler à vide et
            // que le classement noterait — saignée comprise, jusqu'à un
            // podium à zéro partout. On la ramène à ce qui a été joué ; ce
            // n'est pas réécrire l'historique, ces questions n'ont jamais été
            // montrées à personne. Sur un vivier à sec, `questionIds` s'arrête
            // déjà à la dernière question jouée : rien à couper.
            ...(finParElimination ? { questionIds: p.questionIds.slice(0, p.currentIndex + 1) } : {}),
          }
        : {
            currentIndex: suivante,
            ...(lot.length > 0 ? { questionIds } : {}),
            // Le passage, la révélation de la bonne réponse PUIS le passage de
            // sortie se jouent AVANT la question suivante, et le départ doit
            // les attendre tous : sinon son chrono de quinze secondes expire
            // pendant que les figures tombent encore. `enJeu` est la liste
            // d'avant le décompte — c'est bien celle que la trappe met en scène.
            //
            // L'ORDRE DES TERMES EST CE QUI DÉFINIT LA FENÊTRE DE RÉVÉLATION
            // CÔTÉ CLIENT. `ancreDeRoyale` ne décale l'horloge que du temps de
            // sortie et de la lecture, donc `balayageElapsedMs` part à
            // -(passage + révélation) et franchit zéro quand le passage de
            // sortie commence. Le passage d'entrée tient fermé jusqu'à
            // l'arrivée de la charge, et la révélation ne part qu'à sa
            // réouverture (`passageDEntree`) : sans sa réserve, le passage de
            // sortie se fermerait sur la trappe en cours.
            questionStartedAt: nextWholeSecond(
              Date.now() +
                (royale ? PASSAGE_D_ENTREE_MS + dureeDeRevelation(p.currentIndex) + dureeDuBalayage(enJeu.length) : 0) +
                lectureDe(enonce),
            ),
          },
    )
    .where(and(eq(partie.id, partieId), eq(partie.currentIndex, p.currentIndex), eq(partie.status, "playing")))
    .run();
  return true;
}

/**
 * Passe le projecteur à la question suivante — ou au classement, après la
 * dernière — pour tout le monde.
 *
 * `depuis` est la question que l'appelant regardait : la mise à jour l'exige,
 * si bien qu'un double clic, ou le meneur et un filet qui se croisent,
 * n'avancent le projecteur qu'une fois.
 */
export async function avancerReveal(partieId: string, username: string, depuis: number) {
  const db = getDuelDb();
  const lue = await partiePourJoueur(db, partieId, username);
  if (!lue) return;
  const { partie: p, joueurs } = lue;
  if (p.status !== "finished" || p.revealIndex !== depuis || depuis >= p.questionIds.length) return;
  if (!peutMenerLeReveal(p, joueurs, username, Date.now())) return;
  await db
    .update(partie)
    .set({ revealIndex: depuis + 1, revealStartedAt: nextWholeSecond() })
    .where(and(eq(partie.id, partieId), eq(partie.revealIndex, depuis)))
    .run();
}
