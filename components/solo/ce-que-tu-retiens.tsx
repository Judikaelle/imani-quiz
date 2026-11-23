import { enTexte } from "@/lib/apparence";
import Link from "next/link";
import { NAV_FORWARD } from "@/lib/nav/transition";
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

/** Une famille, sa teinte et ce qu'elle veut dire. */
const FAMILLES = [
  {
    cle: "acquises",
    nom: "acquises",
    quoi: "Ratées un jour, justes la dernière fois.",
    teinte: "var(--candy-win)",
  },
  {
    cle: "resistent",
    nom: "résistent",
    quoi: "Fausses à la dernière rencontre.",
    teinte: "var(--candy-lose)",
  },
  {
    cle: "sues",
    nom: "sues",
    quoi: "Justes à chaque fois — tu les savais.",
    teinte: "var(--candy-p1)",
  },
] as const satisfies readonly { cle: keyof Retenues; nom: string; quoi: string; teinte: string }[];

export function CeQueTuRetiens({ retenues }: { retenues: Retenues }) {
  const { vues, revues, acquises, resistent } = retenues;

  if (vues === 0) {
    return (
      <div className="candy-card p-5">
        <h2 className="mb-2 font-black">Ce que tu retiens</h2>
        <p className="text-sm text-muted-foreground">
          Rien à dire encore. Ce bloc compare chaque question à la fois d&apos;avant : il lui faut une
          seconde rencontre pour avoir un avis.
        </p>
      </div>
    );
  }

  return (
    <div className="candy-card p-5">
      <h2 className="mb-1 font-black">Ce que tu retiens</h2>
      <p className="mb-4 text-xs text-muted-foreground">
        Sur {vues} question{vues > 1 ? "s" : ""} rencontrée{vues > 1 ? "s" : ""}, en duel comme à
        l&apos;entraînement.
      </p>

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
        {FAMILLES.map(({ cle, nom, quoi, teinte }) => (
          <div key={cle} className="flex items-baseline gap-3">
            <dd className="w-10 shrink-0 text-right text-xl font-black tabular-nums" style={{ color: enTexte(teinte) }}>
              {retenues[cle]}
            </dd>
            <dt className="flex min-w-0 flex-col">
              <span className="text-sm font-bold">{nom}</span>
              <span className="text-[calc(0.7rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">{quoi}</span>
            </dt>
          </div>
        ))}
      </dl>

      {/* Ce que le bloc ne sait pas, dit avant qu'on le déduise — la somme des
          trois familles couvre les questions vues, mais une seule rencontre ne
          prouve rien, et c'est `revues` qui dit sur quoi l'avis repose. */}
      <p className="mt-4 border-t-2 border-accent pt-3 text-[calc(0.7rem*var(--echelle-texte,1))] leading-relaxed text-muted-foreground">
        {revues === 0 ? (
          <>
            Aucune question n&apos;a encore été revue : tant qu&apos;une question n&apos;est pas retombée une
            seconde fois, personne ne peut dire si elle tient.
          </>
        ) : (
          <>
            {revues} question{revues > 1 ? "s" : ""} {revues > 1 ? "sont retombées" : "est retombée"} au moins
            deux fois — c&apos;est là-dessus que « retenir » veut dire quelque chose.
            {acquises > 0 && ` Tu en as rattrapé ${acquises}.`}
          </>
        )}
      </p>

      {resistent > 0 && (
        <Link
          href="/historique/questions?filtre=ratees"
          transitionTypes={[NAV_FORWARD]}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold transition hover:opacity-80"
          style={{ color: "var(--candy-lose-texte)" }}
        >
          Reprendre les {resistent} qui résistent →
        </Link>
      )}
    </div>
  );
}
