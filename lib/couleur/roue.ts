/**
 * Ce qu'il faut savoir d'une couleur pour la choisir, et non pour la peindre.
 *
 * Le Banc proposait un champ de texte : on y écrivait `#1fb8de` et on
 * regardait. Choisir « la couleur de l'adversaire » par ce moyen revient à
 * deviner — on ne voit ni ce qui est à l'opposé de la roue, ni si les deux
 * joueurs resteront distinguables sur le fond sombre du projecteur.
 *
 * D'où ce module : la conversion, l'opposition, les harmonies et le contraste,
 * en fonctions pures. Rien ici ne touche au DOM — la roue en a besoin, un test
 * aussi, et la seule chose qui demande un navigateur (résoudre `var(--…)`)
 * reste dans le composant.
 *
 * Les formules de luminance et de contraste sont celles des WCAG 2 : ce sont
 * elles qui disent qu'un texte se lit, et les inventer à l'œil revient à
 * livrer un jeu que certaines personnes ne pourront pas suivre.
 */

/** Trois canaux de 0 à 255. */
export interface Rvb {
  r: number;
  v: number;
  b: number;
}

/** Teinte en degrés (0–360), saturation et luminosité en pourcents (0–100). */
export interface Tsl {
  teinte: number;
  saturation: number;
  luminosite: number;
}

const borne = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Une couleur écrite en CSS, ramenée à ses trois canaux — ou `null`.
 *
 * `null` plutôt qu'un gris de repli : le champ du Banc accepte `var(--candy-p1)`
 * et les mots-clés CSS, que seul le navigateur sait résoudre. Rendre un gris
 * ferait croire à la roue qu'elle connaît une couleur qu'elle ignore, et elle
 * afficherait un curseur posé n'importe où.
 */
export function lireCouleur(css: string): Rvb | null {
  const net = css.trim().toLowerCase();

  const hex = /^#([0-9a-f]{3,8})$/.exec(net);
  if (hex) {
    const c = hex[1];
    if (c.length === 3 || c.length === 4) {
      return { r: parseInt(c[0] + c[0], 16), v: parseInt(c[1] + c[1], 16), b: parseInt(c[2] + c[2], 16) };
    }
    if (c.length === 6 || c.length === 8) {
      return { r: parseInt(c.slice(0, 2), 16), v: parseInt(c.slice(2, 4), 16), b: parseInt(c.slice(4, 6), 16) };
    }
    return null;
  }

  // `rgb(31 184 222)` comme `rgba(31, 184, 222, .5)` : la virgule est
  // facultative depuis CSS Color 4, et les deux formes circulent.
  const rgb = /^rgba?\(([^)]+)\)$/.exec(net);
  if (rgb) {
    const parts = rgb[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.slice(0, 3).some((n) => !Number.isFinite(n))) return null;
    return { r: borne(parts[0], 0, 255), v: borne(parts[1], 0, 255), b: borne(parts[2], 0, 255) };
  }

  const hsl = /^hsla?\(([^)]+)\)$/.exec(net);
  if (hsl) {
    const parts = hsl[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const nombres = parts.slice(0, 3).map((p) => Number.parseFloat(p));
    if (nombres.some((n) => !Number.isFinite(n))) return null;
    return versRvb({ teinte: nombres[0], saturation: borne(nombres[1], 0, 100), luminosite: borne(nombres[2], 0, 100) });
  }

  return null;
}

/** Les trois canaux, en `#rrggbb` — la forme qu'on recopie et qu'on relit. */
export function enHex({ r, v, b }: Rvb): string {
  const deux = (n: number) => Math.round(borne(n, 0, 255)).toString(16).padStart(2, "0");
  return `#${deux(r)}${deux(v)}${deux(b)}`;
}

export function versTsl({ r, v, b }: Rvb): Tsl {
  const rn = r / 255;
  const vn = v / 255;
  const bn = b / 255;
  const max = Math.max(rn, vn, bn);
  const min = Math.min(rn, vn, bn);
  const ecart = max - min;
  const luminosite = (max + min) / 2;

  if (ecart === 0) return { teinte: 0, saturation: 0, luminosite: luminosite * 100 };

  const saturation = ecart / (1 - Math.abs(2 * luminosite - 1));
  let teinte: number;
  if (max === rn) teinte = ((vn - bn) / ecart) % 6;
  else if (max === vn) teinte = (bn - rn) / ecart + 2;
  else teinte = (rn - vn) / ecart + 4;

  return {
    teinte: (teinte * 60 + 360) % 360,
    saturation: saturation * 100,
    luminosite: luminosite * 100,
  };
}

export function versRvb({ teinte, saturation, luminosite }: Tsl): Rvb {
  const t = ((teinte % 360) + 360) % 360;
  const s = borne(saturation, 0, 100) / 100;
  const l = borne(luminosite, 0, 100) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((t / 60) % 2) - 1));
  const m = l - c / 2;

  const [r, v, b] =
    t < 60 ? [c, x, 0]
    : t < 120 ? [x, c, 0]
    : t < 180 ? [0, c, x]
    : t < 240 ? [0, x, c]
    : t < 300 ? [x, 0, c]
    : [c, 0, x];

  return { r: Math.round((r + m) * 255), v: Math.round((v + m) * 255), b: Math.round((b + m) * 255) };
}

