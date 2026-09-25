/**
 * Décoller un sticker à la souris : la géométrie du pli.
 *
 * On saisit la carte près d'un coin, et on tire. Ce coin se replie le long
 * d'une ligne — la médiatrice entre le coin saisi et le pointeur : tout ce qui
 * est plus près du coin que du pointeur se soulève, et vient se poser, retourné,
 * de l'autre côté du pli, le coin exactement sous le pointeur. C'est le pli
 * d'une feuille qu'on retourne, sans courbure : lisible, et juste à l'œil.
 *
 * Pur, sans DOM : la carte y est un rectangle, et tout se calcule dans le
 * repère de la carte (origine en haut à gauche, en pixels). Le composant
 * traduit ce qu'on rend ici en `clip-path` et en `transform: matrix(…)`.
 */
export interface Point {
  x: number;
  y: number;
}

/** La carte, avec la marge de son liseré (qui déborde de sa boîte). */
export interface Carte {
  largeur: number;
  hauteur: number;
  /** Ce que le contour peint au-delà de la boîte — le liseré du vinyle. */
  marge: number;
}

// `0 - marge` et non `-marge` : sans liseré, `-0` se glisserait dans les
// coordonnées et ferait mentir les comparaisons strictes.
const coins = ({ largeur, hauteur, marge }: Carte): Point[] => [
  { x: 0 - marge, y: 0 - marge },
  { x: largeur + marge, y: 0 - marge },
  { x: largeur + marge, y: hauteur + marge },
  { x: 0 - marge, y: hauteur + marge },
];

/** Le coin qu'on saisit : le plus proche de là où l'on a appuyé. */
export function coinSaisi(carte: Carte, appui: Point): Point {
  return coins(carte).reduce((meilleur, c) =>
    Math.hypot(c.x - appui.x, c.y - appui.y) < Math.hypot(meilleur.x - appui.x, meilleur.y - appui.y) ? c : meilleur,
  );
}

/** Le coin d'en face — le dernier à se décoller. */
function coinOppose(carte: Carte, coin: Point): Point {
  const cx = carte.largeur / 2;
  const cy = carte.hauteur / 2;
  return { x: 2 * cx - coin.x, y: 2 * cy - coin.y };
}

/** Garde la part du polygone où `f` est positive ou nulle (Sutherland–Hodgman, un seul bord). */
function couper(polygone: Point[], f: (p: Point) => number): Point[] {
  const sortie: Point[] = [];
  for (let i = 0; i < polygone.length; i++) {
    const a = polygone[i];
    const b = polygone[(i + 1) % polygone.length];
    const fa = f(a);
    const fb = f(b);
    if (fa >= 0) sortie.push(a);
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb);
      sortie.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
    }
  }
  return sortie;
}

function aire(polygone: Point[]): number {
  let s = 0;
  for (let i = 0; i < polygone.length; i++) {
    const a = polygone[i];
    const b = polygone[(i + 1) % polygone.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
}

export interface Pli {
  /** Ce qui reste collé, en polygone dans le repère de la carte. */
  reste: Point[];
  /** Ce qui s'est soulevé, AVANT d'être retourné — à découper, puis à transformer par `matrice`. */
  rabat: Point[];
  /** Le retournement autour du pli, au format de `matrix(a, b, c, d, e, f)`, origine en haut à gauche. */
  matrice: [number, number, number, number, number, number];
  /** La part de la carte déjà soulevée, de 0 à 1. */
  avancement: number;
}

/**
 * Le pli, pour un coin saisi et un déplacement du pointeur depuis l'appui.
 *
 * Seule la part du déplacement qui va VERS la carte décolle : tirer le coin
 * vers l'extérieur ne soulève rien — on ne décolle pas un autocollant en le
 * faisant glisser sur la table. Null tant que rien ne se soulève.
 */
export function pliDe(carte: Carte, coin: Point, deplacement: Point): Pli | null {
  const centre = { x: carte.largeur / 2, y: carte.hauteur / 2 };
  const versLeCentre = { x: centre.x - coin.x, y: centre.y - coin.y };
  const longueur = Math.hypot(versLeCentre.x, versLeCentre.y);
  if (longueur === 0) return null;
  if ((deplacement.x * versLeCentre.x + deplacement.y * versLeCentre.y) / longueur <= 0) return null;

  const pointeur = { x: coin.x + deplacement.x, y: coin.y + deplacement.y };
  const distance = Math.hypot(deplacement.x, deplacement.y);
  // La normale du pli, du coin vers le pointeur, et son milieu.
  const n = { x: deplacement.x / distance, y: deplacement.y / distance };
  const milieu = { x: (coin.x + pointeur.x) / 2, y: (coin.y + pointeur.y) / 2 };
  const cote = (p: Point) => (p.x - milieu.x) * n.x + (p.y - milieu.y) * n.y;

  const carteEntiere = coins(carte);
  const reste = couper(carteEntiere, cote);
  const rabat = couper(carteEntiere, (p) => -cote(p));
  if (rabat.length < 3) return null;

  // Symétrie axiale : X' = X − 2((X − M)·n)n, soit A·X + t avec A = I − 2nnᵀ.
  const mn = milieu.x * n.x + milieu.y * n.y;
  const matrice: Pli["matrice"] = [
    1 - 2 * n.x * n.x,
    -2 * n.x * n.y,
    -2 * n.x * n.y,
    1 - 2 * n.y * n.y,
    2 * mn * n.x,
    2 * mn * n.y,
  ];
  return { reste, rabat, matrice, avancement: Math.min(1, aire(rabat) / aire(carteEntiere)) };
}

/**
 * Le déplacement qui décolle la carte entière : le pli passé au-delà du coin
 * d'en face, dans la direction où l'on tirait déjà.
 */
export function deplacementComplet(carte: Carte, coin: Point): Point {
  // Le pli est la médiatrice du coin et du pointeur : il passe à mi-chemin.
  // Tirer au-delà du double de la diagonale le pose après le coin d'en face,
  // et plus rien de la carte ne reste collé.
  const oppose = coinOppose(carte, coin);
  return { x: 2.1 * (oppose.x - coin.x), y: 2.1 * (oppose.y - coin.y) };
}

/** Un polygone en valeur de `clip-path`. */
export function enClipPath(polygone: Point[]): string {
  return `polygon(${polygone.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(", ")})`;
}

/**
 * Au lâcher : la carte part, ou se recolle ?
 *
 * `avancement` : la part de la carte déjà soulevée, de 0 à 1.
 * `vitesse` : à quelle vitesse on tirait au moment de lâcher, en pixels par
 * milliseconde, dans le sens qui décolle (négative si l'on revenait en
 * arrière).
 */
export function decisionAuLacher(avancement: number, vitesse: number): "decoller" | "recoller" {
  // On revenait en arrière en lâchant : on le recolle, même bien soulevé.
  if (vitesse < -0.3) return "recoller";
  // Soulevé à plus d'un tiers : il part.
  if (avancement >= 0.35) return "decoller";
  // Un coup sec, comme on arrache un vrai autocollant : il part plus tôt,
  // pourvu que le coin soit vraiment décollé.
  if (vitesse > 1 && avancement >= 0.1) return "decoller";
  return "recoller";
}
