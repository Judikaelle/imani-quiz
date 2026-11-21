/**
 * Laquelle des manettes branchées écouter.
 *
 * `navigator.getGamepads()` rend un tableau à trous, et sous Linux une seule
 * manette physique s'y présente souvent deux fois : le périphérique réel, et
 * un doublon muet — pilote concurrent, couche Steam Input, ou emplacement
 * laissé par une manette débranchée. Prendre la première entrée non nulle
 * revenait à jouer à pile ou face, et quand le doublon tombait en premier la
 * manette semblait morte. Débrancher puis rebrancher rebattait les index :
 * c'est ce qui donnait l'illusion d'une réparation.
 *
 * On choisit donc par les faits : la dernière manette à avoir appuyé sur un
 * bouton. Un doublon muet n'appuie jamais, et sort de lui-même. Les axes ne
 * comptent pas dans ce choix — un stick qui dérive, sur un périphérique
 * fantôme, désignerait le mauvais.
 */
export interface ManetteLue {
  index: number;
  mapping: string;
  buttons: readonly { pressed: boolean }[];
}

/** Un bouton enfoncé, quel qu'il soit — c'est ce qui prouve qu'on tient cette manette-là. */
export function aUnBoutonEnfonce(pad: ManetteLue): boolean {
  return pad.buttons.some((b) => b?.pressed);
}

/**
 * @param pads    les manettes branchées, trous déjà retirés
 * @param dernier l'index de la dernière manette ayant appuyé, ou null
 * @returns l'index à écouter, ou null s'il n'y a rien à écouter
 */
export function choisirManette(pads: ManetteLue[], dernier: number | null): number | null {
  if (pads.length === 0) return null;
  // Une seule branchée : aucun doute à lever, et attendre un appui priverait
  // de la navigation au stick tant qu'aucun bouton n'a été touché.
  if (pads.length === 1) return pads[0].index;

  const actives = pads.filter(aUnBoutonEnfonce);
  if (actives.length > 0) return actives[0].index;

  // Personne n'appuie à cet instant : on garde celle qui appuyait avant.
  if (dernier !== null && pads.some((p) => p.index === dernier)) return dernier;

  // Rien ne s'est encore manifesté : le mapping standard est le pari le moins
  // mauvais, un doublon exotique s'annonçant rarement comme tel.
  return (pads.find((p) => p.mapping === "standard") ?? pads[0]).index;
}

/**
 * Où poser le curseur en arrivant sur un écran.
 *
 * Le premier élément du document n'est pas le premier de la page : la barre
 * système — retour, menu, volume, plein écran — est rendue avant le contenu.
 * Le curseur s'y posait donc, et il fallait redescendre pour atteindre ce
 * qu'on était venu faire. Ces boutons restent atteignables à la croix
 * directionnelle ; ils ne sont simplement plus le point d'entrée.
 *
 * Rien n'est renvoyé tant que le contenu n'offre pas de cible. C'est
 * volontaire : un écran qui vient d'être demandé n'a pas encore rendu ses
 * boutons, et se rabattre alors sur la barre système y plantait le curseur
 * pour de bon — au point d'atterrir sur « Quitter » pendant une question. En
 * ne choisissant rien, on laisse la reprise réessayer à l'image suivante.
 *
 * Un élément marqué n'est jamais l'entrée, même seul à l'écran : pendant la
 * lecture, le drapeau « Signaler » était le seul élément du contenu, la
 * manette s'y posait d'office, et un appui sur A signalait la question. Il
 * reste atteignable à la croix ; on ne fait que ne plus y entrer.
 *
 * @param declaree      la cible que l'écran désigne, s'il en désigne une
 * @param dansLeContenu les éléments focalisables du repère principal, dans l'ordre
 * @param pasDEntree    vrai pour un élément qui ne doit jamais recevoir l'entrée
 */
export function choisirEntree<T>(
  declaree: T | null,
  dansLeContenu: T[],
  pasDEntree: (el: T) => boolean = () => false,
): T | null {
  if (declaree) return declaree;
  return dansLeContenu.find((el) => !pasDEntree(el)) ?? null;
}

/**
 * Une meilleure cible vient d'apparaître : faut-il y déplacer le curseur ?
 *
 * Oui, mais seulement si le curseur est encore là où on l'avait posé
 * nous-mêmes. Pendant le décompte d'une question, les propositions sont
 * désactivées et le curseur se pose ailleurs ; quand elles s'activent, il doit
 * les rejoindre. Mais dès que la personne a bougé, sa position lui appartient
 * — la lui prendre sous les doigts serait pire que le défaut qu'on corrige.
 */
export function doitReprendreEntree<T>(actif: T | null, poseParDefaut: T | null, mieux: T | null): boolean {
  if (actif === null || poseParDefaut === null) return false;
  if (actif !== poseParDefaut) return false;
  return mieux !== null && mieux !== actif;
}

/**
 * Rien n'a le curseur, et la personne pousse la croix : où le poser ?
 *
 * La direction ne dit rien, faute de point de départ. On prenait le premier
 * élément du document, soit « Aller au menu principal » dans la barre
 * système. Pendant la lecture d'une question, le contenu n'offre que le
 * drapeau « Signaler », qui n'est jamais une entrée. Une dérive de stick
 * posait donc le curseur sur la barre, et les propositions, à leur arrivée,
 * ne le reprenaient plus : la personne avait « bougé ». Audit d'accessibilité
 * du 20 novembre 2026.
 *
 * On entre donc par l'entrée du contenu, comme la reprise. S'il n'y en a pas
 * encore mais que le contenu a des éléments, on ne fait rien et on attend.
 * La barre ne sert de point de départ qu'à un écran qui n'a rien d'autre.
 *
 * @param entree        l'entrée du contenu (voir choisirEntree), ou null
 * @param contenuSansCible vrai si le contenu n'a aucun élément focalisable
 * @param premier       le premier élément focalisable du document
 */
export function departSansCurseur<T>(entree: T | null, contenuSansCible: boolean, premier: T | null): T | null {
  if (entree !== null) return entree;
  return contenuSansCible ? premier : null;
}
