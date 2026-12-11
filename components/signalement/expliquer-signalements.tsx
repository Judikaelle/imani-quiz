"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { expliquerSignalementsAction } from "@/app/signalements/actions";
import { useMesSignalements } from "@/components/signalement/use-mes-signalements";
import { Modale } from "@/components/ui/modale";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import { signalementSuivant } from "@/lib/signalements/file";
import { avecMotif, MOTIFS, RAISON_MAX, RAISON_MIN } from "@/lib/signalements/regles";

/** Le temps de lire « Signalement envoyé ! » avant que le suivant arrive. */
const VALIDATION_MS = 1800;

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
 *
 * UN SIGNALEMENT À LA FOIS (11 décembre 2026) : « Envoyer » part pour celui
 * qu'on a sous les yeux, un écran de validation le confirme, puis le suivant
 * arrive tout seul ; après le dernier, la fenêtre se ferme. Voir
 * lib/signalements/file.ts.
 */
export function ExpliquerSignalements({ partieId }: { partieId: string }) {
  const t = useT().signalement;
  const liste = useMesSignalements(partieId);
  // Seulement ce qu'on a tapé ici : le reste se lit dans ce que le serveur
  // connaît, et une relecture ne doit pas effacer une phrase en cours.
  const [raisons, setRaisons] = useState<Record<string, string>>({});
  const [etat, setEtat] = useState<"libre" | "envoi" | "valide">("libre");
  const [ouverte, setOuverte] = useState(false);
  /** Ce qui est parti depuis cette fenêtre — le serveur ne distingue pas « expliqué » de « vide ». */
  const [envoyes, setEnvoyes] = useState<ReadonlySet<string>>(() => new Set());
  const [courant, setCourant] = useState<string | null>(null);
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

  const ids = liste?.map((s) => s.questionId) ?? [];
  const restants = ids.filter((id) => !envoyes.has(id)).length;
  // Tout envoyé et rouvert : on montre le premier, pour qu'on puisse encore
  // corriger une raison — un nouvel envoi la remplace.
  const affiche = signalementSuivant(ids, envoyes, courant) ?? courant ?? ids[0] ?? null;

  /** Après la validation : le suivant, ou la fenêtre se ferme s'il n'y en a plus. */
  const passerAuSuivant = () => {
    setEtat("libre");
    const suivant = signalementSuivant(ids, envoyes, courant);
    if (suivant) setCourant(suivant);
    else setOuverte(false);
  };

  useEffect(() => {
    if (etat !== "valide") return;
    const minuteur = window.setTimeout(passerAuSuivant, VALIDATION_MS);
    return () => window.clearTimeout(minuteur);
  });

  if (!liste || liste.length === 0 || affiche === null) return null;

  const ecrire = (questionId: string, texte: string) => {
    setRaisons((prec) => ({ ...prec, [questionId]: texte.slice(0, RAISON_MAX) }));
  };

  const s = liste.find((x) => x.questionId === affiche) ?? liste[0];
  const texte = raisons[s.questionId] ?? s.raison ?? "";
  // Une raison trop courte ne part pas : le serveur l'ignorerait (RAISON_MIN, décision de Pierre).
  const manque = Math.max(0, RAISON_MIN - texte.replace(/\s+/g, " ").trim().length);
  /** Le prochain qui n'est ni envoyé ni celui-ci — pour « Passer », qui n'envoie rien. */
  const apres = signalementSuivant(ids, new Set(envoyes).add(s.questionId), s.questionId);

  const envoyer = () => {
    setEtat("envoi");
    expliquerSignalementsAction(partieId, [{ questionId: s.questionId, raison: texte }])
      .then(() => {
        setEnvoyes((prec) => new Set(prec).add(s.questionId));
        setCourant(s.questionId);
        setEtat("valide");
      })
      .catch((e: unknown) => {
        setEtat("libre");
        rapporterErreur(e, "expliquer ses signalements");
      });
  };

  const titre = t.titreDeLaListe(liste.length);
  const toutEnvoye = restants === 0;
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
        <p className="text-xs text-muted-foreground">{toutEnvoye ? t.merci : t.invite}</p>
      </div>

      <Modale titre={titre} ouverte={ouverte} onFermer={() => setOuverte(false)}>
        {etat === "valide" ? (
          // La clé rejoue l'arrivée à chaque envoi : deux validations de suite
          // ne doivent pas se confondre.
          <div
            key={s.questionId}
            role="status"
            data-signalement-envoye=""
            className="ui-arrivee flex flex-col items-center gap-3 py-8 text-center"
          >
            <span
              aria-hidden
              className="grid size-20 place-items-center rounded-full text-4xl font-black text-[var(--candy-ink)]"
              style={{ background: "var(--candy-win)", boxShadow: "0 0 0 8px color-mix(in srgb, var(--candy-win) 25%, transparent)" }}
            >
              ✓
            </span>
            <p className="text-2xl font-black" style={{ color: "var(--candy-win-texte)" }}>
              {t.envoye}
            </p>
            <p className="text-sm text-muted-foreground">{t.envoyeDetail}</p>
            <p className="text-sm font-bold">{toutEnvoye ? t.dernier : t.auSuivant(restants)}</p>
            <button
              type="button"
              onClick={passerAuSuivant}
              className="mt-2 rounded-full border-2 border-border px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              {t.continuer}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <p className="text-xs text-muted-foreground">{t.inviteLongue}</p>

            <div key={s.questionId} className="ui-arrivee flex flex-col gap-2">
              {liste.length > 1 && (
                <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                  {t.position(ids.indexOf(s.questionId) + 1, liste.length)}
                </p>
              )}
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
                rows={3}
                aria-label={t.pourquoiAria(s.enonce)}
                placeholder={t.pourquoi}
                className="w-full resize-y rounded-2xl border-[3px] border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-foreground/35"
              />
              {manque > 0 && <p className="text-xs font-bold text-muted-foreground">{t.encore(manque)}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={envoyer}
                disabled={etat === "envoi" || manque > 0}
                className="candy-btn px-6 py-2.5 text-sm text-[var(--candy-ink)] disabled:opacity-60"
                style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
              >
                {etat === "envoi" ? t.envoi : t.envoyer}
              </button>
              {apres && (
                <button
                  type="button"
                  onClick={() => setCourant(apres)}
                  className="rounded-full border-2 border-border px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground"
                >
                  {t.passer}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOuverte(false)}
                className="rounded-full border-2 border-border px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                {t.plusTard}
              </button>
            </div>
          </div>
        )}
      </Modale>
    </>
  );
}
