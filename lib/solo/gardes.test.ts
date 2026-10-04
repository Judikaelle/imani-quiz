import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { soloAnswer, soloSession } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";

/**
 * Ce qu'une séance d'entraînement refuse d'écrire.
 *
 * Le solo n'a pas d'adversaire à léser, mais il a une courbe de calibration —
 * c'est même tout son objet : ce qu'on annonce, comparé à ce qu'on sait. Une
 * certitude posée après le verdict la fausse exactement comme elle fausserait
 * un duel, et elle la fausse en silence, puisque personne n'est en face pour
 * s'en apercevoir.
 *
 * Le pool de démonstration suffit : ces gardes ne regardent pas le contenu.
 */
const JOUEUR = "demo:Lea|aaa111";
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const ligne = (id: string, questionId: string) =>
  db
    .select()
    .from(soloAnswer)
    .where(and(eq(soloAnswer.soloSessionId, id), eq(soloAnswer.questionId, questionId)))
    .get();

async function seanceLancee(count = 3) {
  const { creerSeance } = await import("./queries");
  const { id } = await creerSeance(JOUEUR, { count, theme: null });
  const seance = (await db.select().from(soloSession).where(eq(soloSession.id, id)).get())!;
  return { id, questionIds: seance.questionIds };
}

/**
 * Une proposition de la question, telle que l'écran l'afficherait — pas
 * « peu importe », que repondreSolo refuse désormais : un test qui vérifie une
 * garde passerait alors pour une autre raison que la sienne.
 */
const unChoix = async (questionId: string) => {
  const { getQuestionsByIds } = await import("@/lib/duel/question-pool");
  return (await getQuestionsByIds([questionId])).get(questionId)!.choices![0];
};

describe("repondreSolo — un choix qu'on a pu faire à l'écran", () => {
  it("n'écrit pas un texte qu'aucune proposition ne porte", async () => {
    const { repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], "Abonnez-vous à ma chaîne");
    assert.equal(await ligne(id, questionIds[0]), undefined);
  });
});

