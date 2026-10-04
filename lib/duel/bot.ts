/**
 * L'adversaire automatique du duel, retiré avec lui le 4 octobre 2026.
 *
 * Ce n'est pas un compte : la chaîne n'apparaît que dans
 * duel_session.guest_username et duel_answer.username, jamais dans
 * AUTH_USERS, et il n'a donc ni base ni session. Son nom reste ici parce que
 * les duels déjà joués le portent, et que les chiffres du mode debug doivent
 * continuer à l'écarter des réponses des joueurs. Les bots des parties à
 * plusieurs sont ailleurs : lib/multi/bots.ts.
 */
export const DUEL_BOT_USERNAME = "bot";
