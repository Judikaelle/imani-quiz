/**
 * Les stickers détachés, rangés dans les marges de l'écran : où chacun s'y tient.
 *
 * Voir components/stickers/planche.tsx. Ils s'empilaient au milieu de la barre
 * du haut, ramenés à 34 px de haut ; Pierre, le 28 octobre 2026 : « les
 * stickers se stack en haut au milieu, il faut qu'ils soient plutôt sur les
 * espaces libres sur les côtés ». La colonne du jeu est centrée et ne dépasse
 * jamais 1 024 px (max-w-5xl) : de chaque côté reste une bande où rien ne se
 * joue. Chaque sticker y part du côté d'où il s'est détaché, et s'y range sous
 * les précédents.
 *
 * Le calcul est à part pour se vérifier sans navigateur : c'est lui qui promet
 * qu'aucun sticker ne mord sur la colonne, ni ne passe sous la barre système.
 */

/** La colonne la plus large du jeu (max-w-5xl) : les marges commencent au-delà. */
export const COLONNE_PX = 1024;
/** Le retrait intérieur de la colonne (px-10) : son contenu commence 40 px plus loin. */
const RETRAIT_DE_LA_COLONNE_PX = 40;
/** Le jeu laissé entre un sticker et le bord de l'écran, ou le contenu. */
export const JEU_PX = 12;
/**
 * En deçà, une marge ne tient pas un sticker qu'on lise, et l'on revient à la
 * pile de la barre : une fenêtre de moins de 1 212 px.
 */
export const LARGEUR_MIN_EN_MARGE_PX = 110;
/** Sous la barre système, dont les boutons tiennent dans les 64 premiers pixels. */
export const HAUT_DES_MARGES_PX = 88;
const BAS_DES_MARGES_PX = 16;
const ECART_PX = 14;
/** Un sticker n'y prend jamais plus que cette hauteur : la marge en garde pour les suivants. */
const HAUTEUR_MAX_PX = 150;
/**
 * Ce qu'une inclinaison de quelques degrés ajoute à la boîte : un dixième de
 * l'autre côté — sin 6° ≈ 0,105.
 */
const PENTE = 0.11;
const ROTATIONS = [-5, 4, -3, 6, -6, 3];

export interface PlaceEnMarge {
  cote: "gauche" | "droite";
  /** Le centre du sticker, en pixels de la fenêtre. */
  x: number;
  y: number;
  /** L'échelle du sticker, à partir de sa taille de mise en page — jamais plus de 1. */
  echelle: number;
  /** Son inclinaison en plus de la sienne, en degrés : toujours la même pour un même sticker. */
  rotation: number;
}

/** La largeur d'une marge, jusqu'au contenu de la colonne. */
export function largeurDeMarge(fenetre: number): number {
  return Math.max(0, (fenetre - COLONNE_PX) / 2 + RETRAIT_DE_LA_COLONNE_PX);
}

function hacher(texte: string): number {
  let h = 0;
  for (let i = 0; i < texte.length; i++) h = (Math.imul(h, 31) + texte.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * La place de chaque sticker dans les marges, dans l'ordre de la planche — du
 * plus ancien au plus récent —, ou `null` pour celui qui attend : les marges
 * pleines, ce sont les plus anciens qui s'effacent, et ils reviennent quand on
 * décolle les autres.
 *
 * `null` pour tout : la fenêtre est trop étroite, et la pile de la barre reprend.
 */
export function placesDansLesMarges(
  stickers: readonly { id: string; largeur: number; hauteur: number; centre: { x: number } }[],
  fenetre: { largeur: number; hauteur: number },
): (PlaceEnMarge | null)[] | null {
  const marge = largeurDeMarge(fenetre.largeur);
  const place = marge - 2 * JEU_PX;
  if (place < LARGEUR_MIN_EN_MARGE_PX) return null;
  const capacite = fenetre.hauteur - HAUT_DES_MARGES_PX - BAS_DES_MARGES_PX;

  const mesures = stickers.map((s) => {
    const echelle = Math.min(1, place / (s.largeur + PENTE * s.hauteur), HAUTEUR_MAX_PX / (s.hauteur + PENTE * s.largeur));
    return { echelle, boite: (s.hauteur + PENTE * s.largeur) * echelle };
  });

  // Du plus récent au plus ancien : le dernier détaché se voit toujours. Chacun
  // va du côté d'où il est parti — on comprend où il est passé —, et de l'autre
  // si le sien est plein.
  const cotes: ("gauche" | "droite" | null)[] = stickers.map(() => null);
  const occupe = { gauche: 0, droite: 0 };
  for (let i = stickers.length - 1; i >= 0; i--) {
    const prefere = stickers[i].centre.x < fenetre.largeur / 2 ? "gauche" : "droite";
    const autre = prefere === "gauche" ? "droite" : "gauche";
    const cote = ([prefere, autre] as const).find((c) => occupe[c] + mesures[i].boite <= capacite);
    if (!cote) break;
    cotes[i] = cote;
    occupe[cote] += mesures[i].boite + ECART_PX;
  }

  // Puis rangés de haut en bas, du plus ancien au plus récent : un nouveau
  // venu se pose sous les autres, sans que rien ne bouge.
  const curseur = { gauche: HAUT_DES_MARGES_PX, droite: HAUT_DES_MARGES_PX };
  return stickers.map((s, i) => {
    const cote = cotes[i];
    if (!cote) return null;
    const { echelle, boite } = mesures[i];
    const y = curseur[cote] + boite / 2;
    curseur[cote] += boite + ECART_PX;
    return {
      cote,
      x: cote === "gauche" ? marge / 2 : fenetre.largeur - marge / 2,
      y,
      echelle,
      rotation: ROTATIONS[hacher(s.id) % ROTATIONS.length],
    };
  });
}

/**
 * Les stickers de la planche, en paquets : les mêmes ensemble.
 *
 * Trois « Envers et contre tous » prenaient trois places dans les marges, et
 * poussaient les autres dehors — Pierre, le 30 octobre 2026 : « que les mêmes
 * stickers se stack au même endroit afin de ne pas encombrer ». Un sticker
 * est le même qu'un autre quand il porte le même titre, quelle que soit sa
 * rareté.
 *
 * Un paquet se range à la place du premier de ses stickers — un nouveau venu
 * vient s'y poser sans que rien ne bouge —, et c'est le dernier arrivé qui
 * est dessus. Les paquets sont dans l'ordre de leur premier sticker : celui
 * que `placesDansLesMarges` attend, du plus ancien au plus récent.
 */
export interface Paquet<S> {
  /** Le titre commun. */
  cle: string;
  /** Du plus ancien au plus récent : le dernier est dessus. */
  membres: S[];
}

export function paquetsDe<S extends { libelle: string }>(stickers: readonly S[]): Paquet<S>[] {
  const paquets = new Map<string, Paquet<S>>();
  for (const s of stickers) {
    const paquet = paquets.get(s.libelle);
    if (paquet) paquet.membres.push(s);
    else paquets.set(s.libelle, { cle: s.libelle, membres: [s] });
  }
  return [...paquets.values()];
}

/**
 * Ce que les marges placent pour un paquet : la taille de celui du dessus,
 * le côté d'où est parti le premier, et une inclinaison qui ne change pas
 * quand un autre vient s'y poser.
 */
export function representantDe<S extends { largeur: number; hauteur: number; centre: { x: number } }>(paquet: Paquet<S>) {
  const dessus = paquet.membres[paquet.membres.length - 1];
  return { id: paquet.cle, largeur: dessus.largeur, hauteur: dessus.hauteur, centre: paquet.membres[0].centre };
}
