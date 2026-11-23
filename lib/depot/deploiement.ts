import { estUneBaseDeQuestionsDeTricky } from "@/lib/db/cible";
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
 * Et rien ne migre au déploiement : un code servi avant sa migration lit des
 * colonnes qui n'existent pas. Découvert le 4 octobre : la 0.53.1 tournait en
 * production sans sa migration 0013, et toute page de partie tombait sur
 * « Ça a cassé ».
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
  /** La base de jeu lue, sans sa chaîne de requête ; null si aucune n'est déclarée. */
  baseDeJeu: string | null;
  /** Ce qu'elle n'a pas reçu des migrations du dépôt ; null si elle n'a pas pu être lue. */
  migrations: EcartDeMigrations | null;
  /**
   * La base de questions lue, sans sa chaîne de requête ; null si aucune n'est
   * déclarée. À Tricky Quiz depuis le 23 novembre 2026, et migrée à la main
   * comme la base de jeu : un code servi avant sa migration y tomberait pareil.
   */
  baseDeQuestions: string | null;
  /** Ce qu'elle n'a pas reçu des migrations du dépôt ; null si elle n'a pas pu être lue. */
  migrationsDesQuestions: EcartDeMigrations | null;
}

/** Une entrée du journal des migrations de la base de jeu, telle que drizzle-kit l'écrit. */
export interface MigrationDuDepot {
  tag: string;
  /** L'horodatage que drizzle recopie dans `__drizzle_migrations.created_at` en l'appliquant. */
  when: number;
}

/** Les migrations du dépôt qu'une base n'a pas reçues, selon ce que le migrateur en fera. */
export interface EcartDeMigrations {
  /** Plus récentes que sa dernière migration : `migrate-duel.ts` les appliquera. */
  aAppliquer: string[];
  /**
   * Plus anciennes : le migrateur ne les appliquera JAMAIS. drizzle ne prend que
   * ce qui suit sa dernière ligne, et répondrait pourtant « Migrations de jeu
   * appliquées ».
   */
  sautees: string[];
}

/**
 * Ce qu'une base n'a pas reçu des migrations du dépôt.
 *
 * Comparé par horodatage, celui que drizzle recopie du journal en appliquant
 * une migration — et non par nombre, qui ne verrait pas une migration sautée
 * tant qu'une autre s'est ajoutée. La base le rend en nombre, en texte ou en
 * entier long selon le client : tout repasse par `Number`.
 */
export function ecartDeMigrations(
  depot: readonly MigrationDuDepot[],
  appliquees: readonly (number | string | bigint)[],
): EcartDeMigrations {
  const faites = new Set(appliquees.map(Number));
  const derniere = Math.max(-Infinity, ...faites);
  const manquantes = depot.filter((m) => !faites.has(m.when));
  return {
    aAppliquer: manquantes.filter((m) => m.when > derniere).map((m) => m.tag),
    sautees: manquantes.filter((m) => m.when <= derniere).map((m) => m.tag),
  };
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

  refus.push(...refusDeLaBase(etat));
  refus.push(...refusDeLaBaseDeQuestions(etat));
  return refus;
}

/** Ce que la base de jeu de production oppose au déploiement. */
function refusDeLaBase({ baseDeJeu, migrations }: EtatAvantDeploiement): string[] {
  if (baseDeJeu === null) {
    return [
      "Aucune base de jeu déclarée : .env.secrets.local manque, ou ne porte pas TURSO_DUEL_DATABASE_URL. Rien ne dit que la production a reçu les migrations de ce code.",
    ];
  }
  const refus: string[] = [];
  if (baseDeJeu.startsWith("file:")) {
    // Le fichier d'environnement ne l'emporte pas sur le shell : une variable
    // restée exportée fait lire une autre base que la production.
    refus.push(
      `La base de jeu lue est locale (${baseDeJeu}) : une variable exportée dans le shell l'emporte sur .env.secrets.local. Fermer ce terminal, et relancer d'un autre.`,
    );
  }
  refus.push(...refusDesMigrations("La base de jeu", migrations, "lib/db/migrate-duel.ts"));
  return refus;
}

/** Ce que la base de questions de production oppose au déploiement. */
function refusDeLaBaseDeQuestions({ baseDeQuestions, migrationsDesQuestions }: EtatAvantDeploiement): string[] {
  const correction =
    "Reporter dans .env.secrets.local les TURSO_DATABASE_URL et TURSO_AUTH_TOKEN de la production (Vercel).";
  if (baseDeQuestions === null) {
    return [
      `Aucune base de questions déclarée : .env.secrets.local ne porte pas TURSO_DATABASE_URL. Rien ne dit que la production a reçu les migrations de ce code. ${correction}`,
    ];
  }
  if (baseDeQuestions.startsWith("file:")) {
    return [
      `La base de questions lue est locale (${baseDeQuestions}) : une variable exportée dans le shell l'emporte sur .env.secrets.local. Fermer ce terminal, et relancer d'un autre.`,
    ];
  }
  if (!estUneBaseDeQuestionsDeTricky(baseDeQuestions)) {
    // Le fichier visait la base de Hyphe jusqu'à la bascule du 23 novembre
    // 2026 : ses migrations sont celles de Hyphe, et les comparer aux nôtres
    // ne dirait rien.
    return [
      `La base de questions lue (${baseDeQuestions}) n'est pas celle de Tricky Quiz — la base de Hyphe, d'avant la bascule ? ${correction}`,
    ];
  }
  return refusDesMigrations("La base de questions", migrationsDesQuestions, "lib/db/migrate.ts");
}

/** Ce qu'une base n'a pas reçu des migrations du dépôt, et la commande qui l'y met. */
function refusDesMigrations(laBase: string, migrations: EcartDeMigrations | null, migrateur: string): string[] {
  if (migrations === null) {
    return [`${laBase} n'a pas pu être lue : rien ne dit qu'elle a reçu les migrations de ce code.`];
  }
  const refus: string[] = [];
  if (migrations.aAppliquer.length > 0) {
    refus.push(
      [
        `${laBase} n'a pas reçu : ${migrations.aAppliquer.join(", ")}.`,
        "Ce code y lirait des colonnes qui n'existent pas, et toute page de partie tomberait — comme la 0.53.1 sans sa 0013.",
        "Sauvegarder, migrer, puis relancer le déploiement :",
        "  npm run sauvegarde",
        `  npx tsx --env-file=.env.secrets.local ${migrateur}`,
      ].join("\n"),
    );
  }
  if (migrations.sautees.length > 0) {
    refus.push(
      [
        `${laBase} n'a pas reçu : ${migrations.sautees.join(", ")} — plus ancienne${migrations.sautees.length > 1 ? "s" : ""} que sa dernière migration.`,
        "Le migrateur ne l'appliquera jamais : il ne prend que ce qui suit sa dernière ligne, et répondrait que tout est appliqué.",
        "La renuméroter au-dessus de la plus récente (drizzle-kit), puis migrer.",
      ].join("\n"),
    );
  }
  return refus;
}
