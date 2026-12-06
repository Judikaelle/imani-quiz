/**
 * L'apparence du jeu — trois réglages d'appareil : le fond, la touche de
 * couleur, et le décor d'arrière-plan.
 *
 * Tricky Quiz n'avait qu'un thème, « bonbon nuit », posé en dur sur :root.
 * Il reste le fond par défaut, et toutes ses valeurs restent là-bas : ce
 * fichier ne décrit que ce qui s'en écarte.
 *
 * TOUT VIENT D'ICI, ET DE NULLE PART AILLEURS. Les couleurs de chaque fond et
 * de chaque touche vivent dans les tableaux ci-dessous ; la feuille de style
 * qui les applique (`feuilleDApparence`) et le script qui pose le choix avant
 * la première image (`scriptDApparence`) en sont DÉRIVÉS. Écrire les palettes
 * une fois en CSS et une fois ici pour les aperçus de l'écran Options aurait
 * fait deux exemplaires, et le second finit toujours par mentir.
 *
 * CE QUI NE CHANGE PAS avec la touche : les couleurs des joueurs (`--candy-p1`,
 * `--candy-p2`) et celles du verdict (`--candy-win`, `--candy-lose`). Les
 * premières servent à distinguer deux personnes qui se parlent — « je suis le
 * bleu » doit rester vrai sur les deux écrans, alors que chacun règle le sien —
 * et les secondes disent juste ou faux. La touche remplace l'or et le violet :
 * les titres, l'anneau de focus, les choix allumés, le décor.
 *
 * Pur, sans DOM : l'écran Options, la mise en page racine et les tests lisent
 * les mêmes listes.
 */

export interface Fond {
  id: string;
  /** Un fond clair demande des touches plus soutenues — voir `Touche.clair`. */
  clair: boolean;
  fond: string;
  texte: string;
  discret: string;
  bordure: string;
  carte: string;
  accent: string;
}

/**
 * Les fonds, sombres d'abord.
 *
 * Chaque palette tient deux contrastes, vérifiés par lib/apparence.test.ts :
 * le texte discret à 4,5:1 sur le fond ET sur la carte — c'est lui qui porte
 * les consignes — et chaque touche à 3:1 sur le fond, puisqu'elle dessine
 * l'anneau de focus.
 */
/** Les noms des fonds, des touches et des décors sont dans le dictionnaire : `options.fonds`, `.touches`, `.decors`. */
export const FONDS = [
  { id: "bonbon", clair: false, fond: "#1a0e2e", texte: "#ffeaf6", discret: "#b795d8", bordure: "#3d2560", carte: "#291645", accent: "#241340" },
  { id: "minuit", clair: false, fond: "#0e1630", texte: "#eaf2ff", discret: "#93a7d6", bordure: "#243463", carte: "#17234a", accent: "#131d3d" },
  { id: "reglisse", clair: false, fond: "#121214", texte: "#f2f0ee", discret: "#a3a09c", bordure: "#2e2d31", carte: "#1d1c20", accent: "#18171b" },
  { id: "foret", clair: false, fond: "#0d1f1a", texte: "#eafaf2", discret: "#8fc4ad", bordure: "#20443a", carte: "#143029", accent: "#102822" },
  { id: "cacao", clair: false, fond: "#1e1410", texte: "#fbeee4", discret: "#c9a58f", bordure: "#45302a", carte: "#2c1e18", accent: "#251913" },
  { id: "ardoise", clair: false, fond: "#1f2533", texte: "#eceff4", discret: "#a3b0c6", bordure: "#3b4458", carte: "#2a3142", accent: "#252b3a" },
  { id: "framboise", clair: false, fond: "#2a0f1f", texte: "#ffe9f1", discret: "#d596b3", bordure: "#54223d", carte: "#3a1529", accent: "#321226" },
  { id: "guimauve", clair: true, fond: "#fdf0f5", texte: "#2d1236", discret: "#76566f", bordure: "#e9c9d9", carte: "#ffffff", accent: "#f7e1ec" },
  { id: "papier", clair: true, fond: "#f6f0e4", texte: "#2b2118", discret: "#6a5b4a", bordure: "#e0d3bd", carte: "#fffdf8", accent: "#efe6d4" },
  { id: "ciel", clair: true, fond: "#eef5fc", texte: "#152238", discret: "#51627b", bordure: "#cadcf0", carte: "#ffffff", accent: "#e1edf9" },
] as const satisfies readonly Fond[];

