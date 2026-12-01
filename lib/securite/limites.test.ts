import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { tentative } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { adresseDe, compterUnEssai, limiteAtteinte } from "./limites";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const entetes = (valeurs: Record<string, string>) => ({ get: (nom: string) => valeurs[nom] ?? null });

describe("l'adresse de qui appelle", () => {
  it("est la première de x-forwarded-for, que Vercel écrit lui-même", () => {
    assert.equal(adresseDe(entetes({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })), "203.0.113.7");
    assert.equal(adresseDe(entetes({ "x-real-ip": "198.51.100.4" })), "198.51.100.4");
  });

  it("est inconnue sur le poste de développement", () => {
    // Les parcours y créent des dizaines de parties à la minute.
    assert.equal(adresseDe(entetes({})), null);
    assert.equal(adresseDe(entetes({ "x-forwarded-for": "127.0.0.1" })), null);
    assert.equal(adresseDe(entetes({ "x-forwarded-for": "::1" })), null);
    assert.equal(adresseDe(entetes({ "x-forwarded-for": "::ffff:127.0.0.1" })), null);
  });
});

describe("une adresse IPv6", () => {
  // Un accès IPv6 reçoit tout un /64 : 2⁶⁴ adresses. Comptées une à une, chacune
  // repartait de zéro, et le quota par adresse ne bornait rien (audit du 1er décembre 2026).
  it("compte tout son /64 comme une seule adresse", () => {
    const a = adresseDe(entetes({ "x-forwarded-for": "2001:db8:abcd:12:1111:2222:3333:4444" }));
    const b = adresseDe(entetes({ "x-forwarded-for": "2001:db8:abcd:12:ffff:0:0:1" }));
    assert.ok(a);
    assert.equal(a, b);
  });

  it("sépare deux /64 voisins, et lit la forme abrégée", () => {
    assert.notEqual(
      adresseDe(entetes({ "x-forwarded-for": "2001:db8:abcd:12::1" })),
      adresseDe(entetes({ "x-forwarded-for": "2001:db8:abcd:13::1" })),
    );
    assert.equal(
      adresseDe(entetes({ "x-forwarded-for": "2001:db8::1" })),
      adresseDe(entetes({ "x-forwarded-for": "2001:0db8:0:0:9::1" })),
    );
  });

  it("laisse une adresse IPv4 telle quelle", () => {
    assert.equal(adresseDe(entetes({ "x-forwarded-for": "203.0.113.7" })), "203.0.113.7");
  });
});

describe("une limite", () => {
  const limite = { max: 3, fenetreMs: 60_000 };

  it("est atteinte au nombre d'essais de la fenêtre, et seulement dans la fenêtre", async () => {
    const cle = "essai:fenetre";
    for (const quand of [1_000, 2_000, 3_000]) await compterUnEssai(db, cle, limite, quand);
    assert.equal(await limiteAtteinte(db, cle, limite, 3_500), true);
    // La première sort de la fenêtre : il n'en reste que deux.
    assert.equal(await limiteAtteinte(db, cle, limite, 61_500), false);
  });

  it("ne compte que sa clé", async () => {
    for (const quand of [1_000, 2_000, 3_000]) await compterUnEssai(db, "essai:a", limite, quand);
    assert.equal(await limiteAtteinte(db, "essai:b", limite, 3_500), false);
  });

  it("oublie, à l'écriture, ce qui est sorti de sa fenêtre", async () => {
    const cle = "essai:elagage";
    for (const quand of [1_000, 2_000]) await compterUnEssai(db, cle, limite, quand);
    await compterUnEssai(db, cle, limite, 120_000);
    const restantes = await db.select().from(tentative).where(eq(tentative.cle, cle)).all();
    assert.deepEqual(
      restantes.map((t) => t.quandMs),
      [120_000],
    );
  });

  it("laisse passer quand la base ne répond pas", async () => {
    // Refuser toutes les connexions parce qu'un compteur est muet fermerait
    // le jeu à tout le monde — la migration pas encore appliquée, par exemple.
    const enPanne = {
      select: () => {
        throw new Error("no such table: tentative");
      },
      insert: () => {
        throw new Error("no such table: tentative");
      },
      delete: () => {
        throw new Error("no such table: tentative");
      },
      batch: () => Promise.reject(new Error("no such table: tentative")),
    } as unknown as DrizzleDb;
    assert.equal(await limiteAtteinte(enPanne, "essai:panne", limite), false);
    await compterUnEssai(enPanne, "essai:panne", limite);
  });
});
