"use client";

import { useState } from "react";
import { expliquerSignalementsAction } from "@/app/signalements/actions";
import { useMesSignalements } from "@/components/signalement/use-mes-signalements";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import { avecMotif, MOTIFS, RAISON_MAX } from "@/lib/signalements/regles";

/**
 * L'écran de fin demande pourquoi.
 *
 * Les questions signalées pendant la partie, chacune avec un champ libre et
 * quelques motifs en un clic. Rien si l'on n'a rien signalé : l'écran de fin
 * n'a pas à rappeler une fonction qu'on n'a pas utilisée.
 *
 * La liste vient du serveur (voir useMesSignalements), et se relit à chaque
 * drapeau levé ou baissé ailleurs sur l'écran — le récapitulatif des
 * questions en porte aussi.
 */
export function ExpliquerSignalements({ partieId }: { partieId: string }) {
  const liste = useMesSignalements(partieId);
  // Seulement ce qu'on a tapé ici : le reste se lit dans ce que le serveur
  // connaît, et une relecture ne doit pas effacer une phrase en cours.
  const [raisons, setRaisons] = useState<Record<string, string>>({});
  const [etat, setEtat] = useState<"libre" | "envoi" | "envoye">("libre");

  if (!liste || liste.length === 0) return null;

  const ecrire = (questionId: string, texte: string) => {
    setRaisons((prec) => ({ ...prec, [questionId]: texte.slice(0, RAISON_MAX) }));
    if (etat === "envoye") setEtat("libre");
  };

  const envoyer = () => {
    setEtat("envoi");
    expliquerSignalementsAction(
      partieId,
      liste.map((s) => ({ questionId: s.questionId, raison: raisons[s.questionId] ?? s.raison ?? "" })),
    )
      .then(() => setEtat("envoye"))
      .catch((e: unknown) => {
        setEtat("libre");
        rapporterErreur(e, "expliquer ses signalements");
      });
  };

  return (
    <section
      aria-labelledby="titre-signalements"
      className="ui-arrivee candy-card mx-auto mt-10 flex w-full max-w-3xl flex-col gap-5 p-6"
      style={{ borderColor: "color-mix(in srgb, var(--candy-lose) 45%, var(--border))" }}
    >
      <div>
        <h2 id="titre-signalements" className="text-lg font-black">
          🚩 Tes signalements ({liste.length})
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Dis-nous ce qui ne va pas : on relit chaque question signalée. Laisser vide reste permis — on saura au moins
          laquelle a gêné.
        </p>
      </div>

      <ol className="flex flex-col gap-5">
        {liste.map((s) => {
          const texte = raisons[s.questionId] ?? s.raison ?? "";
          return (
            <li key={s.questionId} className="flex flex-col gap-2">
              <p className="text-sm font-bold">{s.enonce}</p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Motifs">
                {MOTIFS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => ecrire(s.questionId, avecMotif(texte, m))}
                    className="rounded-full border-2 border-border px-2.5 py-0.5 text-[0.7rem] font-bold text-muted-foreground hover:text-foreground"
                  >
                    {m}
                  </button>
                ))}
              </div>
              <textarea
                value={texte}
                onChange={(e) => ecrire(s.questionId, e.target.value)}
                maxLength={RAISON_MAX}
                rows={2}
                aria-label={`Pourquoi signaler : ${s.enonce}`}
                placeholder="Pourquoi ? Si la réponse est fausse, laquelle est juste ?"
                className="w-full resize-y rounded-2xl border-[3px] border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-foreground/35"
              />
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={envoyer}
          disabled={etat === "envoi"}
          className="candy-btn px-6 py-2.5 text-sm text-white disabled:opacity-60"
          style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
        >
          {etat === "envoi" ? "Envoi…" : "Envoyer"}
        </button>
        <p role="status" className="text-xs font-bold" style={{ color: "var(--candy-win)" }}>
          {etat === "envoye" ? "Merci ! C'est transmis à l'équipe." : ""}
        </p>
      </div>
    </section>
  );
}
