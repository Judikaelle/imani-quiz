/**
 * L'écran télé : jouer à plusieurs dans un même salon, sur un même écran.
 *
 * Tony, le 22 décembre 2026 : « le jeu tourne sur une télé et tout le monde
 * peut jouer ». L'hôte bascule son écran en télé depuis le salon : il quitte
 * la table — pas de ligne dans partie_joueur, donc ni classé ni attendu — et
 * montre ce que tout le monde regarde ensemble. Chacun rejoint au téléphone en
 * scannant le QR code du salon, qui mène au lien d'invitation /rejoindre/<code>
 * (et à l'entrée sans compte, par un pseudo).
 *
 * Le téléphone garde le secret, et c'est pour ça qu'on l'a préféré aux
 * manettes : réponse et confiance se choisissent sur un écran que personne
 * d'autre ne voit.
 *
 * L'hôte n'étant plus assis, les règles qui lui donnaient la main en le
 * cherchant parmi les joueurs ne le trouvaient plus : il ne pouvait plus
 * lancer, ni régler, ni arbitrer — et la partie n'aurait avancé qu'au repli,
 * sur le sondage d'un téléphone. Tout passe donc par ici.
 */

export interface PartieAvecEcran {
  hostUsername: string;
  ecranTele?: boolean | null;
}

/** Cet écran est-il la télé de la partie ? */
export function estLaTele(partie: PartieAvecEcran, username: string): boolean {
  return !!partie.ecranTele && partie.hostUsername === username;
}

/**
 * Peut-il ouvrir la salle et la sonder ? Les joueurs assis, et la télé — qui
 * n'est pas assise.
 */
export function peutVoirLaSalle(partie: PartieAvecEcran, assis: readonly { username: string }[], username: string): boolean {
  return estLaTele(partie, username) || assis.some((j) => j.username === username);
}
