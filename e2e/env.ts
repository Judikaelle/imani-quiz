/**
 * L'environnement d'un parcours de bout en bout.
 *
 * Tout est jetable et rien n'est secret : deux bases SQLite dans data/, un
 * compte de démonstration dont le mot de passe est écrit ici en clair, et un
 * secret de session qui ne signe que des cookies de test. Aucune de ces
 * valeurs n'ouvre quoi que ce soit — les mettre dans le dépôt est ce qui rend
 * les parcours reproductibles, en local comme en intégration continue.
 *
 * Le compte « demo » tire ses questions de lib/duel/demo-questions.ts : la
 * base de contenu peut donc rester vide, seules ses tables doivent exister.
 */
export const E2E_MOT_DE_PASSE = "duel-de-test";

export const E2E_ENV = {
  AUTH_SECRET: "secret-de-parcours-sans-valeur",
  AUTH_USERS: JSON.stringify([
    {
      // Un compte ordinaire, qui voit les thèmes de la base : le compte de
      // démonstration n'en voit jamais, et l'écran de choix par manche lui
      // reste invisible.
      username: "pierre",
      passwordHash:
        "7d5a087bd495406f1e32ebfae29fecf5:9404290952505c83fc669475144c220ba658f4fcb01fd1ded7e6944bd79827380f3e4537bdf9774e0737cd20a40eaf1398ddb6ec9838a603329bf220ab365cb8",
      dbUrl: "",
      dbToken: "",
    },
    {
      // Le second compte nommé : il faut être deux, et deux comptes nommés,
      // pour jouer le parcours où le projecteur attend l'accord des joueurs.
      username: "tony",
      passwordHash:
        "7d5a087bd495406f1e32ebfae29fecf5:9404290952505c83fc669475144c220ba658f4fcb01fd1ded7e6944bd79827380f3e4537bdf9774e0737cd20a40eaf1398ddb6ec9838a603329bf220ab365cb8",
      dbUrl: "",
      dbToken: "",
    },
    {
      username: "demo",
      passwordHash:
        "7d5a087bd495406f1e32ebfae29fecf5:9404290952505c83fc669475144c220ba658f4fcb01fd1ded7e6944bd79827380f3e4537bdf9774e0737cd20a40eaf1398ddb6ec9838a603329bf220ab365cb8",
      dbUrl: "",
      dbToken: "",
    },
  ]),
  TURSO_DATABASE_URL: "file:./data/e2e-contenu.db",
  TURSO_DUEL_DATABASE_URL: "file:./data/e2e-duel.db",
} as const;
