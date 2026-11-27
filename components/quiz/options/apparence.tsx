"use client";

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
  const fond = useReglage(readFond, FOND_PAR_DEFAUT);
  const touche = useReglage(readTouche, TOUCHE_PAR_DEFAUT);
  const decor = useReglage(readDecor, DECOR_PAR_DEFAUT);
  const toucheChoisie = TOUCHES.find((t) => t.id === touche) ?? TOUCHES[0];

  return (
    <section className="candy-card flex flex-col gap-6 p-6">
      <h2 className="text-lg font-black">Apparence</h2>

      <div className="flex flex-col gap-4">
        <Titre>Fond</Titre>
        <GroupeDeFonds titre="Sombres" fonds={FONDS.filter((f) => !f.clair)} fond={fond} touche={touche} />
        <GroupeDeFonds titre="Clairs" fonds={FONDS.filter((f) => f.clair)} fond={fond} touche={touche} />
      </div>

      <hr className="border-t-2 border-border" />

      <div className="flex flex-col gap-3">
        <Titre>Touche de couleur</Titre>
        <div role="group" aria-label="Touche de couleur" className="flex flex-wrap gap-3">
          {TOUCHES.map((t) => {
            const [a, b] = couleursDeTouche(t.id, fond);
            const actif = t.id === touche;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => writeTouche(t.id)}
                aria-pressed={actif}
                aria-label={t.nom}
                title={t.nom}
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
        <p className="text-xs text-muted-foreground">{toucheChoisie.nom}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Elle colore les titres, les choix et le décor. Les couleurs de chaque place à table et du verdict, elles, ne changent pas :
          elles doivent dire la même chose sur tous les écrans.
        </p>
      </div>

      <hr className="border-t-2 border-border" />

      <div className="flex flex-col gap-3">
        <Titre>Décor en arrière-plan</Titre>
        <div role="group" aria-label="Décor en arrière-plan" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
                <span className="text-sm font-bold">{d.nom}</span>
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
  fonds,
  fond,
  touche,
}: {
  titre: string;
  fonds: readonly (typeof FONDS)[number][];
  fond: FondId;
  touche: ToucheId;
}) {
  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">{titre}</p>
      <div role="group" aria-label={`Fonds ${titre.toLowerCase()}`} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
              <span className="text-sm font-bold">{f.nom}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