export type FondId = (typeof FONDS)[number]["id"];
export const FOND_PAR_DEFAUT: FondId = "bonbon";

export interface Touche {
  id: string;
  /** Sur un fond sombre : [la principale, qui remplace l'or ; la seconde, qui remplace le violet]. */
  sombre: readonly [string, string];
  /**
   * Sur un fond clair, les mêmes, en plus soutenu.
   *
   * L'or de la maison tombe à 1,6:1 sur un fond de guimauve : l'anneau de
   * focus disparaîtrait. Pas trop soutenu non plus — un bouton allumé écrit en
   * encre sombre sur la principale, et doit rester lisible à 4,5:1.
   */
  clair: readonly [string, string];
}

export const TOUCHES = [
  { id: "bonbon", sombre: ["#ffc63d", "#a46bff"], clair: ["#b17e1b", "#9c6fe8"] },
  { id: "agrume", sombre: ["#ff9f43", "#2ec4b6"], clair: ["#c37429", "#39958e"] },
  { id: "fraise", sombre: ["#ff7eb6", "#4cc3ff"], clair: ["#ca6791", "#408ebb"] },
  { id: "menthe", sombre: ["#4ee0a8", "#e8d44d"], clair: ["#3b9677", "#97872f"] },
  { id: "lagon", sombre: ["#6ec6ff", "#e9c46a"], clair: ["#478ebc", "#9e8537"] },
  { id: "lilas", sombre: ["#c3a3ff", "#ffb38a"], clair: ["#9573e1", "#bf754b"] },
  { id: "corail", sombre: ["#ff8577", "#35c9a0"], clair: ["#ca6c62", "#3f957f"] },
  // Les fiertés, deux couleurs de chaque drapeau (27 novembre 2026). Celles du
  // drapeau quand le contraste le permet — le bleu ciel et le rose trans, le
  // jaune non-binaire —, éclaircies ou soutenues sinon : le bleu roi du
  // drapeau bi disparaîtrait sur un fond sombre, et un bouton allumé s'écrit
  // en encre sur la principale. Le drapeau entier, lui, se porte en badge sur
  // sa figure (lib/figure/dessin.ts, DRAPEAUX).
  { id: "trans", sombre: ["#5bcefa", "#f5a9b8"], clair: ["#2f8fbf", "#c2667c"] },
  { id: "bi", sombre: ["#ea3f95", "#7d8fff"], clair: ["#d63d8a", "#3f5fd6"] },
  { id: "pan", sombre: ["#ff5cad", "#3fc0ff"], clair: ["#dc4592", "#2f86c4"] },
  { id: "lesbienne", sombre: ["#ff9a56", "#e06aae"], clair: ["#c2622a", "#b5508e"] },
  { id: "nonbinaire", sombre: ["#fcf434", "#a874e0"], clair: ["#8f8a1c", "#8a4fc8"] },
  { id: "ace", sombre: ["#b77ce0", "#b0b0b0"], clair: ["#9d66cc", "#7a7a7a"] },
] as const satisfies readonly Touche[];

export type ToucheId = (typeof TOUCHES)[number]["id"];
export const TOUCHE_PAR_DEFAUT: ToucheId = "bonbon";

export interface Decor {
  id: string;
  /** La grande figure posée sur le flanc gauche. */
  embleme: string | null;
  /** Ce qui monte lentement en fond — huit, un par couloir du décor. */
  semis: readonly string[];
}

export const DECORS = [
  { id: "friandises", embleme: "🃏", semis: ["🍬", "🎲", "🍭", "🎈", "🍰", "⭐", "🍌", "🍌"] },
  { id: "savoirs", embleme: "💡", semis: ["📚", "💡", "🔭", "🔬", "🌍", "✏️", "❓", "🎓"] },
  { id: "espace", embleme: "🌠", semis: ["🚀", "⭐", "🌙", "💫", "👽", "✨", "🌟", "🌍"] },
  { id: "jardin", embleme: "🌻", semis: ["🍃", "🌸", "🐝", "🍄", "🌼", "🐛", "🐞", "🌿"] },
  { id: "jeux", embleme: "🎲", semis: ["🎮", "👾", "🎴", "🎱", "🎯", "🃏", "🎳", "🏆"] },
  { id: "ocean", embleme: "🐙", semis: ["🐠", "🐚", "🐬", "🐳", "🐋", "🌊", "🐟", "🐡"] },
  // L'arc-en-ciel, et des cœurs à ses couleurs. Pas de drapeau : la police
  // d'emojis du jeu n'en dessine aucun (lib/emoji/firefox.ts), ni le cœur
  // orange, venu deux ans après elle.
  { id: "fierte", embleme: "🌈", semis: ["❤️", "💛", "💚", "💙", "💜", "🌈", "✨", "💖"] },
  { id: "aucun", embleme: null, semis: [] },
] as const satisfies readonly Decor[];

