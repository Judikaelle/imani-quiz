import { histoireDe, mouvementsDe, type QuestionAuProjecteur } from "@/lib/multi/reveal";
import type { Rarete } from "@/lib/reveal/rarete";

/**
 * L'album d'autocollants : les dix que le projecteur colle, chacun en quatre
 * raretés — quarante cases à remplir.
 *
 * Pierre, le 30 octobre 2026 : un album dans l'Historique, puis des succès
 * par-dessus. Les autocollants ne vivaient que le temps d'une partie ; ils se
 * gardent désormais, et se comptent.
 *
 * Le projecteur décide de chaque autocollant sans hasard, à partir des
 * réponses (lib/multi/reveal.ts) : l'album rejoue chaque partie une fois, à
 * partir de ce que la base a gardé, et enregistre ce qu'elle a donné
 * (lib/album/lire.ts). Il s'est donc rempli d'un coup de toutes les parties
 * d'avant, et il ne peut pas montrer autre chose que ce qu'on a vu.
 *
 * Pur : ce fichier ne lit rien, il compte.
 */

export type Famille = "exploit" | "ensemble" | "gaffe";

export interface EntreeDuCatalogue {
  titre: string;
  /** La légende qu'il porte dans l'album — au projecteur, elle dit parfois le détail (« +3 places »). */
  sous: string;
  famille: Famille;
  /** Comment l'avoir, pour une case encore vide. */
  comment: string;
}

/** Dans l'ordre de l'album : les exploits, ce qui arrive à toute la table, les gaffes. */
export const CATALOGUE: readonly EntreeDuCatalogue[] = [
  { titre: "Envers et contre tous", sous: "La seule bonne réponse", famille: "exploit", comment: "Être la seule personne à trouver, quand on est trois ou plus à table." },
  { titre: "Éclair", sous: "La plus vive des bonnes réponses", famille: "exploit", comment: "Prendre le point de vitesse : la plus rapide des bonnes réponses." },
  { titre: "Joli coup", sous: "Le meilleur score de la question", famille: "exploit", comment: "Marquer le plus sur une question où rien d'autre ne s'est passé." },
  { titre: "Nouveau leader", sous: "La tête change de mains", famille: "exploit", comment: "Prendre seul la tête du classement." },
  { titre: "Remontada", sous: "Deux places d'un coup", famille: "exploit", comment: "Gagner deux places ou plus au classement sur une seule question." },
  { titre: "Carton plein", sous: "Tout le monde a bon", famille: "ensemble", comment: "Toute la table trouve, à deux ou plus." },
  { titre: "Hécatombe", sous: "Personne ne l'a eue", famille: "ensemble", comment: "Personne à table ne trouve." },
  { titre: "Le troupeau", sous: "Au même endroit, à tort", famille: "ensemble", comment: "Se tromper avec la majorité, sur la même mauvaise réponse." },
  { titre: "Pari perdu", sous: "Tout misé, et raté", famille: "gaffe", comment: "Se tromper en ayant annoncé « J'y crois » ou « Les yeux fermés »." },
  { titre: "Dégringolade", sous: "Deux places d'un coup", famille: "gaffe", comment: "Perdre deux places ou plus au classement sur une seule question." },
];

/** Du bronze au shiny — l'ordre des pastilles d'une case. */
export const RARETES_DE_L_ALBUM: readonly Rarete[] = ["commune", "foil", "holo", "legendaire"];

export const CAPACITE_DE_L_ALBUM = CATALOGUE.length * RARETES_DE_L_ALBUM.length;

export interface AutocollantGagne {
  titre: string;
  rarete: Rarete;
  partieId: string;
  questionId: string;
  /** En millisecondes : le début de la partie. */
  quand: number;
  /** La matière de la partie, à la convention de la colonne. */
  theme: string | null;
}

/**
 * Ce qu'une partie a donné à une personne : chaque autocollant que le
 * projecteur lui a collé — vedette, mouvement du classement — et ceux qu'il a
 * collés à toute la table, sur l'énoncé ou sur la tuile du troupeau. Les
 * mêmes fonctions que le projecteur, avec la même table et les mêmes partis.
 *
 * Un autocollant de toute la table — Carton plein, Hécatombe — revient à qui
 * a répondu ; Le troupeau, à chaque personne de la majorité.
 */
