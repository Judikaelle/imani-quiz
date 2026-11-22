/**
 * Un jeu tourne-t-il sur la machine qui pousse ?
 *
 * Les parcours Firefox se figent quand un jeu tourne à côté — mesuré les 21 et
 * 22 novembre 2026 sur les parcours Solo et debug, douze passages chaque fois :
 * 9 gels sur 12 avec Rocket League ouvert, 0 sur 12 sans, même avec 24 cœurs
 * sur 28 occupés par des boucles. Ce n'est donc pas le processeur, mais le jeu
 * lui-même — sa carte graphique, Wine, ou les deux ; le rendu logiciel de
 * Firefox n'y change rien (8 sur 12). La page cesse de répondre, `page.goto`
 * n'atteint jamais `domcontentloaded`, et la poussée tombe au bout de vingt
 * minutes sur un parcours qui n'a rien à se reprocher.
 *
 * Le hook regarde donc, avant tout le reste, et refuse tout de suite.
 *
 * `ps -eo comm=,args=` : `comm` est tronqué à quinze caractères
 * (« RocketLeague.ex »), d'où la lecture des arguments.
 */

/** Les rouages de Wine et de Proton, qui tournent avec n'importe quel jeu : ils ne le nomment pas. */
const ROUAGES_DE_WINE = new Set([
  "winedevice.exe",
  "services.exe",
  "plugplay.exe",
  "explorer.exe",
  "xalia.exe",
  "rpcss.exe",
  "svchost.exe",
  "tabtip.exe",
  "conhost.exe",
  "start.exe",
  "steam.exe",
  "wineboot.exe",
  "rundll32.exe",
]);

/** Le nom du jeu qui tourne, ou null. */
export function jeuEnCours(ps: string): string | null {
  const lignes = ps.split("\n").filter((l) => l.trim());
  // Un jeu Steam natif : Steam le lance par son « reaper ».
  for (const l of lignes) {
    const steam = /\bSteamLaunch\b.*\bAppId=(\d+)/.exec(l);
    if (steam) return `un jeu Steam (${steam[1]})`;
  }
  // Sous Wine ou Proton : l'exécutable Windows, par son nom entier.
  for (const l of lignes) {
    for (const m of l.matchAll(/([^\\/\s]+\.exe)\b/gi)) {
      if (!ROUAGES_DE_WINE.has(m[1].toLowerCase())) return m[1];
    }
  }
  if (lignes.some((l) => /^wineserver\b/.test(l.trim()))) return "un programme sous Wine";
  return null;
}

export function messageDuRefus(jeu: string): string {
  return [
    `Poussée refusée : ${jeu} tourne sur cette machine.`,
    "",
    "Les parcours Firefox se figent quand un jeu tourne à côté (9 gels sur 12",
    "avec Rocket League ouvert, 0 sans) : la poussée tomberait dans vingt minutes",
    "sur un parcours qui n'a rien à se reprocher. Fermer le jeu, puis repousser.",
    "",
    "Pour passer outre en connaissance de cause : PORTE_JEU=1 git push",
  ].join("\n");
}
