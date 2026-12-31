/**
 * L'explication d'une question, ramenée à ce qu'on peut lire en trois secondes.
 *
 * Le corpus vient de Hyphe, où l'explication est un texte d'étude : elle cite
 * sa source, souvent par une adresse Wikipédia complète. C'est ce qu'il faut
 * sur l'écran « Mes erreurs », où l'on vient vérifier ; ce n'est pas ce qu'il
 * faut au projecteur, où l'on passe deux secondes et où une URL de cent
 * vingt caractères déborde de sa carte — une adresse n'a aucune coupure où
 * revenir à la ligne, elle sort du cadre plutôt que de s'y plier.
 *
 * On coupe donc à la source, on retire ce qui traînerait d'adresses, et on
 * s'arrête à un mot entier.
 */

/** Les façons dont le corpus annonce sa source. */
const MARQUEURS = [
  // La parenthèse ou le tiret qui l'introduisent sont avalés avec elle : les
  // laisser derrière refermait un texte sur un « ( » solitaire.
  /\s*[([]?\s*[—–-]?\s*(?:sources?|fuentes?)\s*:[\s\S]*$/i,
  /\s*\bd'après\s+wikip[ée]dia\b[\s\S]*$/i,
];

/** Une adresse laissée seule dans le texte, sans marqueur pour l'annoncer. */
const ADRESSE = /\bhttps?:\/\/\S+/gi;

/** Le texte sans sa source : marqueur, adresse, et la ponctuation restée en l'air. */
function sansLaSource(texte: string): string {
  let net = texte;
  for (const marqueur of MARQUEURS) net = net.replace(marqueur, "");
  net = net.replace(ADRESSE, "").replace(/\s+/g, " ").trim();
  // Une ponctuation qui pendait avant la source n'a plus rien à ponctuer.
  return net.replace(/[\s,;:—–-]+$/, "");
}

/** Une source citée, telle qu'on peut l'offrir à lire. */
export interface SourceCitee {
  url: string;
  /** Le nom du site, à afficher à la place de l'adresse. */
  libelle: string;
}

/**
 * D'où vient le nom qu'on affiche : le site, pas son adresse.
 *
 * Une URL de Wikipédia fait cent vingt caractères et ne se lit pas ; le mot
 * « Wikipédia », si. Le nom se déduit du domaine plutôt que d'une liste à
 * tenir à jour — le corpus cite ce qu'il veut, et une liste manquerait
 * toujours le prochain site.
 */
function libelleDuSite(url: string): string | null {
  let hote: string;
  try {
    hote = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null; // pas une adresse : on ne propose pas un lien mort
  }
  if (/(^|\.)wikipedia\.org$/i.test(hote)) return "Wikipédia";
  const nom = hote.split(".").at(-2) ?? hote;
  return nom.charAt(0).toUpperCase() + nom.slice(1);
}

/**
 * L'explication d'un côté, sa source de l'autre.
 *
 * Sur « Mes erreurs » on vient vérifier, donc la source a sa place — mais
 * collée en toutes lettres au bout du texte elle ne se lit pas, ne se clique
 * pas, et pousse la carte hors de l'écran. Détachée, elle devient un mot sur
 * lequel appuyer.
 */
export function detacherSource(texte: string | null | undefined): { texte: string; source: SourceCitee | null } {
  if (!texte) return { texte: "", source: null };
  const premiere = texte.match(ADRESSE)?.[0];
  // La ponctuation qui referme la phrase n'appartient pas à l'adresse : une
  // parenthèse ou un point collés au bout donnent un lien qui ne mène nulle
  // part.
  const url = premiere?.replace(/[).,;:»\]]+$/, "");
  const libelle = url ? libelleDuSite(url) : null;
  return {
    texte: sansLaSource(texte),
    source: url && libelle ? { url, libelle } : null,
  };
}

/**
 * L'explication raccourcie, ET sa source.
 *
 * L'Entraînement coupait l'explication à 400 caractères par `explicationCourte`,
 * qui jette la source avec l'adresse : on y révise, et on ne pouvait pas aller
 * vérifier ce qu'on venait d'apprendre. La coupe porte sur le texte seul ; la
 * source, elle, se détache d'abord et survit à la coupe.
 */
export function explicationSourcee(
  texte: string | null | undefined,
  maxCaracteres?: number,
): { texte: string; source: SourceCitee | null } {
  const { texte: corps, source } = detacherSource(texte);
  return { texte: maxCaracteres === undefined ? corps : explicationCourte(texte, maxCaracteres), source };
}

/**
 * L'explication et TOUTES ses sources — les pages publiques des questions
 * (lib/seo/questions.ts) les montrent chacune, là où le jeu n'en offre qu'une.
 */