export type DecorId = (typeof DECORS)[number]["id"];
export const DECOR_PAR_DEFAUT: DecorId = "friandises";

export const estFond = (v: unknown): v is FondId => typeof v === "string" && FONDS.some((f) => f.id === v);
export const estTouche = (v: unknown): v is ToucheId => typeof v === "string" && TOUCHES.some((t) => t.id === v);
export const estDecor = (v: unknown): v is DecorId => typeof v === "string" && DECORS.some((d) => d.id === v);

export const fondDe = (id: FondId): Fond => FONDS.find((f) => f.id === id) ?? FONDS[0];
export const toucheDe = (id: ToucheId): Touche => TOUCHES.find((t) => t.id === id) ?? TOUCHES[0];

/** Les couleurs qu'une touche prend sur un fond donné — celles que l'aperçu doit montrer. */
export const couleursDeTouche = (touche: ToucheId, fond: FondId): readonly [string, string] =>
  fondDe(fond).clair ? toucheDe(touche).clair : toucheDe(touche).sombre;

/**
 * Le rouge et le vert d'un petit texte sur un fond clair.
 *
 * `--candy-lose` et `--candy-win` sont figés d'un thème à l'autre — ils
 * distinguent un résultat, une personne — et c'est juste pour un aplat. Mais
 * ils écrivent aussi des messages en douze pixels : sur Papier, une erreur de
 * code tombait à 2,7:1, un « juste » à 1,9:1. Ces deux-là tiennent au moins
 * 4,5:1 sur tous les fonds et cartes clairs — lib/apparence.test.ts le vérifie.
 */
export const TEXTE_SUR_FOND_CLAIR = { perdu: "#b3262f", gagne: "#177045" } as const;

/**
 * Le remplissage de la barre de temps sur un fond clair : le bleu, puis le
 * rouge du dernier quart.
 *
 * Sa piste est le texte à 8 % sur le fond. Sur un fond sombre, le bleu et le
 * rouge vifs s'en détachent à 4:1 et plus ; sur Guimauve, Papier et Ciel, ils
 * tombaient à 1,8:1 et 2,3:1 — sous les 3:1 d'un élément graphique, sur le
 * seul repère visuel du temps avant la saignée. Relevé par l'audit
 * d'accessibilité du 20 novembre 2026. Ces deux-là tiennent 4:1 sur la piste
 * de chaque fond clair, posée sur le fond comme sur une carte —
 * lib/apparence.test.ts le vérifie.
 */
export const CHRONO_SUR_FOND_CLAIR = { court: "#0e7490", fin: TEXTE_SUR_FOND_CLAIR.perdu } as const;

/**
 * La teinte du remplissage de la barre de temps, selon la part qui reste.
 *
 * Les deux variables valent le bleu et le rouge des joueurs sur un fond
 * sombre (app/globals.css), et CHRONO_SUR_FOND_CLAIR sur un fond clair.
 */
export const teinteDuChrono = (reste: number): string => (finDuChrono(reste) ? "var(--chrono-fin)" : "var(--chrono)");

/**
 * Le dernier quart du temps : la barre y passe au rouge, et se hachure.
 *
 * Le rouge seul ne suffisait pas — il ne se distingue pas du bleu pour tout
 * le monde, et le clignotement qui l'accompagne s'arrête sous mouvement
 * réduit. Le motif, fixe, est posé par la feuille sur `[data-chrono-fin]`
 * (app/globals.css) : la teinte se peint donc en `backgroundColor`, que le
 * motif recouvre sans l'effacer.
 */
export const finDuChrono = (reste: number): boolean => reste < 0.25;

