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

describe("engagerSolo — la certitude s'annonce avant le verdict", () => {
  it("refuse une certitude posée sur une question déjà passée", async () => {
    const { engagerSolo, repondreSolo, suivanteSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], "peu importe");
    await suivanteSolo(id, JOUEUR);

    await engagerSolo(id, JOUEUR, questionIds[0], "certain");
    assert.equal((await ligne(id, questionIds[0]))?.confidence, null, "seule la question à l'écran se note");
  });

  it("ne laisse pas réviser une annonce déjà faite", async () => {
    const { engagerSolo, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], "peu importe");
    await engagerSolo(id, JOUEUR, questionIds[0], "unsure");
    await engagerSolo(id, JOUEUR, questionIds[0], "certain");

    assert.equal((await ligne(id, questionIds[0]))?.confidence, "unsure", "la première annonce est la bonne");
  });

  it("refuse toute annonce une fois la séance close", async () => {
    const { abandonnerSolo, engagerSolo, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], "peu importe");
    await abandonnerSolo(id, JOUEUR);

    await engagerSolo(id, JOUEUR, questionIds[0], "certain");
    assert.equal((await ligne(id, questionIds[0]))?.confidence, null);
  });

  it("refuse une certitude qui n'est pas l'un des cinq niveaux", async () => {
    const { engagerSolo, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], "peu importe");
    // Une requête fabriquée : le type ne protège de rien à l'exécution.
    await engagerSolo(id, JOUEUR, questionIds[0], "absolument" as never);
    assert.equal((await ligne(id, questionIds[0]))?.confidence, null);
  });
});
