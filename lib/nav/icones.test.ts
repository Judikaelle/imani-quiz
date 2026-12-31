import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { config } from "@/proxy";

/**
 * Les icônes ne passent pas par le garde d'authentification.
 *
 * Next sert les fichiers de métadonnées à la racine — `/icon.svg`,
 * `/apple-icon.png` — donc le garde de `proxy.ts` les prenait pour des pages
 * et les redirigeait vers /login. Le navigateur recevait du HTML à la place
 * d'une image, et n'affichait rien.
 *
 * Le défaut est muet : aucune erreur, aucune trace, juste un onglet sans
 * icône — et sur l'écran de connexion, là où il n'y a par définition pas de
 * session, il l'était pour tout le monde.
 */
const motif = new RegExp(`^${config.matcher[0]}$`);

describe("le garde d'authentification", () => {
  it("laisse passer les icônes servies par Next", () => {
    for (const chemin of ["/icon.svg", "/apple-icon.png", "/favicon.ico"]) {
      assert.equal(motif.test(chemin), false, `${chemin} ne doit pas être gardé`);
    }
  });

  it("laisse passer ce que lisent les robots et les aperçus de liens", () => {
    for (const chemin of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/manifest.webmanifest", "/opengraph-image", "/opengraph-image-1a2b3c"]) {
      assert.equal(motif.test(chemin), false, `${chemin} ne doit pas être gardé`);
    }
  });

  it("laisse passer la police des emojis, que lisent aussi les pages publiques", () => {
    // Redirigée vers /login, elle manquait à qui n'a pas de session : des carrés vides à la place de 🎮 et 💬 sur l'accueil.
    assert.equal(motif.test("/fonts/firefox-emoji.woff2"), false);
  });

  it("laisse passer les sons et les images du décor", () => {
    // Redirigé, chaque son faisait calculer une page entière : /login sans
    // session, /debug sur l'adresse d'administration — vingt-quatre par visite,
    // les trois quarts du calcul relevé le 31 décembre 2026.
    for (const chemin of ["/audio/duel-fx/win.webm", "/audio/duel-menu/theme.webm", "/decors/fleur.webp"]) {
      assert.equal(motif.test(chemin), false, `${chemin} ne doit pas être gardé`);
    }
  });

  it("laisse passer ce que Next sert pour lui-même", () => {
    for (const chemin of ["/_next/static/chunk.js", "/_next/image"]) {
      assert.equal(motif.test(chemin), false, `${chemin} ne doit pas être gardé`);
    }
  });

  it("garde bien les écrans du jeu", () => {
    // Le revers : trop élargir le filtre ouvrirait les pages elles-mêmes.
    for (const chemin of ["/", "/duel", "/duel/match", "/solo", "/debug", "/duel/stats", "/en", "/a-propos", "/accueil"]) {
      assert.equal(motif.test(chemin), true, `${chemin} doit rester gardé`);
    }
  });
});

describe("les relevés des parties", () => {
  // Chaque requête passée par le proxy compte une invocation de plus chez
  // Vercel : un relevé par seconde et par joueur en comptait deux. Ces routes
  // vérifient la session elles-mêmes, et répondent 401 sans elle (mesure du
  // 2 décembre 2026, décision de Pierre).
  it("contournent le proxy", () => {
    for (const chemin of ["/api/multi/abc", "/api/multi/match/abc", "/api/royale/abc"]) {
      assert.equal(motif.test(chemin), false, `${chemin} passe encore par le proxy`);
    }
  });

  it("ne font pas sortir du proxy les pages des parties, ni les autres routes", () => {
    for (const chemin of ["/multi/abc", "/multi/match/abc", "/royale/abc", "/api/musique", "/api/erreur", "/api/multiple"]) {
      assert.equal(motif.test(chemin), true, `${chemin} doit rester gardé`);
    }
  });

  it("vérifient la session elles-mêmes", async () => {
    const { readFileSync } = await import("node:fs");
    for (const f of ["app/api/multi/[id]/route.ts", "app/api/multi/match/[id]/route.ts", "app/api/royale/[id]/route.ts"]) {
      const source = readFileSync(f, "utf8");
      assert.match(source, /getSessionUsername\(\)/, f);
      assert.match(source, /status: 401/, f);
    }
  });
});

describe("la route de conservation", () => {
  it("passe hors du proxy, et ne s'ouvre qu'au jeton du cron", async () => {
    assert.equal(motif.test("/api/conservation"), false, "/api/conservation passe par le proxy");
    const { GET } = await import("@/app/api/conservation/route");
    const avant = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    assert.equal((await GET(new Request("http://x/api/conservation", { headers: { authorization: "Bearer undefined" } }))).status, 401);
    process.env.CRON_SECRET = "s3cret";
    assert.equal((await GET(new Request("http://x/api/conservation", { headers: { authorization: "Bearer faux" } }))).status, 401);
    if (avant === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = avant;
  });
});

describe("la route de santé", () => {
  it("se laisse interroger sans session, et elle seule", () => {
    assert.equal(motif.test("/api/sante"), false, "/api/sante passe par le proxy");
    assert.equal(motif.test("/api/arrivee"), false, "/api/arrivee passe par le proxy");
    assert.equal(motif.test("/api/musique"), true, "l'exception a ouvert les autres routes");
  });
});
