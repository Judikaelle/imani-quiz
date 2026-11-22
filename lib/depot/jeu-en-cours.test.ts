import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { jeuEnCours, messageDuRefus } from "./jeu-en-cours";

/**
 * Lignes de `ps -eo comm=,args=`, Rocket League ouvert. Les noms de processus
 * sont ceux relevés sur la machine de Pierre le 21 novembre 2026 — `comm` y
 * est tronqué à quinze caractères, « RocketLeague.ex » ; les arguments sont
 * reconstruits, à la manière de Proton.
 */
const AVEC_ROCKET_LEAGUE = [
  "RocketLeague.ex Z:\\home\\bazzite\\.local\\share\\Steam\\steamapps\\common\\rocketleague\\Binaries\\Win64\\RocketLeague.exe",
  "wineserver      /home/bazzite/.local/share/Steam/steamapps/common/Proton 9.0/files/bin/wineserver",
  "winedevice.exe  C:\\windows\\system32\\winedevice.exe",
  "xalia.exe       C:\\windows\\system32\\xalia.exe",
  "steam           /home/bazzite/.local/share/Steam/ubuntu12_32/steam",
  "steamwebhelper  ./steamwebhelper -lang=fr",
].join("\n");

/** Le bureau de tous les jours : Steam ouvert, sans jeu. */
const SANS_JEU = [
  "steam           /home/bazzite/.local/share/Steam/ubuntu12_32/steam",
  "steamwebhelper  ./steamwebhelper -lang=fr",
  "kwin_wayland    /usr/bin/kwin_wayland",
  "Discord         /opt/discord/Discord",
  "node            node /home/bazzite/developer/tricky-quiz/node_modules/.bin/next start",
].join("\n");

describe("le jeu en cours", () => {
  it("reconnaît Rocket League sous Proton, par son nom entier", () => {
    assert.equal(jeuEnCours(AVEC_ROCKET_LEAGUE), "RocketLeague.exe");
  });

  it("ne prend pas Steam ouvert pour un jeu", () => {
    assert.equal(jeuEnCours(SANS_JEU), null);
  });

  it("à défaut d'un exécutable reconnaissable, voit Wine qui tourne", () => {
    assert.equal(jeuEnCours("wineserver      /usr/bin/wineserver\nwinedevice.exe  C:\\windows\\system32\\winedevice.exe"), "un programme sous Wine");
  });

  it("voit un jeu Steam natif, lancé par Steam", () => {
    assert.equal(
      jeuEnCours("reaper          /home/b/.local/share/Steam/ubuntu12_32/reaper SteamLaunch AppId=252950 -- ./RocketLeague"),
      "un jeu Steam (252950)",
    );
  });

  it("dit pourquoi, et comment passer outre", () => {
    const m = messageDuRefus("RocketLeague.exe");
    assert.match(m, /RocketLeague\.exe/);
    assert.match(m, /Firefox/);
    assert.match(m, /PORTE_JEU=1 git push/);
  });
});