/**
 * La couleur d'un texte tirée d'une teinte qui peint aussi un aplat.
 *
 * Une ligne de bilan, une famille, une marque n'ont qu'une teinte, qui peint
 * la barre et écrit le chiffre. Pour la barre, le vert et le rouge vifs ; pour
 * le chiffre, leurs variantes `-texte`, lisibles sur un fond clair. Toute
 * autre teinte passe telle quelle. lib/a11y/rouge-vert-texte.test.ts exige ce
 * détour dès qu'un nom porte le vert ou le rouge brut jusqu'à un `color:`.
 */
export function enTexte<T extends string | undefined>(teinte: T): T {
  return teinte?.replace(/var\(--candy-(win|lose)\)/g, "var(--candy-$1-texte)") as T;
}

/** Les attributs posés sur <html>. La feuille de style les lit, rien d'autre. */
export const ATTRIBUTS = {
  fond: "data-fond",
  /** « clair » ou « sombre », déduit du fond : c'est lui qui choisit la variante d'une touche. */
  ton: "data-ton",
  touche: "data-touche",
  decor: "data-decor",
  /** La taille du texte, en pour cent — absente à 100 %. */
  texte: "data-taille-texte",
  /** « reduit » quand les animations sont réduites dans les Options — voir lib/a11y/mouvement.ts. */
  mouvement: "data-mouvement",
  /** La police choisie (« lisible », « luciole ») — absente pour celle d'origine. Voir POLICES. */
  police: "data-police",
} as const;

/**
 * La police très lisible : Atkinson Hyperlegible, dessinée par le Braille
 * Institute pour la basse vision — des lettres qu'on ne confond pas, I l 1,
 * O 0, b d p q. Utile aussi à qui lit avec une dyslexie.
 *
 * Chargée par la mise en page racine (next/font/google) SANS PRÉCHARGEMENT :
 * le navigateur ne télécharge une police que lorsqu'un élément l'emploie. Qui
 * ne coche pas ce réglage ne reçoit que les quelques lignes d'@font-face qui
 * la déclarent.
 *
 * Elle remplace `--font-sans` — le texte courant : énoncés, propositions,
 * boutons, réglages. Pas `--font-display` : les titres candy gardent Modak.
 * Ils sont grands, courts, et redisent ce que l'écran montre déjà ; leur
 * contour de quatre pixels a été réglé pour ces lettres gonflées, et sur les
 * fûts minces d'Atkinson il boucherait les contreformes qu'on cherche
 * justement à ouvrir. Geist reste en repli, pour un signe qu'Atkinson
 * n'aurait pas.
 */
export const POLICE_LISIBLE = { valeur: "lisible", variable: "--font-lisible" } as const;

/**
 * Luciole, l'autre police lisible : dessinée en France par le Centre
 * technique régional pour la déficience visuelle et le studio typographies.fr
 * pour les personnes malvoyantes — accents compris, ce qu'une police anglaise
 * soigne moins. Sous licence CC BY 4.0 : l'usage commercial est permis, à
 * condition de la créditer (page Accessibilité).
 *
 * Elle n'est ni chez Google Fonts ni en paquet : ses deux fichiers vivent
 * dans app/fonts/, chargés par next/font/local, sans préchargement non plus.
 */
export const POLICE_LUCIOLE = { valeur: "luciole", variable: "--font-luciole" } as const;

/** Les polices qu'on peut choisir à la place de celle d'origine (Geist). */
export const POLICES = [POLICE_LISIBLE, POLICE_LUCIOLE] as const;
export type PoliceId = "origine" | (typeof POLICES)[number]["valeur"];
export const estPolice = (v: unknown): v is (typeof POLICES)[number]["valeur"] => POLICES.some((p) => p.valeur === v);

/**
 * Les tailles du texte proposées, en pour cent de celle d'origine.
 *
 * LE TEXTE GRANDIT, PAS LA MISE EN PAGE. Agrandir la racine aurait tout fait
 * grandir — marges, figures, colonnes — sauf les points de rupture, que le
 * navigateur compte dans sa taille à lui : la royale gardait ses colonnes de
 * figures, devenues énormes, et les propositions s'écrivaient lettre par
 * lettre au milieu. C'est une échelle, `--echelle-texte`, que suivent les
 * tailles de texte (`feuilleDApparence`) ; le texte se replie dans des boîtes
 * qui gardent leur place. Pour tout agrandir, le zoom du navigateur reste là
 * — et à 200 %, le jeu tient (audit d'accessibilité du 20 novembre 2026).
 */
