"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import {
  couleursDeTouche,
  DECOR_PAR_DEFAUT,
  DECORS,
  FOND_PAR_DEFAUT,
  FONDS,
  type FondId,
  TOUCHE_PAR_DEFAUT,
  type ToucheId,
  TOUCHES,
} from "@/lib/apparence";
import { readDecor, readFond, readTouche, writeDecor, writeFond, writeTouche } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/**
 * La rubrique Apparence : le fond, la touche de couleur, le décor.
 *
 * Chaque choix s'applique à l'instant — l'écran Options est lui-même peint
 * par ces réglages, et c'est le meilleur aperçu qui soit. Les vignettes des
 * fonds montrent en plus la touche en cours, dans la variante que ce fond lui
 * donnerait : on voit l'accord avant de le choisir.
 */
export function SectionApparence() {
  const t = useT().options;
  const fond = useReglage(readFond, FOND_PAR_DEFAUT);
  const touche = useReglage(readTouche, TOUCHE_PAR_DEFAUT);
  const decor = useReglage(readDecor, DECOR_PAR_DEFAUT);
  const toucheChoisie = TOUCHES.find((x) => x.id === touche) ?? TOUCHES[0];

  return (
    <section className="candy-card flex flex-col gap-6 p-6">
      <h2 className="text-lg font-black">{t.apparence.titre}</h2>

      <div className="flex flex-col gap-4">
        <Titre>{t.apparence.fond}</Titre>
        <GroupeDeFonds titre={t.apparence.sombres} groupe={t.apparence.fondsSombres} fonds={FONDS.filter((f) => !f.clair)} fond={fond} touche={touche} />
        <GroupeDeFonds titre={t.apparence.clairs} groupe={t.apparence.fondsClairs} fonds={FONDS.filter((f) => f.clair)} fond={fond} touche={touche} />
      </div>

      <hr className="border-t-2 border-border" />

      <div className="flex flex-col gap-3">
        <Titre>{t.apparence.touche}</Titre>
        <div role="group" aria-label={t.apparence.touche} className="flex flex-wrap gap-3">
          {TOUCHES.map((x) => {
            const [a, b] = couleursDeTouche(x.id, fond);
            const actif = x.id === touche;
            const nom = t.touches[x.id];
            return (
              <button
                key={x.id}
                type="button"
                onClick={() => writeTouche(x.id)}
                aria-pressed={actif}
                aria-label={nom}
                title={nom}
                className="size-12 rounded-full transition-transform hover:-translate-y-0.5"
                style={{
                  background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)`,
                  // L'anneau est tracé à part du focus, en couleur de texte :
                  // en or, il se confondrait avec la touche qu'il entoure.
                  boxShadow: actif
                    ? "0 0 0 3px var(--background), 0 0 0 6px var(--foreground)"
                    : "0 0 0 3px color-mix(in srgb, var(--foreground) 12%, transparent)",
                }}
              />
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">{t.touches[toucheChoisie.id]}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t.apparence.toucheAide}
        </p>
      </div>

      <hr className="border-t-2 border-border" />

      <div className="flex flex-col gap-3">
        <Titre>{t.apparence.decor}</Titre>
        <div role="group" aria-label={t.apparence.decor} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DECORS.map((d) => {
            const actif = d.id === decor;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => writeDecor(d.id)}
                aria-pressed={actif}
                className="flex flex-col items-center gap-1.5 rounded-2xl border-[3px] px-2 py-3 transition-transform hover:-translate-y-0.5"
                style={{
                  borderColor: actif ? "var(--candy-gold)" : "var(--border)",
                  background: actif ? "color-mix(in srgb, var(--candy-gold) 10%, var(--card))" : "transparent",
                }}
              >
                <span className="text-3xl leading-none" aria-hidden="true">
                  {d.embleme ?? "🚫"}
                </span>
                <span className="text-sm font-bold">{t.decors[d.id]}</span>
                <span className="text-base leading-none tracking-widest opacity-70" aria-hidden="true">
                  {d.semis.slice(0, 3).join("")}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Titre({ children }: { children: React.ReactNode }) {
  return <p className="text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.2em] text-muted-foreground">{children}</p>;
}

function GroupeDeFonds({
  titre,
  groupe,
  fonds,
  fond,
  touche,
}: {
  titre: string;
  /** Le nom du groupe pour le lecteur d'écran. */
  groupe: string;
  fonds: readonly (typeof FONDS)[number][];
  fond: FondId;
  touche: ToucheId;
}) {
  const t = useT().options.fonds;
  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">{titre}</p>
      <div role="group" aria-label={groupe} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {fonds.map((f) => {
          const actif = f.id === fond;
          const [a, b] = couleursDeTouche(touche, f.id);
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => writeFond(f.id)}
              aria-pressed={actif}
              className="flex flex-col gap-2 rounded-2xl border-[3px] p-2 text-center transition-transform hover:-translate-y-0.5"
              style={{
                borderColor: actif ? "var(--candy-gold)" : "var(--border)",
                background: "var(--card)",
              }}
            >
              {/* La vignette peint le fond avec ses propres couleurs, pas
                  celles de la page : c'est ce qu'on choisit qui se montre. */}
              <span
                aria-hidden="true"
                className="flex h-14 items-center justify-between rounded-xl px-3"
                style={{ background: f.fond, border: `2px solid ${f.bordure}` }}
              >
                <span className="h-7 w-10 rounded-md" style={{ background: f.carte, boxShadow: `0 3px 0 ${f.bordure}` }} />
                <span className="size-5 rounded-full" style={{ background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }} />
              </span>
              <span className="text-sm font-bold">{t[f.id]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
