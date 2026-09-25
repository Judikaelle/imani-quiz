/**
 * La matière d'un sticker.
 *
 * Blanc, c'est le vinyle d'origine : l'encre est posée sur un fond blanc, et
 * un liseré blanc dessine la découpe. Transparent, c'est le vinyle cristal :
 * là où le blanc était, on voit ce qu'il y a dessous — les rayons, le mot et
 * le bandeau restent imprimés, et seul un reflet dit qu'il y a une matière.
 *
 * Pur, sans React ni CSS : le profil le valide, le Banc le propose, la carte
 * en fait une classe (`sticker--vinyle-…`, dans app/globals.css).
 */
export const VINYLES = [
  { id: "blanc", nom: "vinyle blanc" },
  { id: "transparent", nom: "vinyle transparent" },
] as const;

export type Vinyle = (typeof VINYLES)[number]["id"];

export function estUnVinyle(valeur: unknown): valeur is Vinyle {
  return VINYLES.some((v) => v.id === valeur);
}
