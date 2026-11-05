/**
 * Le serveur des parcours vient-il de cette copie de travail ?
 *
 * Hors de la porte, les parcours réutilisent un serveur déjà levé sur leur
 * port (`reuseExistingServer`, playwright.config.ts) : c'est ce qui évite une
 * construction à chaque essai. Mais ce port est le même pour toutes les copies
 * de travail de la machine — la principale et chaque worktree —, et Playwright
 * ne demande rien au serveur qui répond.
 *
 * Le 1er novembre 2026, des parcours lancés dans un worktree ont ainsi joué le
 * code de la copie principale : un correctif absent de l'écran, une touche
 * cassée exprès qui répondait encore, puis « Connexion perdue » en pleine
 * partie quand l'autre exécution s'est arrêtée. Rien ne l'a dit : il a fallu
 * lire les traces, et les expériences de l'enquête étaient à refaire.
 *
 * Le serveur dit donc d'où il vient (app/api/parcours/copie/route.ts), et la
 * préparation des parcours (e2e/garde-du-serveur.ts) refuse de jouer contre un
 * autre — ou contre un serveur qui ne sait pas le dire. Sous la porte, le
 * serveur est toujours le sien : la question y est posée quand même, et c'est
 * ce qui garde la route en vie.
 */

/** Où le serveur des parcours dit de quelle copie de travail il vient. */
export const ROUTE_DE_LA_COPIE = "/api/parcours/copie";

export interface ReleveDuServeur {
  /** Le statut de la route, ou null si rien n'a répondu. */
  statut: number | null;
  /** La copie que le serveur annonce, s'il en annonce une. */
  copie: string | null;
}

/**
 * @param adresse  l'adresse des parcours, `baseURL`
 * @param attendue la copie de travail dont ces parcours sont lancés
 * @returns null quand on peut jouer ; sinon ce qu'il faut dire, et quoi faire
 */
export function refusDuServeur(adresse: string, attendue: string, releve: ReleveDuServeur): string | null {
  if (releve.statut === 200 && releve.copie === attendue) return null;

  // Le serveur refusé est le plus souvent celui d'une autre copie qui joue
  // ses parcours en ce moment — le 1er novembre 2026, c'était le cas. On
  // n'arrête donc que celui qu'aucune exécution n'utilise plus.
  const quoiFaire = `Si une exécution s'en sert — une autre copie qui joue ses parcours —, attends qu'elle se termine ; sinon c'est un serveur oublié : arrête-le (\`lsof -nP -iTCP:${new URL(adresse).port} -sTCP:LISTEN\` donne son processus), puis relance.`;

  if (releve.statut === 200 && releve.copie) {
    return [
      `Le serveur des parcours sur ${adresse} vient d'une autre copie de travail :`,
      `  ${releve.copie}`,
      "alors que ces parcours sont lancés depuis :",
      `  ${attendue}`,
      "Ils joueraient son code et non celui-ci, puis perdraient la connexion quand il s'arrêtera.",
      quoiFaire,
    ].join("\n");
  }

  if (releve.statut === null) {
    return [
      `Le serveur des parcours sur ${adresse} ne répond pas à ${ROUTE_DE_LA_COPIE} : impossible de savoir de quelle copie de travail il vient.`,
      quoiFaire,
    ].join("\n");
  }

  return [
    `Le serveur des parcours sur ${adresse} ne dit pas de quelle copie de travail il vient (${ROUTE_DE_LA_COPIE} répond ${releve.statut}).`,
    "Il sert sans doute un code d'avant cette garde, ou a été levé à la main sans `E2E_COPIE` : rien ne dit qu'il sert ce code-ci.",
    // Un code d'avant la garde n'a pas la route, et son proxy renvoie donc
    // vers la connexion : le renvoi ne prouve pas que la route a reculé.
    // Mais sous la porte, où le serveur est toujours le sien, c'est la seule
    // explication — d'où la piste, au conditionnel.
    ...(releve.statut >= 300 && releve.statut < 400
      ? ["Il renvoie vers la connexion : si ce serveur est bien le tien, la route est repassée derrière elle (le `matcher` de proxy.ts)."]
      : []),
    quoiFaire,
  ].join("\n");
}
