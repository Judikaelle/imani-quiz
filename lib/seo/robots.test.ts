import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { texteLlms } from "@/lib/seo/llms";
import { aiguiller } from "@/lib/seo/public";
import { CHEMINS_PRIVES, reglesDesRobots, ROBOTS_DES_IA } from "@/lib/seo/robots";

describe("ce que lisent les robots", () => {
  const { rules, sitemap } = reglesDesRobots();
  const groupes = Array.isArray(rules) ? rules : [rules];

  it("admet les robots des IA, nommés, avec les mêmes interdits que les autres", () => {
    const ia = groupes.find((g) => Array.isArray(g.userAgent) && g.userAgent.includes("ClaudeBot"));
    assert.ok(ia, "les robots des IA ont leur groupe");
    for (const robot of ["GPTBot", "OAI-SearchBot", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended"]) {
      assert.ok((ROBOTS_DES_IA as readonly string[]).includes(robot), robot);
    }
    for (const g of groupes) {
      assert.equal(g.allow, "/");
      assert.deepEqual(g.disallow, CHEMINS_PRIVES);
    }
  });

  it("n'interdit aucune page publique, et interdit tout ce qui renvoie à la connexion", () => {
    for (const page of ["/", "/a-propos", "/accessibilite", "/nouveautes", "/en", "/en/a-propos"]) {
      assert.ok(!CHEMINS_PRIVES.some((p) => page === p || page.startsWith(p.endsWith("/") ? p : `${p}/`)), page);
    }
    for (const prive of CHEMINS_PRIVES.filter((p) => !p.startsWith("/api") && p !== "/login" && p !== "/accueil")) {
      // /debug n'existe pas hors de l'adresse d'administration : 404 plutôt que connexion.
      assert.equal(aiguiller(prive, false).type, prive === "/debug" ? "introuvable" : "connexion", prive);
    }
  });

  it("donne l'adresse du plan du site, sur le domaine qui fait foi", () => {
    assert.equal(sitemap, "https://imaniquiz.co/sitemap.xml");
  });

  it("présente le jeu aux IA, avec ses modes, sa FAQ et ses pages", () => {
    const texte = texteLlms();
    assert.match(texte, /^# Imani Quiz\n\n> /);
    for (const attendu of ["Battle Royale", "### Can I play with others online?", "https://imaniquiz.co/en/accessibilite", "https://imaniquiz.co/"]) {
      assert.ok(texte.includes(attendu), attendu);
    }
  });
});
