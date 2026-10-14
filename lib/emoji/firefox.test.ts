import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DECORS } from "@/lib/apparence";
import { playerName } from "@/lib/duel/display";
import { CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { THEME_ICONS } from "@/lib/quiz/theme-icons";
import { absentsDeFirefox } from "./firefox";

/**
 * Les emojis du jeu sont ceux de Firefox (Tony, 14 octobre 2026). Un emoji que
 * la police ne connaît pas retomberait sur celui du système, d'un autre style :
 * ces tests disent lesquels, là où le jeu en montre.
 */
describe("les emojis de Firefox", () => {
  const sansAbsent = (ou: string, textes: string[]) => {
    const absents = textes.flatMap((t) => absentsDeFirefox(t));
    assert.deepEqual([...new Set(absents)], [], `${ou} : ${absents.join(" ")} n'existent pas chez Firefox`);
  };

  it("les certitudes", () => sansAbsent("les certitudes", CONFIDENCE_OPTIONS.map((o) => o.emoji)));
  it("les matières", () => sansAbsent("les matières", Object.values(THEME_ICONS)));
  it("les décors d'Apparence", () => sansAbsent("les décors", DECORS.flatMap((d) => [d.embleme ?? "", ...d.semis])));
  it("le nom des bots", () => sansAbsent("les bots", [playerName("bot"), playerName("bot:bip"), playerName("bot:bip#2")]));

  it("la police est déclarée, servie, et passe avant les emojis du système", () => {
    const css = readFileSync("app/globals.css", "utf8");
    assert.match(css, /@font-face\s*{[^}]*font-family:\s*"Firefox Emoji"[^}]*url\("\/fonts\/firefox-emoji\.woff2"\)/);
    assert.ok(existsSync("public/fonts/firefox-emoji.woff2"), "la police n'est pas dans public/fonts");
    // En tête de la pile du corps, et de chaque titre en police d'affichage.
    assert.match(css, /body\s*{[^}]*font-family:\s*"Firefox Emoji", var\(--font-sans\)/);
    assert.doesNotMatch(css, /font-family:\s*var\(--font-display\)/, "un titre ne prend pas les emojis de Firefox");
  });
});
