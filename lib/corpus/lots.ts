import type { QuestionDuCorpus } from "./csv";

/**
 * Les lots d'astuces : quel morceau du corpus traiter, dans quel ordre.
 *
 * Tony et Pierre écrivent les astuces chacun de leur côté (novembre 2026).
 * Pour ne jamais traiter deux fois la même question, l'ordre ne se décide
 * pas à la main : il se calcule ici depuis l'export, le même pour les deux,
 * et chacun prend un numéro de lot. « Je fais le lot 3 » suffit.
 *
 * L'ordre suit la Battle Royale : ses premiers tours ne posent que des
 * questions faciles (lib/multi/progression.ts), que TOUT LE MONDE voit ;
 * les difficiles ne voient que les survivants. Dans chaque niveau, une
 * question sans astuce passe avant une astuce trop longue, qui passe avant
 * celles déjà bonnes, qu'on ne retouche pas.
 */

/** L'astuce reste 6,4 s à l'écran (ASTUCE_MS, lib/multi/trappe.ts) : à peu près cent caractères lus. */
export const LONGUEUR_MAX_ASTUCE = 100;
export const TAILLE_DE_LOT = 250;

const RANG_DU_NIVEAU = { facile: 0, moyen: 1, expert: 2 } as const;

/** Ce qu'une question demande : une astuce, une plus courte, ou rien. */
export function besoin(q: Pick<QuestionDuCorpus, "mnemonic">): "sans-astuce" | "trop-longue" | null {
  if (!q.mnemonic?.trim()) return "sans-astuce";
  if (q.mnemonic.length > LONGUEUR_MAX_ASTUCE) return "trop-longue";
  return null;
}

/** Les questions que le jeu tire et qui demandent une astuce, dans l'ordre où les traiter. */
export function ordreDeTraitement(corpus: readonly QuestionDuCorpus[]): QuestionDuCorpus[] {
  const rangDuBesoin = (q: QuestionDuCorpus) => (besoin(q) === "sans-astuce" ? 0 : 1);
  return corpus
    .filter((q) => q.mode === "qcm" && q.types.some((t) => t.startsWith("cg-")) && besoin(q) !== null)
    .sort(
      (a, b) =>
        (a.niveau ? RANG_DU_NIVEAU[a.niveau] : 3) - (b.niveau ? RANG_DU_NIVEAU[b.niveau] : 3) ||
        rangDuBesoin(a) - rangDuBesoin(b) ||
        a.id.localeCompare(b.id),
    );
}

/** Le lot n° `numero` (à partir de 1). Vide au-delà du dernier. */
export function lot(corpus: readonly QuestionDuCorpus[], numero: number, taille = TAILLE_DE_LOT): QuestionDuCorpus[] {
  if (!Number.isInteger(numero) || numero < 1) throw new Error(`Numéro de lot invalide : ${numero}`);
  return ordreDeTraitement(corpus).slice((numero - 1) * taille, numero * taille);
}

/**
 * L'explication s'affiche avant l'astuce, à la révélation. Sa limite est celle
 * du formulaire de Debug › Corpus (lib/debug/retouche-regles.ts) : au-delà,
 * la retouche serait refusée côté serveur.
 */
export const LONGUEUR_MAX_INFORMATION = 1200;