export function autocollantsDeLaPartie(
  recap: readonly QuestionAuProjecteur[],
  joueurs: string[],
  partis: string[],
  pour: string,
): { titre: string; rarete: Rarete; questionId: string }[] {
  const gagnes: { titre: string; rarete: Rarete; questionId: string }[] = [];
  recap.forEach((q, i) => {
    const h = histoireDe(q, joueurs, partis);
    const sienne = q.reponses[pour];
    const prendre = (a: { titre: string; rarete: Rarete }) => gagnes.push({ titre: a.titre, rarete: a.rarete, questionId: q.questionId });
    if (h.surEnonce && sienne) prendre(h.surEnonce);
    if (h.troupeau && sienne && !sienne.correct && sienne.choice === h.troupeau.choice) prendre(h.troupeau.sticker);
    for (const v of h.vedettes) if (v.username === pour) prendre(v.sticker);
    const m = mouvementsDe(i > 0 ? recap[i - 1].cumul : null, q.cumul, joueurs, q.questionId, partis);
    if (m.sticker?.username === pour) prendre(m.sticker);
  });
  return gagnes;
}

export interface CaseDeLAlbum {
  entree: EntreeDuCatalogue;
  /** Le nombre d'exemplaires, par rareté. */
  parRarete: Record<Rarete, number>;
  total: number;
  /** La plus rare qu'on ait — celle que la case montre. */
  plusRare: Rarete | null;
  premiere: AutocollantGagne | null;
  derniere: AutocollantGagne | null;
  /** La matière où il tombe le plus souvent, quand ce n'est pas « toutes ». */
  matiere: { theme: string; fois: number } | null;
}

export interface Album {
  cases: CaseDeLAlbum[];
  /** Les cases remplies — un autocollant dans une rareté —, sur `CAPACITE_DE_L_ALBUM`. */
  remplies: number;
  /** Combien d'autocollants on a dans chaque rareté, au moins une fois. */
  parRarete: Record<Rarete, number>;
}

const zero = (): Record<Rarete, number> => ({ commune: 0, foil: 0, holo: 0, legendaire: 0 });

export function albumDe(gagnes: readonly AutocollantGagne[]): Album {
  const chrono = [...gagnes].sort((a, b) => a.quand - b.quand);
  const cases = CATALOGUE.map((entree): CaseDeLAlbum => {
    const siens = chrono.filter((g) => g.titre === entree.titre);
    const parRarete = zero();
    const parMatiere = new Map<string, number>();
    for (const g of siens) {
      parRarete[g.rarete]++;
      if (g.theme) parMatiere.set(g.theme, (parMatiere.get(g.theme) ?? 0) + 1);
    }
    const [theme, fois] = [...parMatiere].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
    return {
      entree,
      parRarete,
      total: siens.length,
      plusRare: [...RARETES_DE_L_ALBUM].reverse().find((r) => parRarete[r] > 0) ?? null,
      premiere: siens[0] ?? null,
      derniere: siens.at(-1) ?? null,
      matiere: theme ? { theme, fois } : null,
    };
  });
  const parRarete = zero();
  for (const c of cases) for (const r of RARETES_DE_L_ALBUM) if (c.parRarete[r] > 0) parRarete[r]++;
  return { cases, remplies: RARETES_DE_L_ALBUM.reduce((n, r) => n + parRarete[r], 0), parRarete };
}

/**
 * Ce qu'une partie a ajouté à l'album, et ce qui y était nouveau — une case
 * jamais remplie avant elle. Un même autocollant deux fois dans la partie
 * n'est nouveau qu'une fois.
 */
export function nouveautesDe(gagnes: readonly AutocollantGagne[], partieId: string): { titre: string; rarete: Rarete; nouveau: boolean }[] {
  const siens = gagnes.filter((g) => g.partieId === partieId);
  if (siens.length === 0) return [];
  const debut = siens[0].quand;
  const dejaVus = new Set(gagnes.filter((g) => g.partieId !== partieId && g.quand < debut).map((g) => `${g.titre}|${g.rarete}`));
  return siens.map((g) => {
    const cle = `${g.titre}|${g.rarete}`;
    const nouveau = !dejaVus.has(cle);
    dejaVus.add(cle);
    return { titre: g.titre, rarete: g.rarete, nouveau };
  });
}

export type DetailDeSucces = { code: "manque" | "titre"; titre: string };

