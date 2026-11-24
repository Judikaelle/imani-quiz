import type { BilanAffiche, EntreeAffichee } from "@/components/debug/astuces-de-lot";
import { bilanDuLot, entreesDeLaVue, type Vue, VUES } from "./application";
import { LOTS_D_ASTUCES } from "./astuces";
import { lireEtats, lireSorts } from "./sort-des-astuces";

/** Vingt cartes par page : chacune porte deux textes longs et trois boutons. */
export const ENTREES_PAR_PAGE = 20;

/**
 * Ce que Debug › Astuces affiche : le bilan de chaque lot, puis une page de
 * la vue demandée. Sans lot dans l'adresse, on ouvre le premier qui a encore
 * quelque chose à trancher.
 */
export async function chargerLaRelecture(lotDemande: string | undefined, vueDemandee: string | undefined, page: number) {
  const sortsParLot = new Map(await Promise.all(LOTS_D_ASTUCES.map(async (l) => [l.numero, await lireSorts(l.numero)] as const)));
  const bilans: BilanAffiche[] = LOTS_D_ASTUCES.map((l) => ({
    numero: l.numero,
    auteur: l.auteur,
    ...bilanDuLot(l.entrees, sortsParLot.get(l.numero)!),
  }));

  const demande = LOTS_D_ASTUCES.find((l) => String(l.numero) === lotDemande);
  const lot = demande ?? LOTS_D_ASTUCES.find((l) => bilans.find((b) => b.numero === l.numero)!.aTrancher > 0) ?? LOTS_D_ASTUCES[0];
  const vue: Vue = VUES.includes(vueDemandee as Vue) ? (vueDemandee as Vue) : "a-trancher";
  const sorts = sortsParLot.get(lot.numero)!;

  const toutes = entreesDeLaVue(lot.entrees, sorts, vue);
  const pages = Math.max(1, Math.ceil(toutes.length / ENTREES_PAR_PAGE));
  const ici = Math.min(page, pages);
  const morceau = toutes.slice((ici - 1) * ENTREES_PAR_PAGE, ici * ENTREES_PAR_PAGE);
  const etats = await lireEtats(morceau.map((e) => e.id));

  const entrees: EntreeAffichee[] = morceau.map((rendue) => {
    const q = etats.get(rendue.id);
    const s = sorts.get(rendue.id);
    return {
      rendue,
      question: q ? { enonce: q.question, reponse: q.answer, explication: q.explanation, astuce: q.mnemonic } : null,
      sort: s
        ? {
            decision: s.decision,
            astuce: s.astuce,
            information: s.information,
            username: s.username,
            decideeLeMs: s.decideeLe?.getTime() ?? null,
            appliqueeLeMs: s.appliqueeLe?.getTime() ?? null,
          }
        : null,
    };
  });

  return { bilans, lot: lot.numero, vue, entrees, total: toutes.length, page: ici, pages };
}
