import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

/**
 * L'interface s'adresse à qui joue sans lui supposer un genre.
 *
 * Le point médian a été écarté : « prêt·e » se lit à voix haute « prêt point
 * médian e » par un lecteur d'écran, et rend le texte moins accessible en
 * voulant le rendre plus accueillant. La reformulation épicène — « en place »,
 * « J'y crois » — ne coûte rien à personne.
 *
 * Ce test relit les sources parce qu'une convention d'écriture ne tient pas
 * toute seule : c'est en ajoutant un écran qu'on réintroduit un « Es-tu sûr ? ».
 */
const RACINE = join(import.meta.dirname, "..", "..");
const DOSSIERS = ["app", "components", "lib"];

/** Le point médian sous toutes ses formes, et la parenthèse qui en tient lieu. */
const MEDIAN = /·\p{Ll}|\p{Ll}+\(e\)/u;

/**
 * Des tournures genrées retirées, qu'on ne veut pas voir revenir.
 *
 * LES PARTICIPES ACCORDÉS AU MASCULIN Y ONT ÉTÉ AJOUTÉS TARD, et le Battle
 * Royale est passé par le trou : son classement affichait « Éliminé » et
 * « sortis », que cette liste ne nommait pas. Un test d'écriture ne garde que
 * ce qu'il énumère — c'est sa limite, et la seule façon de la réduire est de
 * l'allonger quand on en trouve un.
 *
 * L'ACCENT FAIT LE TRI TOUT SEUL entre le texte affiché et le code : les
 * identifiants du dépôt s'écrivent sans accent (`elimineIci`, `estElimine`,
 * `elimineAuTour`), donc `éliminé` ne peut désigner qu'une phrase montrée à
 * quelqu'un. C'est aussi pourquoi ces motifs-là se passent de `\b` — voir la
 * note dans la liste.
 */
const TOURNURES = [
  /\bprêts?\b/i,
  /\bsûre?s? de\b/i,
  /non connecté/i,
  /deux joueurs/i,
  /\bveinards?\b/i,
  // PAS DE `\b` AUTOUR D'UN MOT ACCENTUÉ : ces motifs n'ont pas le drapeau `u`,
  // donc `é` y compte comme un NON-mot et `\béliminé` ne trouve jamais
  // « Éliminé » entre guillemets — deux non-mots côte à côte ne font pas de
  // frontière. C'est exactement l'erreur qui a laissé passer le classement de la
  // royale. Sans frontière, le motif reste sûr : aucun identifiant du dépôt ne
  // porte d'accent.
  /éliminée?s?/i,
  /\bsortis\b/i,
  // « On compte les survivantes » supposait un féminin à qui reste en lice
  // (Pierre, 1er décembre 2026).
  /\bles survivantes\b/i,
  // Retirées le 27 novembre 2026, d'une relecture « queer friendly » du jeu.
  // « Prénom » poussait à donner son nom d'état civil, quand un pseudo suffit ;
  // « Invité » genrait qui n'avait rien écrit. Les autres supposaient un
  // masculin à qui joue : « seul, à ton rythme », « le dernier debout »,
  // « tous à la trappe », « Seul contre tous », « tous les deux ».
  // « Prendre seul la tête » reste : c'est le classement qui est seul en
  // tête, pas une personne qu'on accorde — et Pierre l'a voulu ainsi.
  /prénom/i,
  /Invité/,
  /\bseule?,? à ton rythme/i,
  /\ble dernier debout/i,
  /\btous à la trappe/i,
  /Seul contre tous/,
  /\btous les deux\b/i,
  // « Joueur » en tête d'un tableau, « les joueurs », « d'un joueur à
  // l'autre » : le masculin générique pour qui joue. Une seconde passe du même
  // jour les a trouvés hors de la première liste.
  /\b(les|des) joueurs\b/i,
  /\bd'un joueur\b/i,
  />\s*Joueurs?\s*</,
];

function fichiers(dir: string): string[] {
  return readdirSync(dir).flatMap((nom) => {
    const chemin = join(dir, nom);
    if (statSync(chemin).isDirectory()) return fichiers(chemin);
    if (!/\.tsx?$/.test(nom) || nom.includes(".test.")) return [];
    return [chemin];
  });
}

/**
 * Les commentaires sont du texte pour l'équipe, pas pour les joueurs : ils
 * peuvent nommer une tournure pour expliquer pourquoi elle a été retirée.
 */
function sansCommentaires(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*(\/\/|\*).*$/gm, "");
}

