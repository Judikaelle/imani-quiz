import { ADRESSES_DU_DEPLOIEMENT } from "@/lib/depot/identite";

/**
 * Ce que `npm run deployer` doit savoir du dépôt avant de téléverser.
 *
 * `vercel deploy` envoie le DOSSIER, pas un commit : une retouche jamais
 * commitée part en production sans que main la porte ni que le hook l'ait
 * vue, et un dossier en retard sur main en retire ce qu'il n'a pas tiré. Et
 * Vercel lit pourtant l'auteur du commit de tête : une tête signée de
 * quelqu'un qu'il ne relie pas au compte bloque la construction en silence —
 * « Building… » sans fin, une heure perdue le 19 septembre.
 *
 * Lu par scripts/verifier-deploiement.ts, que npm lance de lui-même avant
 * `deployer` (le script `predeployer`).
 */
export interface EtatAvantDeploiement {
  /** Les lignes de `git status --porcelain` : ce qui partirait sans être dans main. */
  nonCommites: string[];
  /** L'écart avec origin/main, fraîchement relu ; null s'il n'a pas pu l'être. */
  ecart: { enAvance: number; enRetard: number } | null;
  /** L'adresse d'auteur du commit de tête, telle que git la rend — celle que Vercel lit. */
  auteurDeTete: string;
}

const commits = (n: number) => `${n} commit${n > 1 ? "s" : ""}`;

/**
 * Les raisons de refuser le déploiement, toutes à la fois et dans l'ordre où
 * les corriger ; vide quand rien ne s'y oppose.
 */
export function refusDuDeploiement(etat: EtatAvantDeploiement): string[] {
  const refus: string[] = [];

  if (etat.nonCommites.length > 0) {
    refus.push(
      [
        "Le dossier porte autre chose que ses commits, et `vercel deploy` le téléverserait tel quel :",
        ...etat.nonCommites.map((ligne) => `  ${ligne}`),
        "Commiter, ou mettre de côté (git stash -u), avant de déployer.",
      ].join("\n"),
    );
  }

  if (etat.ecart === null) {
    refus.push("L'écart avec origin/main n'a pas pu être lu : rien ne dit que ce dossier est celui que main porte.");
  } else {
    if (etat.ecart.enAvance > 0) {
      const s = etat.ecart.enAvance > 1 ? "s" : "";
      refus.push(
        `${commits(etat.ecart.enAvance)} pas encore poussé${s} : pousser d'abord. Le hook vérifie ce qui part, et main doit porter ce qui est servi.`,
      );
    }
    if (etat.ecart.enRetard > 0) {
      const les = etat.ecart.enRetard > 1 ? "les" : "le";
      refus.push(
        `origin/main a ${commits(etat.ecart.enRetard)} que ce dossier n'a pas : tirer d'abord, sans quoi ce déploiement ${les} retirerait de la production.`,
      );
    }
  }

  const auteur = etat.auteurDeTete.trim().toLowerCase();
  if (!ADRESSES_DU_DEPLOIEMENT.some((a) => a.toLowerCase() === auteur)) {
    refus.push(
      [
        `Le commit de tête est signé ${auteur || "(sans adresse)"}, que Vercel ne relie pas au compte qui déploie.`,
        "La construction serait bloquée sans rien dire : « Building… » sans fin, comme le 19 septembre.",
        "Mettre un commit de Pierre en tête : le prochain correctif suffit (AGENTS.md, « L'identité qui signe un commit »).",
      ].join("\n"),
    );
  }

  return refus;
}