/** Ce qu'on rend pour une question d'un lot. */
export interface AstuceRendue {
  id: string;
  /**
   * Une phrase, cent caractères au plus, qui accroche la réponse à quelque
   * chose de mémorable — ou **vide**, et alors `sansAstuce` dit pourquoi.
   *
   * LE VIDE EST PERMIS DEPUIS LE 13 NOVEMBRE 2026, décidé par Pierre. La
   * règle d'origine était « chaque question jouée doit avoir une astuce », et
   * elle produisait, pour les questions qui n'ont aucun moyen mnémotechnique
   * — une date sans prise, un nom propre quelconque —, des phrases qui
   * reformulaient la réponse sans aider à la retenir. Une astuce inutile coûte
   * 6,4 s de lecture à chaque joueur et occupe la place d'une vraie.
   */
  astuce: string;
  /** Pourquoi aucune astuce n'est pertinente — obligatoire si `astuce` est vide. */
  sansAstuce?: string;
  /**
   * Une explication réécrite, quand celle du corpus est vide, fausse ou si
   * faible qu'elle n'apprend rien (« C'est le drapeau Australie (Océanie). »).
   * Absente si on n'y touche pas : on ne rejuge pas un texte qui fait son
   * travail.
   */
  information?: string;
  /** Ce qui n'allait pas dans l'ancienne — obligatoire avec `information`. */
  pourquoiInformation?: string;
  /** Un dessin expliquerait-il la réponse ? */
  dessin: "utile" | "possible" | "non";
  /** Ce qu'il montrerait, en une phrase — obligatoire si le dessin est utile. */
  idee?: string;
  /** Un fait de l'astuce qu'on n'a pas pu vérifier sûrement. */
  aVerifier?: string;
  /**
   * Un doute que seule une personne tranche : une astuce qu'on n'est pas sûr
   * de trouver utile, une explication dont on se demande si elle dit vrai.
   * Pierre passe dessus — c'est la condition qu'il a posée pour que ce travail
   * se fasse avec des agents.
   */
  pourPierre?: string;
  /**
   * L'avis d'une vérification faite après coup sur une entrée signalée : ce
   * qu'elle conseille, pourquoi, contre quelles sources. Debug › Astuces le
   * montre avec un bouton pour le suivre — mais c'est toujours une personne
   * qui tranche, comme Pierre l'a demandé.
   */
  avis?: AvisVerifie;
}

export interface AvisVerifie {
  decision: "gardee" | "corrigee" | "ecartee";
  /** Pour « corrigée » : l'astuce conseillée ; vide, pas d'astuce. */
  astuce?: string;
  /** Pour « corrigée » : l'information conseillée, si elle change. */
  information?: string;
  pourquoi: string;
  /** Deux adresses différentes, sauf pour écarter. */
  sources: string[];
  par: string;
  /** AAAA-MM-JJ. */
  le: string;
  /**
   * L'anglais de ce que l'avis fait écrire, s'il est suivi : l'astuce et
   * l'information du lot quand il garde, les siennes quand il corrige. Le
   * script d'application l'écrit avec le français — sans lui, la partie en
   * anglais gardait l'astuce que l'avis venait de remplacer.
   */
  anglais?: { astuce?: string; information?: string };
}

/** Ce que suivre l'avis fait écrire en français — `null` s'il écarte, ou s'il n'y en a pas. */
export function conseilDe(entree: AstuceRendue): { astuce: string; information: string } | null {
  const a = entree.avis;
  if (!a || a.decision === "ecartee") return null;
  if (a.decision === "corrigee") return { astuce: a.astuce?.trim() ?? "", information: a.information?.trim() ?? "" };
  return { astuce: entree.astuce.trim(), information: entree.information?.trim() ?? "" };
}

/** Ce qui manque à l'anglais d'un avis, une phrase chacun ; vide s'il est bon. */
export function defautsDeLAnglais(entree: AstuceRendue): string[] {
  const conseil = conseilDe(entree);
  if (!conseil) return [];
  const en = { astuce: entree.avis?.anglais?.astuce?.trim() ?? "", information: entree.avis?.anglais?.information?.trim() ?? "" };
  const d: string[] = [];
  if (conseil.astuce && !en.astuce) d.push("astuce conseillée sans son anglais");
  if (conseil.information && !en.information) d.push("information conseillée sans son anglais");
  if (en.astuce.length > LONGUEUR_MAX_ASTUCE) d.push(`astuce anglaise de ${en.astuce.length} caractères, ${LONGUEUR_MAX_ASTUCE} au plus`);
  if (en.information.length > LONGUEUR_MAX_INFORMATION) d.push(`information anglaise de ${en.information.length} caractères, ${LONGUEUR_MAX_INFORMATION} au plus`);
  return d;
}

