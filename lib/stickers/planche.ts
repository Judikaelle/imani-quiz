import type { ReactNode } from "react";

/**
 * La planche : là où restent les stickers dont le support a quitté l'écran.
 *
 * Un sticker ne s'en va plus tout seul — seul un joueur le décolle. Mais il
 * est souvent collé SUR quelque chose qui, lui, s'en va : une tuile quand la
 * scène du projecteur change, le projecteur entier quand la partie se
 * termine. Il s'en détache alors, et reste posé à l'écran, au même endroit,
 * jusqu'à ce qu'on le décolle — même sur l'écran suivant. La couche qui les
 * peint est montée à la racine (components/stickers/planche.tsx) : elle
 * survit à la navigation.
 *
 * La planche retient aussi ce qui a déjà été décollé, pour la session : un
 * écran qui repeint la même scène ne doit pas recoller un sticker qu'on
 * vient d'enlever, ni doubler celui qui s'est détaché.
 *
 * Un petit magasin plutôt qu'un contexte, même raison que lib/nav/partie.ts :
 * ceux qui détachent et la couche qui peint n'ont pas d'ancêtre commun.
 */
export interface StickerDetache {
  /** Unique pour la session : la question, l'endroit, le titre. */
  id: string;
  /** Le centre de sa boîte, en pixels de la fenêtre, au moment du détachement. */
  centre: { x: number; y: number };
  /** Sa taille de mise en page — hors rotation, qu'il porte lui-même. */
  largeur: number;
  hauteur: number;
  /** Ce qu'on voit, sans son animation d'arrivée : il est déjà posé. */
  rendu: ReactNode;
  /** Le dos qu'il montre en se décollant. */
  dos: "papier" | "envers";
  /** Pour les lecteurs d'écran : ce qu'est ce sticker. */
  libelle: string;
}

let detaches: readonly StickerDetache[] = [];
const decolles = new Set<string>();
const abonnes = new Set<() => void>();

function prevenir() {
  for (const f of abonnes) f();
}

/** Pose un sticker sur la planche — une seule fois par identifiant. */
export function detacher(sticker: StickerDetache): void {
  if (connu(sticker.id)) return;
  detaches = [...detaches, sticker];
  prevenir();
}

/** Un sticker a été décollé, d'où qu'il soit : il ne revient plus de la session. */
export function marquerDecolle(id: string): void {
  decolles.add(id);
  if (detaches.some((s) => s.id === id)) {
    detaches = detaches.filter((s) => s.id !== id);
    prevenir();
  }
}

/**
 * Ce sticker a-t-il déjà quitté son support — décollé, ou posé sur la planche ?
 * Un écran qui le repeindrait le doublerait, ou ressusciterait ce qu'on a enlevé.
 */
export function connu(id: string): boolean {
  return decolles.has(id) || detaches.some((s) => s.id === id);
}

export function lirePlanche(): readonly StickerDetache[] {
  return detaches;
}

export function abonnerPlanche(f: () => void): () => void {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
}

/**
 * Les marges sont-elles prises par l'écran ? La royale y range ses colonnes de
 * figures, d'un bord à l'autre : ses stickers retournent dans la pile de la
 * barre plutôt que de couvrir quelqu'un — voir lib/stickers/marges.ts.
 */
let preneurs = 0;

/** Prend les marges tant que l'écran est là ; la fonction rendue les rend. */
export function prendreLesMarges(): () => void {
  preneurs++;
  prevenir();
  let rendu = false;
  return () => {
    if (rendu) return;
    rendu = true;
    preneurs--;
    prevenir();
  };
}

export function margesLibres(): boolean {
  return preneurs === 0;
}

/**
 * On a quitté la partie : la planche se vide. Ses stickers passaient d'un
 * écran de jeu au suivant, c'est voulu ; mais aussi jusqu'au menu, où ils
 * couvraient l'accueil de part et d'autre — Pierre, le 30 octobre 2026.
 * Comptés comme décollés : rouvrir la partie depuis l'Historique ne les
 * recolle pas.
 */
export function rangerLaPlanche(): void {
  if (detaches.length === 0) return;
  for (const s of detaches) decolles.add(s.id);
  detaches = [];
  prevenir();
}

/** Pour les tests : repartir d'une planche vide. */
export function viderPlanche(): void {
  detaches = [];
  decolles.clear();
  prevenir();
}
