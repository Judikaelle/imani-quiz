/**
 * L'environnement d'un parcours de bout en bout.
 *
 * Tout est jetable et rien n'est secret : deux bases SQLite dans data/, un
 * compte de démonstration dont le mot de passe est écrit ici en clair, et un
 * secret de session qui ne signe que des cookies de test. Aucune de ces
 * valeurs n'ouvre quoi que ce soit — les mettre dans le dépôt est ce qui rend
 * les parcours reproductibles, en local comme en intégration continue.
 *
 * Le compte « demo » joue le corpus comme tout invité depuis le 9 décembre
 * 2026 : ici, les trois thèmes de scripts/semer-e2e.ts. Devant une base de
 * contenu vide, il retomberait sur lib/duel/demo-questions.ts.
 */
import { realpathSync } from "node:fs";
import { resolve } from "node:path";

export const E2E_MOT_DE_PASSE = "duel-de-test";

/**
 * La copie de travail d'où partent ces parcours — la principale, ou un
 * worktree. Leur serveur la reçoit et la redit (app/api/parcours/copie), pour
 * qu'on ne joue jamais contre celui d'une autre copie : voir
 * lib/depot/serveur-des-parcours.ts.
 *
 * `__dirname` et non `import.meta` : Playwright charge ces fichiers en
 * CommonJS, le paquet n'étant pas déclaré en module.
 */
export const COPIE_DES_PARCOURS = realpathSync(resolve(__dirname, ".."));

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
  E2E_COPIE: COPIE_DES_PARCOURS,
} as const;
