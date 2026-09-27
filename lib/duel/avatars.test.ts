import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SETTINGS_KEYS } from "@/lib/settings";
import { AVATAR_KEY, AVATARS, avatarEmoji, avatarLabel, BOT_AVATAR, isAvatarId } from "./avatars";

describe("la liste des figures", () => {
  it("propose cinquante figures", () => {
    // Ne peut rougir que si on oublie de changer ce chiffre en même temps que
    // la liste : le vrai filet est le test suivant, sur les doublons.
    assert.equal(AVATARS.length, 50);
  });

  it("n'a ni identifiant ni emoji en double", () => {
    // Deux joueurs doivent toujours pouvoir se distinguer d'un coup d'œil.
    assert.equal(new Set(AVATARS.map((a) => a.id)).size, AVATARS.length, "identifiants en double");
    assert.equal(new Set(AVATARS.map((a) => a.emoji)).size, AVATARS.length, "emojis en double");
  });

  it("donne une figure au bot qui existe bien dans la liste", () => {
    assert.equal(isAvatarId(BOT_AVATAR), true);
  });

  it("partage sa clé de stockage avec les réglages", () => {
    // Le salon lit AVATAR_KEY, l'écran Options écrit SETTINGS_KEYS.avatar :
    // deux littéraux identiques finiraient par diverger sans ce garde-fou.
    assert.equal(SETTINGS_KEYS.avatar, AVATAR_KEY);
  });
});

describe("isAvatarId", () => {
  it("accepte les identifiants de la liste", () => {
    for (const a of AVATARS) assert.equal(isAvatarId(a.id), true, a.id);
  });

  it("refuse tout le reste", () => {
    for (const valeur of ["dragon", "", "RENARD", null, undefined, 7, {}]) {
      assert.equal(isAvatarId(valeur), false, JSON.stringify(valeur));
    }
  });
});

describe("le repli", () => {
  it("rend un masque et un libellé pour une figure absente", () => {
    // Un duel joué avant l'existence des figures n'en a aucune en base : son
    // rejeu doit rester lisible plutôt que d'afficher un trou.
    assert.equal(avatarEmoji(null), "🎭");
    assert.equal(avatarEmoji("inconnu"), "🎭");
    assert.equal(avatarLabel(null), "Sans figure");
  });

  it("rend l'emoji attendu pour une figure connue", () => {
    assert.equal(avatarEmoji("renard"), "🦊");
    assert.equal(avatarLabel("poulpe"), "Poulpe");
  });
});
