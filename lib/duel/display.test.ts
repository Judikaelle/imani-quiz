import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { playerName } from "./display";

/**
 * Le nom affiché d'un joueur, quel que soit ce que la base porte.
 *
 * Écrit pour les exemplaires de bots du Battle Royale : à cinquante, sept noms
 * répétés sept fois dans la grille ne disent plus qui a fait quoi, et c'est
 * `playerName` qui décide de ce qu'on y lit. Rien ne le couvrait.
 */
describe("playerName", () => {
  it("nomme l'adversaire quand on ne sait pas encore qui c'est", () => {
    assert.equal(playerName(null), "Adversaire");
    assert.equal(playerName(undefined), "Adversaire");
    assert.equal(playerName(""), "Adversaire");
  });

  it("capitalise un compte, et rend son nom choisi à un compte de démonstration", () => {
    assert.equal(playerName("pierre"), "Pierre");
    assert.equal(playerName("demo:Léa|a3f21c"), "Léa");
  });

  it("nomme le bot du duel, qui n'a pas de caractère", () => {
    assert.equal(playerName("bot"), "🤖 Bot");
  });

  it("nomme chaque caractère du Multijoueur", () => {
    assert.equal(playerName("bot:bip"), "🤖 Bip");
    assert.equal(playerName("bot:rouille"), "🤖 Rouille");
  });

  it("distingue les exemplaires d'un même caractère — sinon la grille d'une royale répète sept noms", () => {
    assert.equal(playerName("bot:bip#2"), "🤖 Bip 2");
    assert.equal(playerName("bot:bip#12"), "🤖 Bip 12");
    assert.equal(playerName("bot:rouille#7"), "🤖 Rouille 7");
  });

  it("capitalise ce qui ressemble à un bot sans en être un, plutôt que d'inventer un nom", () => {
    assert.equal(playerName("bot:inconnu"), "Bot:inconnu");
    assert.equal(playerName("bot:bip#0"), "Bot:bip#0");
  });
});