export interface Succes {
  id: string;
  nom: string;
  description: string;
  progres: number;
  objectif: number;
  /** En millisecondes : la partie qui l'a fait atteindre ; null tant qu'il ne l'est pas. */
  atteintLe: number | null;
  /**
   * Ce qui le rapproche le plus, quand ça se dit — l'autocollant presque
   * complet. Un code et le titre (français) de l'autocollant : l'écran en fait
   * une phrase, dans sa langue.
   */
  detail?: DetailDeSucces;
}

interface DefinitionDeSucces {
  id: string;
  nom: string;
  description: string;
  objectif: number;
  progres: (album: Album) => { progres: number; detail?: DetailDeSucces };
}

const totalDe = (album: Album, titre: string) => album.cases.find((c) => c.entree.titre === titre)?.total ?? 0;

const SUCCES: readonly DefinitionDeSucces[] = [
  {
    id: "premier-shiny",
    nom: "Premier shiny",
    description: "Un autocollant shiny, n'importe lequel.",
    objectif: 1,
    progres: (a) => ({ progres: a.parRarete.legendaire > 0 ? 1 : 0 }),
  },
  {
    id: "les-dix",
    nom: "Les dix",
    description: "Chaque autocollant au moins une fois.",
    objectif: CATALOGUE.length,
    progres: (a) => {
      const manquants = a.cases.filter((c) => c.total === 0);
      return { progres: CATALOGUE.length - manquants.length, detail: manquants.length === 1 ? { code: "manque", titre: manquants[0].entree.titre } : undefined };
    },
  },
  {
    id: "page-complete",
    nom: "Page complète",
    description: "Un autocollant dans ses quatre raretés.",
    objectif: RARETES_DE_L_ALBUM.length,
    progres: (a) => {
      const meilleure = [...a.cases].sort(
        (x, y) => RARETES_DE_L_ALBUM.filter((r) => y.parRarete[r] > 0).length - RARETES_DE_L_ALBUM.filter((r) => x.parRarete[r] > 0).length,
      )[0];
      const n = meilleure ? RARETES_DE_L_ALBUM.filter((r) => meilleure.parRarete[r] > 0).length : 0;
      return { progres: n, detail: n > 0 ? { code: "titre", titre: meilleure.entree.titre } : undefined };
    },
  },
  {
    id: "seul-contre-tous",
    nom: "Contre vents et marées",
    description: "Dix « Envers et contre tous ».",
    objectif: 10,
    progres: (a) => ({ progres: totalDe(a, "Envers et contre tous") }),
  },
  {
    id: "plus-vif",
    nom: "Plus vif que l'éclair",
    description: "Vingt-cinq « Éclair ».",
    objectif: 25,
    progres: (a) => ({ progres: totalDe(a, "Éclair") }),
  },
  {
    id: "toutes-les-gaffes",
    nom: "Toutes les gaffes",
    description: "Pari perdu et Dégringolade, une fois chacun.",
    objectif: 2,
    progres: (a) => ({ progres: (totalDe(a, "Pari perdu") > 0 ? 1 : 0) + (totalDe(a, "Dégringolade") > 0 ? 1 : 0) }),
  },
];

/**
 * Les succès, et quand chacun a été atteint : l'album refait partie après
 * partie, la première où la barre passe l'objectif. Un succès ne se perd pas
 * — rien ne retire un autocollant de l'album.
 */
export function succesDe(gagnes: readonly AutocollantGagne[]): Succes[] {
  const chrono = [...gagnes].sort((a, b) => a.quand - b.quand);
  const parties = [...new Set(chrono.map((g) => g.partieId))];
  const atteints = new Map<string, number>();
  for (const id of parties) {
    const jusquIci = chrono.filter((g) => g.quand <= chrono.find((x) => x.partieId === id)!.quand);
    const album = albumDe(jusquIci);
    for (const s of SUCCES) {
      if (!atteints.has(s.id) && s.progres(album).progres >= s.objectif) atteints.set(s.id, jusquIci.at(-1)!.quand);
    }
  }
  const album = albumDe(chrono);
  return SUCCES.map((s) => {
    const { progres, detail } = s.progres(album);
    return {
      id: s.id,
      nom: s.nom,
      description: s.description,
      progres: Math.min(progres, s.objectif),
      objectif: s.objectif,
      atteintLe: atteints.get(s.id) ?? null,
      detail,
    };
  });
}
