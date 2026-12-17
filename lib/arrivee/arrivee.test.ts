import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session";
import type { DrizzleDb } from "@/lib/db/client";
import { etapeDArrivee } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { aNePasCompter, appareilDe, compteLesArrivees, COOKIE_VISITE, signalRecevable, sourceDe } from "./arrivee";
import { noterEtape } from "./noter";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

describe("le tunnel d'arrivée, sans base", () => {
  it("range l'appareil en trois classes", () => {
    assert.equal(appareilDe(IPHONE), "mobile");
    assert.equal(appareilDe("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36"), "mobile");
    assert.equal(appareilDe("Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"), "tablette");
    assert.equal(appareilDe("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15"), "tablette");
    assert.equal(appareilDe(CHROME), "ordinateur");
    assert.equal(appareilDe(null), "ordinateur");
  });

  it("ne garde de la provenance que le nom du site, ou l'utm_source", () => {
    assert.equal(sourceDe("www.google.fr", undefined, "imaniquiz.co"), "google");
    assert.equal(sourceDe("google.com", undefined, "imaniquiz.co"), "google");
    assert.equal(sourceDe("l.instagram.com", undefined, "imaniquiz.co"), "instagram.com");
    assert.equal(sourceDe("wa.me", undefined, "imaniquiz.co"), "whatsapp");
    assert.equal(sourceDe("t.co", undefined, "imaniquiz.co"), "x.com");
    assert.equal(sourceDe("www.bbc.co.uk", undefined, "imaniquiz.co"), "bbc.co.uk");
    assert.equal(sourceDe("imaniquiz.co", undefined, "imaniquiz.co"), "direct", "notre propre site n'est pas une provenance");
    assert.equal(sourceDe(undefined, undefined, "imaniquiz.co"), "direct");
    assert.equal(sourceDe("pas un site", undefined, "imaniquiz.co"), "direct");
    assert.equal(sourceDe("www.google.fr", " NewsLetter<script>", "imaniquiz.co"), "newsletterscript", "l'utm passe devant, nettoyé");
    assert.equal(sourceDe("www.google.fr", "!!!", "imaniquiz.co"), "google", "un utm vide de sens ne compte pas");
  });

  it("ne compte que sur le site des joueurs — et en local pour les parcours seulement", () => {
    assert.equal(compteLesArrivees("imaniquiz.co", false), true);
    assert.equal(compteLesArrivees("tricky-quiz-judikaelles-projects.vercel.app", true), false);
    assert.equal(compteLesArrivees("imani-quiz-preprod.vercel.app", true), false);
    assert.equal(compteLesArrivees("localhost", false), false);
    assert.equal(compteLesArrivees("127.0.0.1", true), true);
  });

  it("écarte les robots et qui refuse d'être mesuré", () => {
    const h = (o: Record<string, string>) => new Headers(o);
    assert.equal(aNePasCompter(h({ "user-agent": CHROME })), false);
    assert.equal(aNePasCompter(h({})), true);
    assert.equal(aNePasCompter(h({ "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" })), true);
    assert.equal(aNePasCompter(h({ "user-agent": "WhatsApp/2.23.20.0" })), true);
    assert.equal(aNePasCompter(h({ "user-agent": CHROME, dnt: "1" })), true);
    assert.equal(aNePasCompter(h({ "user-agent": CHROME, "sec-gpc": "1" })), true);
  });

  it("ne reçoit qu'une étape connue, dans une langue connue, en chaînes courtes", () => {
    assert.deepEqual(signalRecevable({ etape: "accueil", langue: "fr", referent: "google.com" }), { etape: "accueil", langue: "fr", referent: "google.com", utm: undefined });
    assert.equal(signalRecevable({ etape: "pseudo", langue: "fr" }), null, "le pseudo s'écrit au serveur");
    assert.equal(signalRecevable({ etape: "admin", langue: "fr" }), null);
    assert.equal(signalRecevable({ etape: "essai", langue: "de" }), null);
    assert.equal(signalRecevable({ etape: "essai", langue: "fr", referent: "x".repeat(300) }), null);
    assert.equal(signalRecevable({ etape: "essai", langue: "fr", utm: 3 }), null);
    assert.equal(signalRecevable("accueil"), null);
    assert.equal(signalRecevable(null), null);
  });
});