export const TAILLES_DE_TEXTE = [100, 115, 130, 150, 175, 200] as const;
export type TailleDeTexte = (typeof TAILLES_DE_TEXTE)[number];
export const estTailleDeTexte = (v: unknown): v is TailleDeTexte => TAILLES_DE_TEXTE.some((t) => t === v);

/**
 * Les tailles de texte de Tailwind qui suivent l'échelle, en rem — celles de
 * node_modules/tailwindcss/theme.css.
 *
 * Pas au-delà de 3xl : à partir de 4xl (36 px), c'est un grand titre, déjà du
 * grand texte. Doublés à 200 %, ils élargissaient les pages d'un téléphone
 * — « Accessibilité » mesurait 635 px sur 390 — et « Entraînement » passait
 * sous la carte de départ.
 */
const TAILLES_TAILWIND = [
  ["xs", 0.75],
  ["sm", 0.875],
  ["base", 1],
  ["lg", 1.125],
  ["xl", 1.25],
  ["2xl", 1.5],
  ["3xl", 1.875],
] as const;

/**
 * La feuille de style de l'apparence, dérivée des tableaux ci-dessus.
 *
 * Rendue une fois par la mise en page racine. Trois familles de règles :
 *
 * - un bloc par fond, sur `html[data-fond]` — le même élément que :root, donc
 *   `--candy-shadow`, qui se calcule sur `--foreground`, suit tout seul ;
 * - un bloc par touche, puis sa variante claire sur `[data-ton][data-touche]`
 *   — plus spécifique, elle l'emporte sur un fond clair quel que soit l'ordre ;
 * - un décor affiché, les autres absents : tous sont rendus par la scène,
 *   c'est la feuille qui choisit, avant la première image et sans attendre
 *   l'hydratation.
 */
export function feuilleDApparence(): string {
  const regles: string[] = [];
  const { fond: aFond, ton: aTon, touche: aTouche, decor: aDecor } = ATTRIBUTS;

  for (const f of FONDS) {
    if (f.id === FOND_PAR_DEFAUT) continue;
    regles.push(
      `html[${aFond}="${f.id}"]{--background:${f.fond};--foreground:${f.texte};--muted-foreground:${f.discret};--border:${f.bordure};--card:${f.carte};--accent:${f.accent};color-scheme:${f.clair ? "light" : "dark"}}`,
    );
  }

  const couleurs = ([or, magie]: readonly [string, string]) => `--candy-gold:${or};--candy-magic:${magie}`;
  const defaut = toucheDe(TOUCHE_PAR_DEFAUT);
  regles.push(`html[${aTon}="clair"]{${couleurs(defaut.clair)}}`);
  for (const t of TOUCHES) {
    if (t.id === TOUCHE_PAR_DEFAUT) continue;
    regles.push(`html[${aTouche}="${t.id}"]{${couleurs(t.sombre)}}`);
    regles.push(`html[${aTon}="clair"][${aTouche}="${t.id}"]{${couleurs(t.clair)}}`);
  }

  // Le rouge et le vert d'un petit texte, foncés sur un fond clair : voir
  // TEXTE_SUR_FOND_CLAIR.
  regles.push(`html[${aTon}="clair"]{--candy-lose-texte:${TEXTE_SUR_FOND_CLAIR.perdu};--candy-win-texte:${TEXTE_SUR_FOND_CLAIR.gagne}}`);
  // La barre de temps, foncée sur un fond clair : voir CHRONO_SUR_FOND_CLAIR.
  regles.push(`html[${aTon}="clair"]{--chrono:${CHRONO_SUR_FOND_CLAIR.court};--chrono-fin:${CHRONO_SUR_FOND_CLAIR.fin}}`);

  // Un titre sans couleur à lui prend celle du texte — sombre sur un fond
  // clair, sous un contour d'encre tout aussi sombre : les lettres se
  // bouchaient. Il prend alors celle des cartes, clair sous l'encre, comme sur
  // un fond sombre. Une couleur posée par le titre lui-même l'emporte.
  regles.push(`html[${aTon}="clair"] .candy-title{color:var(--card)}`);

  regles.push(`[data-decor-jeu]{display:none}`);
  regles.push(`html:not([${aDecor}]) [data-decor-jeu="${DECOR_PAR_DEFAUT}"]{display:contents}`);
  for (const d of DECORS) regles.push(`html[${aDecor}="${d.id}"] [data-decor-jeu="${d.id}"]{display:contents}`);

  // LA TAILLE DU TEXTE : une échelle, que suivent les tailles de texte de
  // Tailwind (et les petites tailles écrites en dur, voir ECHELLE_TEXTE) —
  // pas la racine. Voir TAILLES_DE_TEXTE.
  regles.push(`html{${TAILLES_TAILWIND.map(([nom, rem]) => `--text-${nom}:calc(${rem}rem * var(--echelle-texte, 1))`).join(";")}}`);
  for (const t of TAILLES_DE_TEXTE.slice(1)) regles.push(`html[${ATTRIBUTS.texte}="${t}"]{--echelle-texte:${t / 100}}`);
  // Agrandi, un mot peut dépasser l'écran d'un téléphone : il se coupe plutôt
  // que d'élargir la page.
  regles.push(`html[${ATTRIBUTS.texte}]{overflow-wrap:anywhere;hyphens:auto}`);

  // LA POLICE TRÈS LISIBLE : la variable du texte courant, que lisent le
  // corps de page et les règles qui la nomment. Voir POLICE_LISIBLE.
  for (const p of POLICES) regles.push(`html[${ATTRIBUTS.police}="${p.valeur}"]{--font-sans:var(${p.variable}), var(--font-geist-sans)}`);

  return regles.join("\n");
}

