import { createHmac, randomBytes } from "node:crypto";

/**
 * L'ordre dans lequel les propositions partent vers le navigateur.
 *
 * Le corpus range la bonne réponse en tête ; la servir dans cet ordre la
 * donnait à qui lisait l'onglet Réseau (audit du 1er décembre 2026). Le
 * mélange se fait donc ICI, côté serveur :
 *
 * - **stable** pour une partie et une question : le sondage repasse chaque
 *   seconde, et les propositions ne doivent pas sauter d'une place à l'autre ;
 * - **imprévisible** : tiré d'un HMAC keyé par `AUTH_SECRET`. Un simple
 *   hachage de l'identifiant de partie et de question se referait chez soi,
 *   et défaire le mélange redonnerait la première place.
 *
 * Les écrans remélangent ensuite à leur façon ; peu importe, ce qui compte
 * est que rien de ce qui voyage ne désigne la bonne.
 */

/** Sans secret (tests, poste de travail mal réglé) : un secret du processus, jamais une constante. */
const SECRET_DE_REPLI = randomBytes(32).toString("hex");

function octetsDe(graine: string, questionId: string, n: number): Buffer {
  const secret = process.env.AUTH_SECRET || SECRET_DE_REPLI;
  const morceaux: Buffer[] = [];
  for (let k = 0; morceaux.length * 32 < n; k++) {
    morceaux.push(createHmac("sha256", secret).update(`propositions\u0000${graine}\u0000${questionId}\u0000${k}`).digest());
  }
  return Buffer.concat(morceaux);
}

export function ordreServi<T>(choix: readonly T[], graine: string, questionId: string): T[] {
  const ordre = [...choix];
  // Deux octets par tirage : le biais du modulo reste négligeable pour une poignée de propositions.
  const octets = octetsDe(graine, questionId, ordre.length * 2);
  for (let i = ordre.length - 1; i > 0; i--) {
    const j = octets.readUInt16BE((ordre.length - 1 - i) * 2) % (i + 1);
    [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
  }
  return ordre;
}
