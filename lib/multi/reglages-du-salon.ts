/**
 * Les crans des réglages d'une partie à plusieurs.
 *
 * Les écrans de création les écrivaient chacun pour soi — `[10, 15, 20, 30]`
 * quatre fois — et le salon les reprenait pour sa fenêtre « Modifier ». Depuis
 * le 30 octobre 2026, la configuration s'est fondue dans le salon, qui les
 * porte en tuiles (components/multi/tuiles-du-salon.tsx) : une seule liste,
 * pour qu'aucun écran ne propose un temps que la partie ne connaît pas.
 *
 * Pur, sans base ni écran : importable d'un test comme d'un composant.
 */
export const CRANS: { questions: readonly number[]; temps: readonly number[]; vies: readonly number[] } = {
  questions: [5, 10, 15, 20],
  temps: [10, 15, 20, 30],
  vies: [1, 2, 3, 5],
};

/**
 * Les crans, la valeur actuelle comprise.
 *
 * Une partie créée par le mode debug ou un parcours peut avoir trois
 * questions, ou un chrono de 25 s : sans ce cran de plus, la tuile n'aurait
 * rien d'allumé. Rangée à sa place parmi des nombres, au bout sinon.
 */
export function cransAvec<T extends string | number>(options: readonly T[], valeur: T): T[] {
  if (options.includes(valeur)) return [...options];
  const tous = [...options, valeur];
  return tous.every((o) => typeof o === "number") ? (tous as number[]).sort((a, b) => a - b) as T[] : tous;
}