export function detacherLesSources(texte: string | null | undefined): { texte: string; sources: SourceCitee[] } {
  if (!texte) return { texte: "", sources: [] };
  const urls = [...new Set((texte.match(ADRESSE) ?? []).map((u) => u.replace(/[).,;:»\]]+$/, "")))];
  return {
    texte: sansLaSource(texte),
    sources: urls.flatMap((url) => {
      const libelle = libelleDuSite(url);
      return libelle ? [{ url, libelle }] : [];
    }),
  };
}

/**
 * Ce qui, devant un point, n'achève pas la phrase : une initiale (« J. R. R.
 * Tolkien ») ou une abréviation courante (« av. », « env. »). « J.-C. » n'en
 * est pas : une date s'y achève presque toujours, et la phrase avec elle.
 */
const ABREVIATIONS = new Set(["av", "apr", "env", "cf", "M", "Mme", "Mlle", "Dr", "St", "Ste", "vol", "p", "éd", "art", "fig", "no", "n°"]);

/** Les phrases d'un texte, chacune avec sa ponctuation finale. */
function phrasesDe(texte: string): string[] {
  const phrases: string[] = [];
  let debut = 0;
  for (const fin of texte.matchAll(/[.!?…]+\s+(?=[«"“A-ZÀ-ÖØ-Þ0-9])/gu)) {
    const avant = texte.slice(debut, fin.index);
    const mot = /(\S+)$/.exec(avant)?.[1] ?? "";
    if (fin[0].startsWith(".") && (/^[A-ZÀ-ÖØ-Þ]$/u.test(mot) || ABREVIATIONS.has(mot))) continue;
    const coupe = fin.index + fin[0].trimEnd().length;
    phrases.push(texte.slice(debut, coupe).trim());
    debut = fin.index + fin[0].length;
  }
  const reste = texte.slice(debut).trim();
  if (reste) phrases.push(reste);
  return phrases;
}

/**
 * L'explication en phrases entières, sans « … » : les premières phrases qui
 * tiennent dans `maxCaracteres`. Quand la première est déjà trop longue, ce
 * qu'elle dit avant son point-virgule, qui fait une phrase à lui seul. Rien
 * sinon.
 *
 * C'est le « Le savais-tu ? » de la trappe de royale : deux lignes de bulle au
 * plus, et plus de « … » à la fin (Pierre, 27 octobre 2026). Une phrase coupée
 * ne dit pas ce qu'elle allait dire, et les points de suspension le
 * signalaient trop tard ; mieux vaut se taire et laisser parler l'astuce.
 */
export function explicationEnPhrases(texte: string | null | undefined, maxCaracteres: number): string {
  if (!texte) return "";
  const phrases = phrasesDe(sansLaSource(texte));
  let garde = "";
  for (const phrase of phrases) {
    const suite = garde ? `${garde} ${phrase}` : phrase;
    if (suite.length > maxCaracteres) break;
    garde = suite;
  }
  if (garde) return garde;
  const premiere = phrases[0] ?? "";
  const avantLePointVirgule = premiere.split(/\s;\s/)[0];
  if (avantLePointVirgule !== premiere && avantLePointVirgule.length >= 30 && avantLePointVirgule.length < maxCaracteres) {
    return `${avantLePointVirgule.replace(/[\s,:—–-]+$/, "")}.`;
  }
  return "";
}

export function explicationCourte(texte: string | null | undefined, maxCaracteres = 220): string {
  if (!texte) return "";
  const court = sansLaSource(texte);

  if (court.length <= maxCaracteres) return court;
  // Coupe au dernier mot entier, plutôt qu'au milieu d'un mot.
  const tronque = court.slice(0, maxCaracteres);
  const espace = tronque.lastIndexOf(" ");
  return `${(espace > maxCaracteres * 0.6 ? tronque.slice(0, espace) : tronque).replace(/[\s,;:.—–-]+$/, "")}…`;
}

/** Ce que le reveal du Multijoueur a la place de montrer : trois lignes, à côté du bouton. */
const EXPLICATION_AU_REVEAL = 240;

/**
 * De quoi retenir la bonne réponse, au reveal du Multijoueur : l'explication
 * sans sa source, en phrases entières si elles tiennent, et l'astuce. Rien si
 * la question n'a ni l'une ni l'autre.
 *
 * Une question signalée garde son explication pour elle, comme dans la trappe
 * de la Battle Royale (`motDeLaFin`, lib/multi/trappe.ts).
 */
export function aRetenir(q: { explanation: string | null; mnemonic: string | null; factCheck?: string | null }): { explication: string; astuce: string } | null {
  const explication =
    q.factCheck === "flagged" ? "" : explicationEnPhrases(q.explanation, EXPLICATION_AU_REVEAL) || explicationCourte(q.explanation, EXPLICATION_AU_REVEAL);
  const astuce = q.mnemonic?.trim() ?? "";
  return explication || astuce ? { explication, astuce } : null;
}