/** Ce qui ne va pas dans un avis, une phrase chacun ; vide s'il est bon. */
export function defautsDeLAvis(avis: AvisVerifie): string[] {
  const d: string[] = [];
  if (!["gardee", "corrigee", "ecartee"].includes(avis.decision)) d.push(`décision « ${avis.decision} » inconnue`);
  if (!avis.pourquoi?.trim()) d.push("l'avis ne dit pas pourquoi");
  // Debug › Astuces lit `sources.length` : un avis sans tableau y faisait tomber la page entière.
  if (!Array.isArray(avis.sources)) d.push("sources absentes (une liste, vide pour une écartée)");
  if (avis.decision !== "ecartee" && new Set((avis.sources ?? []).filter((s) => /^https?:\/\//.test(s))).size < 2)
    d.push("il faut deux sources différentes pour garder ou corriger");
  if (avis.decision === "corrigee" && avis.astuce === undefined) d.push("corrigée sans astuce conseillée (vide : pas d'astuce)");
  const a = avis.astuce?.trim() ?? "";
  if (a.length > LONGUEUR_MAX_ASTUCE) d.push(`astuce conseillée de ${a.length} caractères, ${LONGUEUR_MAX_ASTUCE} au plus`);
  if ((avis.information?.trim().length ?? 0) > LONGUEUR_MAX_INFORMATION)
    d.push(`information conseillée de ${avis.information!.trim().length} caractères, ${LONGUEUR_MAX_INFORMATION} au plus`);
  if (!avis.par?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(avis.le ?? "")) d.push("l'avis ne dit pas qui l'a donné, ni quand");
  return d;
}

/** Les défauts d'un lot rendu, une phrase chacun ; vide s'il est bon. */
export function verifierLot(rendues: readonly AstuceRendue[], attendues: readonly QuestionDuCorpus[]): string[] {
  const defauts: string[] = [];
  const parId = new Map(attendues.map((q) => [q.id, q]));
  const vues = new Set<string>();
  for (const r of rendues) {
    const q = parId.get(r.id);
    const nom = `${r.id.slice(0, 8)}`;
    if (!q) defauts.push(`${nom} : n'est pas dans ce lot.`);
    if (vues.has(r.id)) defauts.push(`${nom} : rendue deux fois.`);
    vues.add(r.id);
    const a = r.astuce?.trim() ?? "";
    // Une astuce vide est permise, mais jamais en silence : sans raison
    // écrite, on ne distingue pas « rien ne s'y prête » d'un oubli.
    if (!a && !r.sansAstuce?.trim()) defauts.push(`${nom} : astuce vide sans raison (sansAstuce).`);
    if (a && r.sansAstuce?.trim()) defauts.push(`${nom} : une astuce ET une raison de ne pas en avoir.`);
    if (a.length > LONGUEUR_MAX_ASTUCE) defauts.push(`${nom} : astuce de ${a.length} caractères, ${LONGUEUR_MAX_ASTUCE} au plus.`);
    const info = r.information?.trim() ?? "";
    if (info && !r.pourquoiInformation?.trim()) defauts.push(`${nom} : information réécrite sans dire ce qui n'allait pas.`);
    if (info.length > LONGUEUR_MAX_INFORMATION)
      defauts.push(`${nom} : information de ${info.length} caractères, ${LONGUEUR_MAX_INFORMATION} au plus.`);
    if (!["utile", "possible", "non"].includes(r.dessin)) defauts.push(`${nom} : dessin « ${r.dessin} » inconnu.`);
    if (r.dessin === "utile" && !r.idee?.trim()) defauts.push(`${nom} : dessin utile sans idée.`);
    if (r.avis) for (const x of defautsDeLAvis(r.avis)) defauts.push(`${nom} : avis — ${x}.`);
    for (const x of defautsDeLAnglais(r)) defauts.push(`${nom} : avis — ${x}.`);
    if (q && q.mnemonic && a === q.mnemonic.trim()) defauts.push(`${nom} : astuce inchangée alors qu'elle était trop longue.`);
  }
  for (const q of attendues) if (!vues.has(q.id)) defauts.push(`${q.id.slice(0, 8)} : manquante.`);
  return defauts;
}
