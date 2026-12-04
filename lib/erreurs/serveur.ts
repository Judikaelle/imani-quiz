import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { enregistrerErreur, type ErreurAEnregistrer, PREFIXE_SERVEUR } from "@/lib/erreurs/journal";
import { VERSION } from "@/lib/changelog";
import { alerterDiscord } from "@/lib/surveillance/alerte";

/**
 * Les pannes du serveur, consignées dans le journal du jeu.
 *
 * Le journal ne recevait que ce que les navigateurs renvoyaient. En
 * production, Next masque le message d'une erreur serveur et ne transmet
 * qu'une empreinte : la cause n'était écrite que dans le journal de
 * l'hébergeur, qu'il faut penser à aller lire — donc savoir qu'il s'est passé
 * quelque chose. Les routes sondées, elles, ne laissaient rien du tout : un
 * 500 s'y lisait comme une coupure réseau.
 *
 * Le 4 octobre, la 0.53.1 a ainsi tourné des jours sans sa migration : toute
 * page de partie tombait sur « no such column », et rien ne l'avait dit.
 * instrumentation.ts appelle désormais `consignerErreurDuServeur` pour chaque
 * erreur que Next attrape — page, route, action ou proxy.
 */

/** Une même panne, sur la même route, ne s'écrit qu'une fois par minute — par instance du serveur. */
export const ECART_DES_DOUBLONS_MS = 60_000;

/** Ce que Next transmet de la requête, et ce qu'on en garde. */
export interface RequeteEnErreur {
  path: string;
  method: string;
  headers: Record<string, string | string[] | undefined>;
}

/** Ce que Next transmet du contexte : la route telle qu'écrite dans app/, et le genre de rendu. */
export interface ContexteEnErreur {
  routePath: string;
  routeType: string;
}

const enTete = (requete: RequeteEnErreur, nom: string): string | undefined => {
  const valeur = requete.headers[nom];
  return Array.isArray(valeur) ? valeur.join("; ") : valeur;
};

/** Qui a rencontré la panne, d'après le cookie de session — sans jamais lever. */
function quiDeLaRequete(requete: RequeteEnErreur): string {
  try {
    const cookie = enTete(requete, "cookie") ?? "";
    const brut = cookie
      .split(";")
      .map((morceau) => morceau.trim())
      .find((morceau) => morceau.startsWith(`${SESSION_COOKIE_NAME}=`))
      ?.slice(SESSION_COOKIE_NAME.length + 1);
    return (brut && verifySessionToken(decodeURIComponent(brut))?.username) || "(sans session)";
  } catch {
    return "(sans session)";
  }
}

/**
 * Les messages de l'erreur et de ses causes, de la plus profonde à l'enveloppe.
 *
 * drizzle enveloppe l'erreur de la base dans « Failed query: select … params:
 * … » : la requête remplissait à elle seule ce que le journal garde, et la
 * vraie raison — « no such column » — n'était que dans `cause`. Vu en
 * reproduisant la panne du 4 octobre.
 */
function messagesDe(erreur: unknown): string[] {
  const messages: string[] = [];
  let courante: unknown = erreur;
  for (let profondeur = 0; courante !== undefined && courante !== null && profondeur < 5; profondeur++) {
    messages.push(courante instanceof Error ? courante.message : String(courante));
    courante = courante instanceof Error ? courante.cause : undefined;
  }
  return messages.reverse();
}

/**
 * Ce qu'une erreur du serveur laisse au journal ; null pour un doublon.
 *
 * Les routes sondées tournent une fois par seconde et par joueur : une royale
 * à cinquante en panne écrirait cinquante lignes par seconde, et chasserait
 * du journal, gardé à `ERREURS_GARDEES` lignes, tout ce qui précède. Une même
 * panne — même genre de rendu, même route, même cause — ne s'écrit donc
 * qu'une fois par `ECART_DES_DOUBLONS_MS`. La cause, et non l'enveloppe, dont
 * les paramètres changent d'une partie à l'autre. La ligne garde, elle,
 * l'adresse réelle de la première : c'est elle qui dit quelle partie était
 * touchée.
 *
 * `dejaVues` et `maintenant` sont passés plutôt que lus, pour que les tests
 * tiennent l'horloge.
 */
export function erreurDuServeur(
  erreur: unknown,
  requete: RequeteEnErreur,
  contexte: ContexteEnErreur,
  dejaVues: Map<string, number>,
  maintenant: number,
): ErreurAEnregistrer | null {
  const messages = messagesDe(erreur);
  // La cause d'abord : c'est elle qui dit ce qui a cassé ; l'enveloppe suit,
  // pour dire quelle requête.
  const message = messages.join(" ← ").slice(0, 500);
  const cle = `${contexte.routeType} ${contexte.routePath}|${messages[0].slice(0, 500)}`;
  const avant = dejaVues.get(cle);
  if (avant !== undefined && maintenant - avant < ECART_DES_DOUBLONS_MS) return null;
  // Une table qui ne grandit pas sans fin : on oublie ce qui a passé la minute.
  if (dejaVues.size > 200) {
    for (const [k, quand] of dejaVues) if (maintenant - quand >= ECART_DES_DOUBLONS_MS) dejaVues.delete(k);
  }
  dejaVues.set(cle, maintenant);

  const digest =
    typeof erreur === "object" && erreur !== null && "digest" in erreur ? String(erreur.digest) : undefined;
  return {
    username: quiDeLaRequete(requete),
    ou: `${PREFIXE_SERVEUR}${requete.method} ${requete.path}`.slice(0, 120),
    message,
    digest: digest?.slice(0, 120),
    pile: erreur instanceof Error ? erreur.stack?.slice(0, 2000) : undefined,
    agent: enTete(requete, "user-agent")?.slice(0, 200),
  };
}

/** Les pannes déjà écrites par cette instance du serveur, et quand. */
const dejaVues = new Map<string, number>();

/** Écrit la panne au journal du jeu, une fois par minute au plus. Ne lève jamais. */
export async function consignerErreurDuServeur(
  erreur: unknown,
  requete: RequeteEnErreur,
  contexte: ContexteEnErreur,
): Promise<void> {
  const ligne = erreurDuServeur(erreur, requete, contexte, dejaVues, Date.now());
  // enregistrerErreur ne lève pas : si c'est la base qui a lâché, le journal
  // de l'hébergeur garde la ligne que Next y a déjà écrite.
  if (!ligne) return;
  // L'alerte part même si la base ne répond plus — c'est souvent elle, la panne.
  await Promise.all([enregistrerErreur(ligne), alerterDiscord(ligne, `${ligne.ou}|${ligne.message.slice(0, 200)}`, VERSION)]);
}
