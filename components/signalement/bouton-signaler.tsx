"use client";

import { useState } from "react";
import { retirerSignalementAction, signalerQuestionAction } from "@/app/signalements/actions";
import { EVENEMENT_SIGNALEMENTS } from "@/components/signalement/use-mes-signalements";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import type { Lieu } from "@/lib/signalements/annonce";
import type { ModeDeSignalement } from "@/lib/signalements/regles";

/**
 * Le drapeau d'une question : un clic la signale, un second la retire.
 *
 * Rien à écrire ici — on a une question à jouer. La raison se donne à la fin
 * de la partie (voir ExpliquerSignalements). L'état est local et optimiste :
 * le drapeau se lève au clic, et retombe si l'envoi échoue.
 */
export function BoutonSignaler({
  questionId,
  mode,
  partieId,
  compact = false,
  initialement = false,
  ou = "partie",
}: {
  questionId: string;
  mode: ModeDeSignalement;
  partieId: string;
  /** Sans libellé, pour l'en-tête d'une question où la place est comptée. */
  compact?: boolean;
  /** Déjà signalée, au montage — le récapitulatif de fin le sait du serveur. */
  initialement?: boolean;
  /**
   * D'où l'on signale, ce qui change ce que l'annonce promet : en partie, la
   * raison se donnera « à la fin » ; au récapitulatif, on y est déjà.
   */
  ou?: Lieu;
}) {
  // Tenu par question : le même bouton reste monté d'une question à l'autre.
  const [signalees, setSignalees] = useState<ReadonlySet<string>>(() => new Set(initialement ? [questionId] : []));
  const signalee = signalees.has(questionId);

  const basculer = () => {
    const suivant = !signalee;
    const poser = (oui: boolean) =>
      setSignalees((prec) => {
        const s = new Set(prec);
        if (oui) s.add(questionId);
        else s.delete(questionId);
        return s;
      });
    poser(suivant);
    (suivant ? signalerQuestionAction(questionId, mode, partieId) : retirerSignalementAction(questionId, partieId))
      .then((accepte) => {
        // Refusé par le serveur — plafond du jour, partie qui n'est pas la
        // sienne : le drapeau ne reste pas levé sur un signalement qui
        // n'existe pas.
        const refuse = suivant && accepte === false;
        if (refuse) poser(false);
        // Le geste voyage avec l'événement : il porte l'annonce du haut de
        // l'écran (AnnonceDeSignalement), et ce qui relit la liste l'ignore.
        // Un signalement refusé n'annonce rien — il n'a pas eu lieu.
        window.dispatchEvent(
          new CustomEvent(EVENEMENT_SIGNALEMENTS, {
            detail: refuse ? {} : { geste: suivant ? "pose" : "retire", ou },
          }),
        );
      })
      .catch((e: unknown) => {
        poser(!suivant);
        rapporterErreur(e, "signaler une question");
      });
  };

  const libelle = signalee ? "Signalée" : "Signaler";
  return (
    <button
      type="button"
      onClick={basculer}
      aria-pressed={signalee}
      aria-label={signalee ? "Question signalée — cliquer pour retirer" : "Signaler cette question"}
      title={signalee ? "Signalée : tu pourras dire pourquoi à la fin de la partie." : "Signaler cette question — une erreur, une ambiguïté, une faute"}
      data-signaler=""
      // Jamais le point d'entrée de la manette : seul élément de l'écran
      // pendant la lecture, il recevait le curseur d'office, et A signalait la
      // question. Il reste atteignable à la croix — voir choisirEntree.
      data-gamepad-pas-d-entree=""
      className="inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-xs font-bold transition-colors"
      style={
        signalee
          ? { borderColor: "var(--candy-lose)", background: "color-mix(in srgb, var(--candy-lose) 18%, transparent)", color: "var(--foreground)" }
          : { borderColor: "var(--border)", color: "var(--muted-foreground)" }
      }
    >
      <span aria-hidden="true">{signalee ? "🚩" : "⚑"}</span>
      {!compact && <span>{libelle}</span>}
    </button>
  );
}