test("aucun point médian dans l'interface", () => {
  const fautifs: string[] = [];
  for (const dossier of DOSSIERS) {
    for (const f of fichiers(join(RACINE, dossier))) {
      for (const [i, ligne] of sansCommentaires(readFileSync(f, "utf8")).split("\n").entries()) {
        if (MEDIAN.test(ligne)) fautifs.push(`${f.replace(RACINE + "/", "")}:${i + 1} ${ligne.trim()}`);
      }
    }
  }
  assert.deepEqual(fautifs, []);
});

test("aucune tournure genrée retirée n'est revenue", () => {
  const fautifs: string[] = [];
  for (const dossier of DOSSIERS) {
    for (const f of fichiers(join(RACINE, dossier))) {
      // Le journal des nouveautés raconte le passé du jeu : il a le droit de
      // citer ce qui a changé.
      if (f.endsWith("changelog.ts")) continue;
      for (const [i, ligne] of sansCommentaires(readFileSync(f, "utf8")).split("\n").entries()) {
        if (TOURNURES.some((t) => t.test(ligne))) fautifs.push(`${f.replace(RACINE + "/", "")}:${i + 1} ${ligne.trim()}`);
      }
    }
  }
  assert.deepEqual(fautifs, []);
});

/**
 * L'anglais a ses propres pièges : « he », « she » et « first name » font ce
 * que « prêt » et « prénom » font en français. On lit le dictionnaire lui-même,
 * pas les sources, parce que c'est là que le texte anglais vit.
 */
const TOURNURES_EN = [
  /\bhe\b/i,
  /\bshe\b/i,
  /\bhis\b/i,
  /\bhim\b/i,
  /\bher\b/i,
  /\bhers\b/i,
  // « their » et « themselves » pour une personne (« {nom} is changing their
  // mind ») : le jeu dit le nom, ou tourne autrement. « them » reste permis —
  // il désigne ici des places, des questions, des autocollants, un groupe.
  /\btheir\b/i,
  /\bthemselves\b/i,
  /\bguys\b/i,
  /\bfirst name\b/i,
  /\bladies and gentlemen\b/i,
];

/** `en.ts` et toutes ses branches (`lib/i18n/en/`) : la garde ne lisait que le premier. */
const TRADUCTIONS_EN = ["lib/i18n/en.ts", ...fichiers(join(RACINE, "lib/i18n/en")).map((f) => f.replace(RACINE + "/", ""))];

test("aucune tournure genrée dans les traductions", () => {
  assert.ok(TRADUCTIONS_EN.length > 1, "les branches de lib/i18n/en/ ne sont pas lues");
  const fautifs: string[] = [];
  for (const f of TRADUCTIONS_EN) {
    for (const [i, ligne] of sansCommentaires(readFileSync(join(RACINE, f), "utf8")).split("\n").entries()) {
      if (TOURNURES_EN.some((t) => t.test(ligne))) fautifs.push(`${f}:${i + 1} ${ligne.trim()}`);
    }
  }
  assert.deepEqual(fautifs, []);
});

/**
 * L'espagnol accorde l'adjectif à qui on parle : « ¿Estás listo? », « Bienvenido »,
 * « los jugadores ». On tourne autrement, sans « x », « @ » ni « -e ».
 */
const TOURNURES_ES = [
  /(?<![\p{L}])(?:él|ella|ellos|ellas)(?![\p{L}])/iu,
  /(?<![\p{L}])(?:bienvenid|preparad|conectad|desconectad|eliminad|invitad|sentad|segur)[oa]s?(?![\p{L}])/iu,
  /(?<![\p{L}])(?:estás|estáis|estar) list[oa]s?/iu,
  /(?<![\p{L}])(?:el|los|un|del|al) jugador(?:es)?(?![\p{L}])/iu,
  /(?<![\p{L}])(?:ganador|perdedor|anfitrión|amig[oa])(?:es|s)?(?![\p{L}])/iu,
  /\p{L}(?:@s?|\/as?)(?![\p{L}])/u,
  /(?<![\p{L}])tu nombre(?![\p{L}])/iu,
];

test("aucune tournure genrée dans la traduction espagnole", () => {
  const sources = ["lib/i18n/es.ts", ...fichiers(join(RACINE, "lib/i18n/es")).map((f) => f.replace(RACINE + "/", ""))];
  assert.ok(sources.length > 1, "les branches de lib/i18n/es/ ne sont pas lues");
  const fautifs = sources.flatMap((f) =>
    sansCommentaires(readFileSync(join(RACINE, f), "utf8"))
      .split("\n")
      .flatMap((ligne, i) => (TOURNURES_ES.some((t) => t.test(ligne)) ? [`${f}:${i + 1} ${ligne.trim()}`] : [])),
  );
  assert.deepEqual(fautifs, []);
});