describe("engagerSolo — la certitude s'annonce avant le verdict", () => {
  it("refuse une certitude posée sur une question déjà passée", async () => {
    const { engagerSolo, repondreSolo, suivanteSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    await suivanteSolo(id, JOUEUR);

    await engagerSolo(id, JOUEUR, questionIds[0], "certain");
    assert.equal((await ligne(id, questionIds[0]))?.confidence, null, "seule la question à l'écran se note");
  });

  it("ne laisse pas réviser une annonce déjà faite", async () => {
    const { engagerSolo, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    await engagerSolo(id, JOUEUR, questionIds[0], "unsure");
    await engagerSolo(id, JOUEUR, questionIds[0], "certain");

    assert.equal((await ligne(id, questionIds[0]))?.confidence, "unsure", "la première annonce est la bonne");
  });

  it("refuse toute annonce une fois la séance close", async () => {
    const { abandonnerSolo, engagerSolo, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    await abandonnerSolo(id, JOUEUR);

    await engagerSolo(id, JOUEUR, questionIds[0], "certain");
    assert.equal((await ligne(id, questionIds[0]))?.confidence, null);
  });

  it("refuse une certitude qui n'est pas l'un des cinq niveaux", async () => {
    const { engagerSolo, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    // Une requête fabriquée : le type ne protège de rien à l'exécution.
    await engagerSolo(id, JOUEUR, questionIds[0], "absolument" as never);
    assert.equal((await ligne(id, questionIds[0]))?.confidence, null);
  });
});

/**
 * Passé le chrono, la question reste ouverte — et elle finit par se fermer.
 *
 * L'entraînement se figeait : le chrono tombé, les propositions se
 * verrouillaient à l'écran, le serveur refusait toute réponse, et rien ne
 * fermait la question puisqu'il n'y a pas d'arbitre. Sans proposition choisie
 * avant l'heure, il ne restait qu'« Arrêter ». La règle est celle du duel : la
 * saignée court pendant la grâce, puis la question se corrige d'elle-même,
 * comptée muette.
 */
describe("la saignée à l'entraînement", () => {
  /** Le chrono EFFECTIF d'une séance d'aujourd'hui — voir questionTimerSeconds. */
  async function limiteDe(questionId: string) {
    const { getQuestionsByIds } = await import("@/lib/duel/question-pool");
    const { CHRONO_ACTUEL, DUEL_TIMER_SECONDS } = await import("@/lib/duel/chrono");
    const { questionTimerSeconds } = await import("@/lib/duel/scoring");
    const q = (await getQuestionsByIds([questionId])).get(questionId) ?? null;
    return questionTimerSeconds(q, { timerSeconds: DUEL_TIMER_SECONDS, chronoVersion: CHRONO_ACTUEL }) * 1000;
  }

  const reculer = (id: string, ms: number) =>
    db.update(soloSession).set({ questionStartedAt: new Date(Date.now() - ms) }).where(eq(soloSession.id, id)).run();

  it("reçoit une réponse donnée pendant la saignée", async () => {
    const { repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await reculer(id, (await limiteDe(questionIds[0])) + 5_000);

    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    assert.ok(await ligne(id, questionIds[0]), "la réponse donnée pendant la saignée s'est perdue");
  });

  it("se corrige d'elle-même au bout de la grâce, sans réponse", async () => {
    const { lireSeance } = await import("./queries");
    const { DUEL_STAKE_GRACE_SECONDS } = await import("@/lib/duel/chrono");
    const { id, questionIds } = await seanceLancee();
    await reculer(id, (await limiteDe(questionIds[0])) + (DUEL_STAKE_GRACE_SECONDS + 1) * 1000);

    const etat = (await lireSeance(id, JOUEUR))!;
    assert.ok(etat.corrige, "la question expirée ne se corrige pas : l'écran reste figé");
    assert.equal(etat.corrige.horsDelai, true);
    assert.equal(etat.corrige.choix, null);
  });

  it("ne donne pas le corrigé d'une question encore ouverte", async () => {
    const { lireSeance } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await reculer(id, (await limiteDe(questionIds[0])) + 5_000);

    assert.equal((await lireSeance(id, JOUEUR))!.corrige, null, "la bonne réponse est partie avant l'heure");
  });

  it("refuse une certitude posée après la grâce", async () => {
    const { engagerSolo, repondreSolo } = await import("./queries");
    const { DUEL_STAKE_GRACE_SECONDS } = await import("@/lib/duel/chrono");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    await reculer(id, (await limiteDe(questionIds[0])) + (DUEL_STAKE_GRACE_SECONDS + 1) * 1000);

    await engagerSolo(id, JOUEUR, questionIds[0], "certain");
    assert.equal((await ligne(id, questionIds[0]))?.confidence, null, "une annonce d'après la fermeture a compté");
  });

  it("ne fait pas payer d'avance la question qu'on est en train de jouer", async () => {
    // Le score de l'en-tête comptait la question en cours comme un silence
    // de quarante-cinq secondes dès qu'elle paraissait : il tombait à zéro à
    // chaque nouvelle question, et remontait à la certitude posée.
    const { engagerSolo, lireSeance, repondreSolo, suivanteSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    await engagerSolo(id, JOUEUR, questionIds[0], "low");
    const acquis = (await lireSeance(id, JOUEUR))!.points;
    assert.ok(acquis > 0, "le cas n'éprouve rien si la première question ne rapporte rien");

    await suivanteSolo(id, JOUEUR);
    assert.equal((await lireSeance(id, JOUEUR))!.points, acquis);
  });
});

describe("lireSeance — le temps se sert en durée", () => {
  it("rend depuis combien de temps la question est ouverte, et non une date", async () => {
    // L'écran comparait une date du serveur à l'horloge du navigateur : une
    // pendule en avance d'une minute rendait chaque question « hors délai »
    // dès son arrivée, une pendule en retard faussait la saignée. Les autres
    // modes servent une durée depuis longtemps (voir useHorlogePartagee).
    const { lireSeance } = await import("./queries");
    const { id } = await seanceLancee();
    await db
      .update(soloSession)
      .set({ questionStartedAt: new Date(Date.now() - 5_000) })
      .where(eq(soloSession.id, id))
      .run();
    const etat = (await lireSeance(id, JOUEUR))!;
    assert.ok(!("questionStartedAtMs" in etat), "une date absolue est encore servie à l'écran");
    const servi = (etat as { questionElapsedMs?: number | null }).questionElapsedMs;
    // La colonne est à la seconde : relue, elle peut avoir perdu jusqu'à 999 ms.
    assert.ok(typeof servi === "number" && servi >= 5_000 && servi < 6_500, `durée servie : ${servi}`);
  });
});