describe("le tunnel d'arrivée, en base", () => {
  let db: DrizzleDb;
  let cleanup: () => void;
  let POST: (r: NextRequest) => Promise<Response>;
  let createSessionToken: (u: string) => string;
  before(async () => {
    process.env.AUTH_SECRET = "secret-de-test-du-tunnel";
    // Une session d'invité se vérifie contre le compte « demo » du roster ; son mot de passe n'importe pas ici.
    process.env.AUTH_USERS = JSON.stringify([{ username: "demo", passwordHash: "x:y", dbUrl: "", dbToken: "" }]);
    ({ db, cleanup } = await useTestDb());
    ({ POST } = await import("@/app/api/arrivee/route"));
    ({ createSessionToken } = await import("@/lib/auth/session"));
  });
  after(() => cleanup());

  const lignes = async (visiteur?: string) =>
    (await db.select().from(etapeDArrivee).all()).filter((l) => !visiteur || l.visiteur === visiteur).sort((a, b) => a.quandMs - b.quandMs);

  const envoyer = (corps: unknown, o: { hote?: string; origine?: string | null; ua?: string; cookies?: Record<string, string> } = {}) => {
    const hote = o.hote ?? "imaniquiz.co";
    const headers: Record<string, string> = { "user-agent": o.ua ?? IPHONE, "content-type": "application/json" };
    const origine = o.origine === undefined ? `https://${hote}` : o.origine;
    if (origine) headers.origin = origine;
    if (o.cookies) headers.cookie = Object.entries(o.cookies).map(([k, v]) => `${k}=${v}`).join("; ");
    return POST(new NextRequest(`https://${hote}/api/arrivee`, { method: "POST", body: typeof corps === "string" ? corps : JSON.stringify(corps), headers }));
  };

  it("n'écrit chaque étape qu'une fois, la première", async () => {
    const v = "00000000-0000-4000-8000-000000000001";
    await noterEtape({ visiteur: v, etape: "accueil", quandMs: 1000, appareil: "mobile", source: "google", langue: "fr" });
    await noterEtape({ visiteur: v, etape: "accueil", quandMs: 2000, appareil: "ordinateur", source: "direct", langue: "en" });
    assert.deepEqual(
      (await lignes(v)).map((l) => [l.etape, l.quandMs, l.source]),
      [["accueil", 1000, "google"]],
    );
  });

  it("reprend l'appareil, la source et la langue de la première étape", async () => {
    const v = "00000000-0000-4000-8000-000000000002";
    await noterEtape({ visiteur: v, etape: "accueil", quandMs: 1000, appareil: "tablette", source: "instagram.com", langue: "en" });
    await noterEtape({ visiteur: v, etape: "fin", quandMs: 5000, appareil: "ordinateur", source: "direct", langue: "fr" });
    const fin = (await lignes(v)).find((l) => l.etape === "fin")!;
    assert.deepEqual([fin.appareil, fin.source, fin.langue], ["tablette", "instagram.com", "en"]);
  });

  it("pose le cookie à l'accueil, et ne compte la partie qu'avec lui et une session", async () => {
    const r = await envoyer({ etape: "accueil", langue: "fr", referent: "l.instagram.com" });
    assert.equal(r.status, 204);
    const cookie = /tq-visite=([0-9a-f-]{36})/.exec(r.headers.get("set-cookie") ?? "")?.[1];
    assert.ok(cookie, "aucun cookie de visite");
    assert.match(r.headers.get("set-cookie")!, /Max-Age=33696000/);
    assert.deepEqual((await lignes(cookie)).map((l) => [l.etape, l.appareil, l.source]), [["accueil", "mobile", "instagram.com"]]);

    // Le même navigateur revient : rien de neuf, et pas de nouveau cookie.
    const encore = await envoyer({ etape: "accueil", langue: "fr" }, { cookies: { [COOKIE_VISITE]: cookie } });
    assert.equal(encore.headers.get("set-cookie"), null);
    assert.equal((await lignes(cookie)).length, 1);

    // Une partie sans session : rien.
    await envoyer({ etape: "partie", langue: "fr" }, { cookies: { [COOKIE_VISITE]: cookie } });
    assert.equal((await lignes(cookie)).length, 1);
    // Une session sans visiteur connu : rien, et pas de cookie.
    const seul = await envoyer({ etape: "partie", langue: "fr" }, { cookies: { [SESSION_COOKIE_NAME]: createSessionToken("demo:Léa|a1") } });
    assert.equal(seul.headers.get("set-cookie"), null);
    // Les deux : la partie compte, avec la source de l'accueil.
    await envoyer({ etape: "partie", langue: "fr" }, { cookies: { [COOKIE_VISITE]: cookie, [SESSION_COOKIE_NAME]: createSessionToken("demo:Léa|a1") } });
    assert.deepEqual((await lignes(cookie)).map((l) => [l.etape, l.source]), [["accueil", "instagram.com"], ["partie", "instagram.com"]]);
  });

  it("juge l'hôte sur l'en-tête Host, pas sur l'adresse que Next reconstruit", async () => {
    // Sous `next start`, request.url porte « localhost » quand le navigateur a visé 127.0.0.1 ou le domaine : vu dans les parcours, tout était refusé.
    const requete = new NextRequest("http://localhost:3210/api/arrivee", {
      method: "POST",
      body: JSON.stringify({ etape: "accueil", langue: "en" }),
      headers: { host: "imaniquiz.co", origin: "https://imaniquiz.co", "user-agent": CHROME },
    });
    const r = await POST(requete);
    assert.equal(r.status, 204);
    assert.ok(r.headers.get("set-cookie")?.includes("tq-visite="));
  });

  it("refuse une autre origine, un robot, l'administration, un corps illisible", async () => {
    const avant = (await lignes()).length;
    assert.equal((await envoyer({ etape: "accueil", langue: "fr" }, { origine: "https://ailleurs.example" })).status, 403);
    assert.equal((await envoyer({ etape: "accueil", langue: "fr" }, { origine: null })).status, 403);
    assert.equal((await envoyer({ etape: "accueil", langue: "fr" }, { ua: "Googlebot/2.1" })).status, 204);
    assert.equal((await envoyer({ etape: "accueil", langue: "fr" }, { hote: "tricky-quiz-judikaelles-projects.vercel.app" })).status, 204);
    assert.equal((await envoyer("{pas du json")).status, 400);
    assert.equal((await envoyer({ etape: "pseudo", langue: "fr" })).status, 400);
    assert.equal((await envoyer("x".repeat(2000))).status, 413);
    assert.equal((await lignes()).length, avant);
  });
});
