/**
 * Les règles d'un signalement de question — pures, sans base.
 *
 * Le parcours est en deux temps, et c'est voulu : pendant la partie, un seul
 * geste, qui ne demande rien — on a une question à jouer, pas un formulaire à
 * remplir. La raison s'écrit à la fin, sur l'écran de fin, quand plus rien ne
 * presse.
 *
 * Et elle est exigée (décision de Pierre, 11 décembre 2026) : un signalement
 * sans raison d'au moins RAISON_MIN caractères n'arrive pas à l'équipe — le
 * drapeau levé en partie n'est qu'un brouillon tant qu'on n'a pas dit pourquoi.
 */

/** Le duel en était, jusqu'à son retrait le 4 octobre 2026 : ses signalements restent en base. */
export const MODES_DE_SIGNALEMENT = ["multi", "royale", "solo"] as const;
export type ModeDeSignalement = (typeof MODES_DE_SIGNALEMENT)[number];

export const estModeDeSignalement = (v: unknown): v is ModeDeSignalement =>
  typeof v === "string" && (MODES_DE_SIGNALEMENT as readonly string[]).includes(v);

/** Assez pour trois phrases et une source ; au-delà, c'est un courrier. */
export const RAISON_MAX = 500;

/** Le moins qu'on accepte pour dire pourquoi : un motif en un clic suffit, « nul » non. */
export const RAISON_MIN = 10;

/**
 * Le plafond d'une journée, par personne. Une soirée de parties en produit
 * quelques-uns ; au-delà, ce n'est plus un signalement, c'est un script.
 */
export const SIGNALEMENTS_PAR_JOUR = 50;

/** Un identifiant de partie ou de question : court, et rien d'autre qu'une chaîne. */
const IDENTIFIANT_MAX = 128;
export const estIdentifiant = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= IDENTIFIANT_MAX;

/**
 * La raison telle qu'on la garde : sans blancs autour, bornée — et trop
 * courte ramenée à rien : elle redevient « pas encore dite », pas une
 * chaîne qu'on prendrait pour une réponse.
 */
export function normaliserRaison(brute: unknown): string | null {
  if (typeof brute !== "string") return null;
  const propre = brute.replace(/\s+/g, " ").trim().slice(0, RAISON_MAX);
  return propre.length < RAISON_MIN ? null : propre;
}

/**
 * Les motifs qu'on propose en un clic, au-dessus du champ libre — des codes,
 * que l'écran met en phrase (`signalement.motifs`). C'est la phrase choisie,
 * dans la langue de qui joue, qui entre dans la raison : ce qui se range en
 * base reste le texte tapé, comme avant.
 *
 * Ils ne remplacent pas la phrase — « la réponse est fausse » n'aide personne
 * sans dire laquelle est juste — mais ils la commencent, et c'est souvent ce
 * qui manque pour l'écrire.
 */
export const MOTIFS = [
  "fausse",
  "ambigue",
  "faute",
  "plusieurs",
  // Une question peut être juste et blesser quand même : ça se signale aussi.
  "blessant",
] as const;
export type Motif = (typeof MOTIFS)[number];

/** Ajoute un motif en tête de la raison, sans le doubler s'il y est déjà. */
export function avecMotif(raison: string, motif: string): string {
  if (raison.includes(motif)) return raison;
  const reste = raison.trim();
  return reste ? `${motif}. ${reste}` : `${motif}. `;
}

/**
 * Le dépôt où ouvrir un ticket depuis le mode debug.
 *
 * Privé pour l'instant : le lien ne s'ouvre que pour qui y a accès, ce qui
 * est exactement le public du mode debug. Les questions, elles, se corrigent
 * dans Hyphe ; le ticket sert à ne pas perdre le fil.
 */
export const DEPOT_DES_TICKETS = "https://github.com/Judikaelle/tricky-quiz";

/**
 * Un ticket GitHub pré-rempli, sans jeton ni appel serveur.
 *
 * Passer par l'API aurait demandé un jeton rangé chez l'hébergeur, et publié
 * d'office le texte des joueurs. Ici rien ne part tant qu'une personne de
 * l'équipe n'a pas relu et cliqué « Submit » : le lien ne fait que préparer
 * le formulaire.
 */
export function lienDeTicket(q: {
  enonce: string;
  reponse: string;
  questionId: string;
  /** Les raisons seules, sans les noms : le ticket peut finir lu par d'autres que l'équipe. */
  raisons: (string | null)[];
}): string {
  const titre = `Question signalée : ${q.enonce.length > 80 ? `${q.enonce.slice(0, 79)}…` : q.enonce}`;
  const corps = [
    `**Question** : ${q.enonce}`,
    `**Réponse attendue** : ${q.reponse}`,
    `**Identifiant** : \`${q.questionId}\``,
    "",
    "**Ce qui a été signalé** :",
    ...q.raisons.map((r) => `- ${r ?? "_(sans raison)_"}`),
    "",
    "_Ouvert depuis l'onglet Signalements du mode debug._",
  ].join("\n");
  const params = new URLSearchParams({ title: titre, body: corps });
  return `${DEPOT_DES_TICKETS}/issues/new?${params.toString()}`;
}
