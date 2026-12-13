"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { enTexte } from "@/lib/apparence";
import Link from "next/link";
import { NAV_FORWARD } from "@/lib/nav/transition";
import type { Dictionnaire } from "@/lib/i18n/fr";
import type { Retenues } from "@/lib/solo/retenues";

/**
 * Ce qui tient, et ce qui ne tient pas encore.
 *
 * L'écran disait combien de questions on avait justes par séance. C'est un
 * score, pas un apprentissage : dix sur dix sur ce qu'on savait déjà
 * n'apprend rien, et quatre sur dix dont trois qu'on ratait la semaine
 * dernière en apprend beaucoup.
 *
 * LE BLOC NE CACHE PAS CE QU'IL IGNORE. Une question vue une fois ne dit rien
 * — on la savait peut-être, on l'a peut-être devinée — et la ranger avec les
 * acquises gonflerait le seul chiffre qui compte. Elle est donc comptée à
 * part, et la phrase du bas le dit en toutes lettres.
 *
 * Trois familles, une barre, et une porte vers ce qui résiste : ce qu'on
 * regarde ici doit mener à ce qu'on peut en faire, sans quoi c'est un tableau
 * de bord de plus.
 */

/** Une famille et sa teinte ; son nom et ce qu'elle veut dire sont dans le dictionnaire. */
const FAMILLES = [
  { cle: "acquises", teinte: "var(--candy-win)" },
  { cle: "resistent", teinte: "var(--candy-lose)" },
  { cle: "sues", teinte: "var(--candy-p1)" },
] as const satisfies readonly { cle: keyof Retenues & keyof Dictionnaire["solo"]["retenu"]["familles"]; teinte: string }[];

export function CeQueTuRetiens({ retenues, lienVersLesErreurs }: { retenues: Retenues; lienVersLesErreurs: boolean }) {
  const t = useT().solo.retenu;
  const { vues, revues, acquises, resistent } = retenues;

  if (vues === 0) {
    return (
      <div className="candy-card p-5">
        <h2 className="mb-2 font-black">{t.titre}</h2>
        <p className="text-sm text-muted-foreground">{t.vide}</p>
      </div>
    );
  }

  return (
    <div className="candy-card p-5">
      <h2 className="mb-1 font-black">{t.titre}</h2>
      <p className="mb-4 text-xs text-muted-foreground">{t.rencontrees(vues)}</p>

      {/* Une seule barre plutôt que trois jauges : ce sont des parts d'un même
          tout, et c'est leur rapport qu'on lit d'un coup d'œil. */}
      <div
        aria-hidden="true"
        className="mb-4 flex h-3 w-full overflow-hidden rounded-full"
        style={{ background: "var(--accent)" }}
      >
        {FAMILLES.map(({ cle, teinte }) =>
          retenues[cle] === 0 ? null : (
            <span key={cle} style={{ flex: retenues[cle], background: teinte }} />
          ),
        )}
      </div>

      <dl className="flex flex-col gap-2.5">
        {FAMILLES.map(({ cle, teinte }) => (
          <div key={cle} className="flex items-baseline gap-3">
            <dd className="w-10 shrink-0 text-right text-xl font-black tabular-nums" style={{ color: enTexte(teinte) }}>
              {retenues[cle]}
            </dd>
            <dt className="flex min-w-0 flex-col">
              <span className="text-sm font-bold">{t.familles[cle].nom}</span>
              <span className="text-[calc(0.7rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">{t.familles[cle].quoi}</span>
            </dt>
          </div>
        ))}
      </dl>

      {/* Ce que le bloc ne sait pas, dit avant qu'on le déduise — la somme des
          trois familles couvre les questions vues, mais une seule rencontre ne
          prouve rien, et c'est `revues` qui dit sur quoi l'avis repose. */}
      <p className="mt-4 border-t-2 border-accent pt-3 text-[calc(0.7rem*var(--echelle-texte,1))] leading-relaxed text-muted-foreground">
        {revues === 0 ? (
          t.aucuneRevue
        ) : (
          <>
            {t.revues(revues)}
            {acquises > 0 && ` ${t.rattrape(acquises)}`}
          </>
        )}
      </p>

      {resistent > 0 && lienVersLesErreurs && (
        <Link
          href="/historique/questions?filtre=ratees"
          transitionTypes={[NAV_FORWARD]}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold transition hover:opacity-80"
          style={{ color: "var(--candy-lose-texte)" }}
        >
          {t.reprendre(resistent)}
        </Link>
      )}
    </div>
  );
}