/** Les clés de stockage, que lib/settings.ts réexporte. */
export const CLES_D_APPARENCE = {
  fond: "duel-fond",
  touche: "duel-touche",
  decor: "duel-decor",
  texte: "duel-taille-texte",
  mouvement: "duel-mouvement",
  police: "duel-police",
} as const;

/**
 * Le script d'avant hydratation : pose les choix d'affichage sur <html>
 * avant la première image.
 *
 * Sans lui, la page s'afficherait en bonbon nuit puis basculerait au fond
 * choisi une fois React réveillé — un éclair violet à chaque chargement sur un
 * fond clair. Même principe que l'animation d'arrivée (app/layout.tsx).
 *
 * Une valeur inconnue — ancienne, ou écrite à la main — est ignorée : on
 * retombe sur le défaut plutôt que sur un attribut qu'aucune règle ne lit.
 */
export function scriptDApparence(): string {
  const tons = Object.fromEntries(FONDS.map((f) => [f.id, f.clair ? "clair" : "sombre"]));
  const touches = TOUCHES.map((t) => t.id);
  const decors = DECORS.map((d) => d.id);
  return [
    "try{",
    "var h=document.documentElement,s=localStorage;",
    `var t=${JSON.stringify(tons)},f=s.getItem(${JSON.stringify(CLES_D_APPARENCE.fond)});`,
    `if(t.hasOwnProperty(f)){h.setAttribute(${JSON.stringify(ATTRIBUTS.fond)},f);h.setAttribute(${JSON.stringify(ATTRIBUTS.ton)},t[f])}`,
    `var c=s.getItem(${JSON.stringify(CLES_D_APPARENCE.touche)});`,
    `if(${JSON.stringify(touches)}.indexOf(c)>=0)h.setAttribute(${JSON.stringify(ATTRIBUTS.touche)},c);`,
    `var d=s.getItem(${JSON.stringify(CLES_D_APPARENCE.decor)});`,
    `if(${JSON.stringify(decors)}.indexOf(d)>=0)h.setAttribute(${JSON.stringify(ATTRIBUTS.decor)},d);`,
    `var x=s.getItem(${JSON.stringify(CLES_D_APPARENCE.texte)});`,
    `if(${JSON.stringify(TAILLES_DE_TEXTE.slice(1).map(String))}.indexOf(x)>=0)h.setAttribute(${JSON.stringify(ATTRIBUTS.texte)},x);`,
    `if(s.getItem(${JSON.stringify(CLES_D_APPARENCE.mouvement)})==="reduit")h.setAttribute(${JSON.stringify(ATTRIBUTS.mouvement)},"reduit");`,
    `var p=s.getItem(${JSON.stringify(CLES_D_APPARENCE.police)});`,
    `if(${JSON.stringify(POLICES.map((x) => x.valeur))}.indexOf(p)>=0)h.setAttribute(${JSON.stringify(ATTRIBUTS.police)},p);`,
    "}catch{}",
  ].join("");
}