/** La luminance relative des WCAG — ce qui compte pour l'œil, pas la moyenne des canaux. */
export function luminance({ r, v, b }: Rvb): number {
  const canal = (n: number) => {
    const c = n / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(r) + 0.7152 * canal(v) + 0.0722 * canal(b);
}

/** Le rapport de contraste entre deux couleurs : de 1 (identiques) à 21 (noir sur blanc). */
export function contraste(a: Rvb, b: Rvb): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Ce que ce rapport vaut, dit en clair.
 *
 * Les seuils viennent des WCAG : 4,5 pour un texte ordinaire, 3 pour un grand
 * texte ou un aplat, 7 pour le niveau exigeant. Le Banc sert surtout à juger
 * des aplats — d'où le palier à 3, qui n'est pas un échec.
 */
export function lisibilite(rapport: number): "excellent" | "bon" | "juste" | "insuffisant" {
  if (rapport >= 7) return "excellent";
  if (rapport >= 4.5) return "bon";
  if (rapport >= 3) return "juste";
  return "insuffisant";
}

/** La couleur diamétralement opposée sur la roue. */
export function opposee(tsl: Tsl): Tsl {
  return { ...tsl, teinte: (tsl.teinte + 180) % 360 };
}

/**
 * Les teintes qui s'accordent avec celle-ci, chacune sous son nom d'usage.
 *
 * Elles ne changent que la teinte : garder la saturation et la luminosité est
 * ce qui fait qu'une harmonie tient ensemble plutôt que de donner quatre
 * couleurs sans rapport.
 */
export function harmonies(tsl: Tsl): { nom: string; tsl: Tsl }[] {
  const decalee = (d: number) => ({ ...tsl, teinte: (tsl.teinte + d + 360) % 360 });
  return [
    { nom: "l'opposée", tsl: decalee(180) },
    { nom: "voisine à gauche", tsl: decalee(-30) },
    { nom: "voisine à droite", tsl: decalee(30) },
    { nom: "triade, à gauche", tsl: decalee(-120) },
    { nom: "triade, à droite", tsl: decalee(120) },
  ];
}

/**
 * Où tombe une couleur sur la roue, et l'inverse.
 *
 * La roue porte la teinte en angle et la saturation en rayon : c'est la
 * disposition qu'on lit sans explication, l'opposé d'une couleur étant
 * littéralement en face.
 */
export function positionSurLaRoue(tsl: Tsl, rayon: number): { x: number; y: number } {
  const angle = ((tsl.teinte - 90 + 360) % 360) * (Math.PI / 180);
  const d = (borne(tsl.saturation, 0, 100) / 100) * rayon;
  return { x: rayon + Math.cos(angle) * d, y: rayon + Math.sin(angle) * d };
}

/** Ce qu'un point de la roue désigne. Au-delà du bord, la saturation plafonne. */
export function couleurAuPoint(x: number, y: number, rayon: number, luminosite: number): Tsl {
  const dx = x - rayon;
  const dy = y - rayon;
  const distance = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return {
    teinte: (angle + 90 + 360) % 360,
    saturation: borne((distance / rayon) * 100, 0, 100),
    luminosite,
  };
}

/**
 * Deux couleurs se distinguent-elles ? Le contraste des WCAG ne le dit pas.
 *
 * Il ne mesure que la luminance : le cyan du joueur et le rose de l'adversaire
 * y obtiennent 1,2 — le rapport de deux couleurs presque identiques — alors
 * qu'on les sépare d'un coup d'œil. Prendre ce chiffre pour un verdict
 * conduirait à éclaircir l'une des deux sans raison.
 *
 * Ce qu'il faut ici est une distance perceptuelle. CIE76 dans l'espace Lab :
 * moins fine que ses successeurs, mais elle tient en vingt lignes et sépare
 * correctement ce qui nous occupe — deux aplats larges, côte à côte.
 *
 * Le contraste WCAG garde son rôle, qui est l'autre question : ce qui s'écrit
 * PAR-DESSUS un fond se lit-il ? Les deux comptent, et pour des raisons
 * différentes.
 */
export function enLab({ r, v, b }: Rvb): { L: number; a: number; b: number } {
  const lineaire = (n: number) => {
    const c = n / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const rl = lineaire(r);
  const vl = lineaire(v);
  const bl = lineaire(b);

  // sRGB vers XYZ, illuminant D65.
  const x = (rl * 0.4124 + vl * 0.3576 + bl * 0.1805) / 0.95047;
  const y = rl * 0.2126 + vl * 0.7152 + bl * 0.0722;
  const z = (rl * 0.0193 + vl * 0.1192 + bl * 0.9505) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

/**
 * L'écart visible entre deux couleurs, en ΔE.
 *
 * Sous 2, l'œil ne les sépare pas. Vers 10 la différence se remarque, au-delà
 * de 25 elle est franche — c'est le seuil qu'on veut entre deux joueurs.
 */
export function ecartVisible(a: Rvb, b: Rvb): number {
  const la = enLab(a);
  const lb = enLab(b);
  return Math.hypot(la.L - lb.L, la.a - lb.a, la.b - lb.b);
}

/**
 * Ce que l'écart vaut, dit en clair — et l'avertissement qui va avec.
 *
 * Deux couleurs qui ne diffèrent que par la teinte se confondent pour qui ne
 * distingue pas le rouge du vert, soit une personne sur douze chez les hommes.
 * C'est précisément le cas qu'un écart franc en ΔE ne signale pas, d'où le
 * second membre : on regarde aussi si les luminances s'écartent, au seuil de
 * 3 que les WCAG demandent entre deux aplats voisins.
 */
export function separation(a: Rvb, b: Rvb): { ecart: number; verdict: "franche" | "visible" | "trop proche"; parLaTeinteSeule: boolean } {
  const ecart = ecartVisible(a, b);
  return {
    ecart,
    verdict: ecart >= 25 ? "franche" : ecart >= 10 ? "visible" : "trop proche",
    parLaTeinteSeule: ecart >= 10 && contraste(a, b) < 3,
  };
}
