import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createSessionToken } from "@/lib/auth/session";
import { listerErreurs } from "@/lib/erreurs/journal";
import { type ContexteEnErreur, ECART_DES_DOUBLONS_MS, erreurDuServeur, type RequeteEnErreur } from "@/lib/erreurs/serveur";
import { useTestDb } from "@/lib/test-support/db";

/**
 * Ce qu'une panne du serveur laisse au journal du jeu.
 *
 * Le 4 octobre, la 0.53.1 a tourné des jours sans sa migration : toute page de
 * partie tombait, et le journal n'en gardait que ce que les navigateurs
 * renvoyaient — en production, le message masqué de Next et une empreinte.
 * La cause, « no such column », n'était écrite nulle part où l'on regarde.
 */
process.env.AUTH_SECRET = "secret-des-tests-du-journal";
// Une session n'est valable que tant que son compte figure au roster
// (lib/auth/session.ts) : celui de « pierre » doit donc exister ici.
process.env.AUTH_USERS = JSON.stringify([{ username: "pierre", passwordHash: "aa:bb", dbUrl: "", dbToken: "" }]);

const REQUETE: RequeteEnErreur = {
  path: "/api/royale/abc-123?tour=4",
  method: "GET",
  headers: { "user-agent": "Navigateur de test" },
};
const CONTEXTE: ContexteEnErreur = { routePath: "/api/royale/[id]", routeType: "route" };

const pannee = () => {
  const e = new Error("SQLITE_ERROR: no such column: chrono_version");
  return Object.assign(e, { digest: "1209994966" });
};

describe("ce qu'une panne du serveur laisse au journal", () => {
  it("garde la vraie cause, l'empreinte, la pile et la requête", () => {
    const ligne = erreurDuServeur(pannee(), REQUETE, CONTEXTE, new Map(), 0);
    assert.ok(ligne);
    assert.equal(ligne.message, "SQLITE_ERROR: no such column: chrono_version");
    // L'empreinte est celle que l'écran « Ça a cassé » affiche en « réf. » :
    // c'est par elle qu'on retrouve la ligne quand un joueur envoie sa capture.
    assert.equal(ligne.digest, "1209994966");
    assert.match(ligne.pile ?? "", /no such column/);
    assert.equal(ligne.ou, "serveur · GET /api/royale/abc-123?tour=4");
    assert.equal(ligne.agent, "Navigateur de test");
  });

  it("nomme qui l'a rencontrée, d'après sa session", () => {
    const requete = { ...REQUETE, headers: { cookie: `autre=1; session=${createSessionToken("pierre")}` } };
    assert.equal(erreurDuServeur(pannee(), requete, CONTEXTE, new Map(), 0)?.username, "pierre");
  });

  it("sans session valide, le dit plutôt que d'inventer quelqu'un", () => {
    assert.equal(erreurDuServeur(pannee(), REQUETE, CONTEXTE, new Map(), 0)?.username, "(sans session)");
    const forgee = { ...REQUETE, headers: { cookie: "session=pierre.fausse-signature" } };
    assert.equal(erreurDuServeur(pannee(), forgee, CONTEXTE, new Map(), 0)?.username, "(sans session)");
  });

  it("n'écrit une même panne, sur une même route, qu'une fois par minute", () => {
    // Les routes sondées tournent une fois par seconde et par joueur : une
    // royale à cinquante en panne écrirait cinquante lignes par seconde, et
    // chasserait du journal, gardé à trois cents lignes, tout ce qui précède.
    const vues = new Map<string, number>();
    assert.ok(erreurDuServeur(pannee(), REQUETE, CONTEXTE, vues, 0));
    const autreJoueur = { ...REQUETE, path: "/api/royale/xyz-789?tour=2" };
    assert.equal(erreurDuServeur(pannee(), autreJoueur, CONTEXTE, vues, 1_000), null, "même route, même panne");
    assert.ok(erreurDuServeur(pannee(), REQUETE, { ...CONTEXTE, routePath: "/api/multi/[id]" }, vues, 2_000));
    assert.ok(erreurDuServeur(new Error("autre chose"), REQUETE, CONTEXTE, vues, 3_000));
    assert.ok(erreurDuServeur(pannee(), REQUETE, CONTEXTE, vues, ECART_DES_DOUBLONS_MS + 1));
  });

  it("remonte à la cause sous l'enveloppe de drizzle, et dédoublonne sur elle", () => {
    // Vu en reproduisant la panne : drizzle enveloppe l'erreur SQLite dans
    // « Failed query: select … params: … », et la requête remplissait à elle
    // seule les 500 caractères gardés. « no such column » n'était que dans
    // `cause`. Et les paramètres changent d'une partie à l'autre : dédoublonner
    // sur l'enveloppe donnait une ligne par partie touchée.
    const enveloppee = (id: string) =>
      new Error(`Failed query: select "id", "code", "host_username" from "partie" where "partie"."id" = ?\nparams: ${id}`, {
        cause: new Error("SQLITE_ERROR: no such column: chrono_version"),
      });
    const vues = new Map<string, number>();
    const ligne = erreurDuServeur(enveloppee("abc-123"), REQUETE, CONTEXTE, vues, 0);
    assert.ok(ligne);
    assert.match(ligne.message, /^SQLITE_ERROR: no such column: chrono_version/);
    assert.match(ligne.message, /Failed query/, "l'enveloppe suit, pour dire quelle requête");
    assert.equal(erreurDuServeur(enveloppee("xyz-789"), REQUETE, CONTEXTE, vues, 1_000), null, "même cause, autre partie");
  });

  it("lit aussi ce qui n'est pas une Error, et borne ce qu'elle écrit", () => {
    const ligne = erreurDuServeur("x".repeat(2_000), { ...REQUETE, path: `/${"p".repeat(500)}` }, CONTEXTE, new Map(), 0);
    assert.ok(ligne);
    assert.equal(ligne.message.length, 500);
    assert.ok(ligne.ou.length <= 120);
    assert.equal(ligne.digest, undefined);
  });
});

describe("instrumentation.ts, tel que Next l'appelle", () => {
  let cleanup: () => void;
  before(async () => {
    ({ cleanup } = await useTestDb());
  });
  after(() => cleanup());

  it("écrit la panne dans app_error, là où l'onglet Système la montre", async () => {
    process.env.NEXT_RUNTIME = "nodejs";
    const { onRequestError } = await import("@/instrumentation");
    await onRequestError(pannee(), REQUETE, {
      routerKind: "App Router",
      routePath: "/api/royale/[id]",
      routeType: "route",
      revalidateReason: undefined,
    });

    const [ligne] = await listerErreurs(1);
    assert.ok(ligne, "rien n'a été écrit dans app_error");
    assert.equal(ligne.message, "SQLITE_ERROR: no such column: chrono_version");
    assert.equal(ligne.digest, "1209994966");
  });
});
