"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { expliquerSignalementsAction } from "@/app/signalements/actions";
import { useMesSignalements } from "@/components/signalement/use-mes-signalements";
import { Modale } from "@/components/ui/modale";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import { avecMotif, MOTIFS, RAISON_MAX, RAISON_MIN } from "@/lib/signalements/regles";

/**
 * L'écran de fin demande pourquoi — dans une fenêtre, par-dessus.
 *
 * C'ÉTAIT UNE CARTE DANS LE FLUX, et elle se manquait : le récapitulatif est
 * long, on y lit ses réponses, on clique « Une autre séance », et la carte
 * passait sous le pli sans qu'on la voie. Une fenêtre s'ouvre devant, une
 * seule fois, dès que la liste arrive — on répond, ou on ferme, et le bouton
 * reste là pour y revenir.
 *
 * Rien si l'on n'a rien signalé : l'écran de fin n'a pas à rappeler une
 * fonction qu'on n'a pas utilisée, et surtout pas en ouvrant une fenêtre.
 *
 * La liste vient du serveur (voir useMesSignalements), et se relit à chaque
 * drapeau levé ou baissé ailleurs sur l'écran — le récapitulatif des
 * questions en porte aussi. Un drapeau levé pendant que la fenêtre est fermée
 * ne la rouvre pas : on vient de la fermer, la rouvrir serait la lui remettre
 * dans les mains.
 */
export function ExpliquerSignalements({ partieId }: { partieId: string }) {
  const t = useT().signalement;
  const liste = useMesSignalements(partieId);
  // Seulement ce qu'on a tapé ici : le reste se lit dans ce que le serveur
  // connaît, et une relecture ne doit pas effacer une phrase en cours.
  const [raisons, setRaisons] = useState<Record<string, string>>({});
  const [etat, setEtat] = useState<"libre" | "envoi" | "envoye">("libre");
  const [ouverte, setOuverte] = useState(false);
  /**
   * L'ouverture d'office n'a lieu qu'une fois, à la première liste non vide.
   *
   * Un état et non une référence : la liste arrive après le premier rendu, et
   * c'est pendant un rendu qu'on en décide — même motif que le menu de pause
   * et son dernier chemin.
   */
  const [dejaOuverte, setDejaOuverte] = useState(false);

  if (liste && liste.length > 0 && !dejaOuverte) {
    setDejaOuverte(true);
    setOuverte(true);
  }

  if (!liste || liste.length === 0) return null;

  const ecrire = (questionId: string, texte: string) => {
    setRaisons((prec) => ({ ...prec, [questionId]: texte.slice(0, RAISON_MAX) }));
    if (etat === "envoye") setEtat("libre");
  };

  const manque = (texte: string) => Math.max(0, RAISON_MIN - texte.replace(/\s+/g, " ").trim().length);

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

  const titre = t.titreDeLaListe(liste.length);
  return (
    <>
      {/* Le bouton reste après la fermeture : c'est par lui qu'on revient, et
          c'est lui qui dit qu'il reste quelque chose à dire. */}
      <div className="ui-arrivee mx-auto mt-10 flex w-full max-w-3xl flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setOuverte(true)}
          data-ouvrir-signalements=""
          className="candy-btn px-5 py-2.5 text-sm font-black"
          style={{
            background: "color-mix(in srgb, var(--candy-lose) 18%, var(--card))",
            borderColor: "color-mix(in srgb, var(--candy-lose) 55%, var(--border))",
            color: "var(--foreground)",
          }}
        >
          {titre}
        </button>
        <p className="text-xs text-muted-foreground">
          {etat === "envoye" ? t.merci : t.invite}
        </p>
      </div>

      <Modale titre={titre} ouverte={ouverte} onFermer={() => setOuverte(false)}>
        <div className="flex flex-col gap-5">
          <p className="text-xs text-muted-foreground">{t.inviteLongue}</p>

          <ol className="flex flex-col gap-5">
            {liste.map((s) => {
              const texte = raisons[s.questionId] ?? s.raison ?? "";
              return (
                <li key={s.questionId} className="flex flex-col gap-2">
                  <p className="text-sm font-bold">{s.enonce}</p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.motifsAria}>
                    {MOTIFS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => ecrire(s.questionId, avecMotif(texte, t.motifs[m]))}
                        className="rounded-full border-2 border-border px-2.5 py-0.5 text-[calc(0.7rem*var(--echelle-texte,1))] font-bold text-muted-foreground hover:text-foreground"
                      >
                        {t.motifs[m]}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={texte}
                    onChange={(e) => ecrire(s.questionId, e.target.value)}
                    maxLength={RAISON_MAX}
                    rows={2}
                    aria-label={t.pourquoiAria(s.enonce)}
                    placeholder={t.pourquoi}
                    className="w-full resize-y rounded-2xl border-[3px] border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-foreground/35"
                  />
                  {manque(texte) > 0 && <p className="text-xs font-bold text-muted-foreground">{t.encore(manque(texte))}</p>}
                </li>
              );
            })}
          </ol>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={envoyer}
              // Rien ne part tant qu'aucune raison n'est assez longue : le serveur les ignorerait.
              disabled={etat === "envoi" || liste.every((s) => manque(raisons[s.questionId] ?? s.raison ?? "") > 0)}
              className="candy-btn px-6 py-2.5 text-sm text-[var(--candy-ink)] disabled:opacity-60"
              style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
            >
              {etat === "envoi" ? t.envoi : t.envoyer}
            </button>
            <button
              type="button"
              onClick={() => setOuverte(false)}
              className="rounded-full border-2 border-border px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              {t.plusTard}
            </button>
            <p role="status" className="text-xs font-bold" style={{ color: "var(--candy-win-texte)" }}>
              {etat === "envoye" ? t.merci : ""}
            </p>
          </div>
        </div>
      </Modale>
    </>
  );
}
