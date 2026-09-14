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

  it("laisse passer ce que Next sert pour lui-même", () => {
    for (const chemin of ["/_next/static/chunk.js", "/_next/image"]) {
      assert.equal(motif.test(chemin), false, `${chemin} ne doit pas être gardé`);
    }
  });

  it("garde bien les écrans du jeu", () => {
    // Le revers : trop élargir le filtre ouvrirait les pages elles-mêmes.
    for (const chemin of ["/", "/duel", "/duel/match", "/solo", "/debug", "/duel/stats"]) {
      assert.equal(motif.test(chemin), true, `${chemin} doit rester gardé`);
    }
  });
});
