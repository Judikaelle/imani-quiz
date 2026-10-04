import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { duelSession } from "@/lib/db/schema";
import { isAvatarId } from "@/lib/duel/avatars";
import { DUEL_COUNTDOWN_SECONDS, nextWholeSecond } from "@/lib/duel/chrono";
import { getDuelDb } from "@/lib/duel/db";
import { clauseDuDernierEnAttente, codeNormalise, deciderEntree } from "@/lib/duel/entree";
import { lectureDe } from "@/lib/duel/lecture";
import { duelForParticipant } from "@/lib/duel/participation";
import { getQuestionsByIds } from "@/lib/duel/question-pool";

/**
 * Le salon : entrer, choisir sa figure, se déclarer prêt — et partir.
 *
 * Tout ce qui se passe avant que la première question ne s'affiche, plus
 * l'abandon, qui est la même porte prise dans l'autre sens.
 */

export type JoinDuelResult = { id: string } | { error: "not_found" | "full" };

export async function joinDuel(code: string, guestUsername: string): Promise<JoinDuelResult> {
  const db = getDuelDb();
  // matchId IS NULL : une manche de Playoffs porte elle aussi un code de
  // session, et sans ce filtre le taper ici sortait le joueur de son match
  // pour l'amener sur /duel/[id], la manche détachée du reste. Il n'existe
  // pas de *duel* portant ce code — d'où not_found plutôt qu'une erreur
  // dédiée. Le code à partager pour un Playoffs est celui du match.
  const session = await db
    .select()
    .from(duelSession)
    .where(and(eq(duelSession.code, codeNormalise(code)), isNull(duelSession.matchId)))
    .get();

  // La règle est partagée avec les Playoffs — voir lib/duel/entree.ts. Elle
  // l'était déjà, en deux exemplaires, et ils avaient divergé.
  const entree = deciderEntree(session, guestUsername);
  if (entree.quoi === "introuvable") return { error: "not_found" };
  if (entree.quoi === "complet") return { error: "full" };
  if (entree.quoi === "prendre-la-place") {
    // La place se prend dans la requête, pas entre une lecture et une
    // écriture : deux arrivées sur le même code lisaient toutes deux la place
    // libre, et la seconde effaçait la première, qui ne recevait plus ensuite
    // que des refus. La forme de prendreUnePlace, côté Multijoueur.
    const pris = await db
      .update(duelSession)
      .set({ guestUsername })
      .where(and(eq(duelSession.id, session!.id), isNull(duelSession.guestUsername), eq(duelSession.status, "waiting")))
      .run();
    if (pris.rowsAffected === 0) return { error: "full" };
  }
  return { id: session!.id };
}

/**
 * Joins the most recent duel still waiting for a second player, without a
 * code.
 *
 * A convenience while the duel is being tried out: with two accounts on this
 * instance there is never any doubt which duel is meant. It picks a session
 * that is either free and hosted by someone else, or one this player had
 * already joined — so clicking it never lands you in your own duel as your
 * own opponent. Worth scoping or removing if the app ever has more players.
 *
 * Scoped to the joiner's own pool (demo vs. real accounts) — without this, a
 * demo tester using "join without a code" could land inside a real
 * pierre/tony duel, and vice versa. Explicit-code joins (joinDuel) don't
 * need this: a code is only ever shared within the pool it came from.
 */
export async function joinLatestDuel(guestUsername: string): Promise<JoinDuelResult> {
  const db = getDuelDb();
  const session = await db
    .select()
    .from(duelSession)
    .where(
      and(
        // Même raison que dans joinDuel : la manche 1 d'un Playoffs attend
        // elle aussi un invité, et serait sinon le « dernier duel en
        // attente » que ce raccourci propose.
        isNull(duelSession.matchId),
        clauseDuDernierEnAttente(duelSession, guestUsername),
      ),
    )
    .orderBy(desc(duelSession.createdAt))
    .get();
  if (!session) return { error: "not_found" };
  if (!session.guestUsername) {
    // Même garde que joinDuel : la place se prend dans la requête.
    const pris = await db
      .update(duelSession)
      .set({ guestUsername })
      .where(and(eq(duelSession.id, session.id), isNull(duelSession.guestUsername), eq(duelSession.status, "waiting")))
      .run();
    if (pris.rowsAffected === 0) return { error: "not_found" };
  }
  return { id: session.id };
}


export async function setDuelReady(duelId: string, username: string) {
  const db = getDuelDb();
  // The guard is also what keeps the flag honest: `isHost` being false used
  // to mean "guest" by default, so a stranger's call marked the guest ready.
  const session = await duelForParticipant(db, duelId, username);
  if (!session || session.status !== "waiting") return;
  const isHost = session.hostUsername === username;

  // Write only our own ready flag, never re-derive and rewrite the
  // opponent's — both players can click "ready" at nearly the same moment,
  // and reading-then-writing both fields would let whichever call commits
  // last silently revert the other player's flag back to its stale value.
  await db
    .update(duelSession)
    .set(isHost ? { hostReady: true } : { guestReady: true })
    .where(eq(duelSession.id, duelId))
    .run();

  const updated = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (updated?.hostReady && updated.guestReady && updated.guestUsername) {
    // L'énoncé de la première question décide de son temps de lecture : on le
    // charge pour dater le départ. Le navigateur applique la même fonction au
    // même texte et tombe sur le même instant, sans qu'on ait à le lui dire.
    const premiere = updated.questionIds[0];
    const enonce = (await getQuestionsByIds([premiere])).get(premiere)?.question ?? "";
    // currentIndex-style guard, on status this time — if both calls somehow
    // reach here at once, only the first commits the transition.
    await db
      .update(duelSession)
      .set({
        status: "playing" as const,
        // Le décompte, puis le temps de lecture de l'énoncé : le chrono de la
        // première question ne part qu'au bout des deux.
        questionStartedAt: nextWholeSecond(Date.now() + DUEL_COUNTDOWN_SECONDS * 1000 + lectureDe(enonce)),
      })
      .where(and(eq(duelSession.id, duelId), eq(duelSession.status, "waiting")))
      .run();
  }
}


/**
 * Choisit sa figure pour ce duel.
 *
 * Modifiable tant que la partie n'a pas commencé : le salon est fait pour ça,
 * et une fois les questions lancées, changer d'apparence en cours de route
 * brouillerait la lecture du projecteur, qui identifie les deux joueurs par
 * leur couleur et leur figure.
 *
 * L'identifiant est validé contre la liste : la valeur vient d'un appel que
 * n'importe qui peut fabriquer, et rien d'autre que ces dix figures n'a de
 * rendu prévu à l'écran.
 */
export async function setDuelAvatar(duelId: string, username: string, avatarId: string) {
  if (!isAvatarId(avatarId)) return;
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  if (!session || session.status !== "waiting") return;
  await db
    .update(duelSession)
    .set(session.hostUsername === username ? { hostAvatar: avatarId } : { guestAvatar: avatarId })
    .where(eq(duelSession.id, duelId))
    .run();
}


export async function abandonDuel(duelId: string, username: string) {
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  if (!session) return;
  if (session.status !== "waiting" && session.status !== "playing") return;
  // Le statut se revérifie dans la requête : un duel que l'arbitre termine
  // entre la lecture et l'écriture passait à « abandoned », et son projecteur
  // comme son récapitulatif devenaient inaccessibles (voir etat.ts).
  await db
    .update(duelSession)
    .set({ status: "abandoned" as const })
    .where(and(eq(duelSession.id, duelId), inArray(duelSession.status, ["waiting", "playing"])))
    .run();
}

