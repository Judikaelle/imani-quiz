import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  DELAI_MAX_MS,
  DELAI_NORMAL_MS,
  type Horloge,
  delaiApres,
  delaiACadence,
  demarrerSondage,
  estHorsLigne,
  estUnePanneDuServeur,
  estUnRefus,
  gardeDeFraicheur,
} from "@/lib/reseau/sondage";

describe("le rythme du sondage", () => {
  it("garde son rythme tant que le serveur répond", () => {
    assert.equal(delaiApres(0), DELAI_NORMAL_MS);
  });

  it("ralentit à chaque échec, plutôt que de marteler", () => {
    assert.ok(delaiApres(1) > delaiApres(0));
    assert.ok(delaiApres(2) > delaiApres(1));
  });

  it("s'arrête de ralentir à un plafond — on ne renonce jamais tout à fait", () => {
    assert.equal(delaiApres(30), DELAI_MAX_MS);
    for (let n = 0; n < 40; n++) assert.ok(delaiApres(n) <= DELAI_MAX_MS, `${n} échecs`);
  });

  it("traite un compte négatif comme un succès", () => {
    assert.equal(delaiApres(-3), DELAI_NORMAL_MS);
  });
});

describe("ce qu'on dit de la cause", () => {
  it("une réponse 5xx est une panne du serveur, pas une coupure", () => {
    // Le bandeau disait « Connexion perdue » à chaque échec : le 4 octobre,
    // une base sans sa migration renvoyait des 500, et chacun allait vérifier
    // son wifi. Le serveur avait répondu — c'est lui qui n'allait pas.
    assert.equal(estUnePanneDuServeur(500), true);
    assert.equal(estUnePanneDuServeur(503), true);
  });

  it("le reste garde le mot d'avant", () => {
    // Un refus (403), une salle introuvable (404) : ni coupure ni panne, mais
    // rien ne change pour eux ici.
    assert.equal(estUnePanneDuServeur(403), false);
    assert.equal(estUnePanneDuServeur(404), false);
    assert.equal(estUnePanneDuServeur(200), false);
  });
});

describe("un refus n'est ni une coupure ni une panne", () => {
  it("se reconnaît, et ne se confond pas avec le reste", () => {
    assert.equal(estUnRefus(403), true);
    for (const autre of [200, 401, 404, 500, 503]) assert.equal(estUnRefus(autre), false, String(autre));
  });
});

describe("quand on le dit au joueur", () => {
  it("ne dit rien d'un hoquet isolé", () => {
    // Une bannière qui clignote à chaque paquet perdu apprend à ne plus la
    // regarder — et c'est justement quand elle compte qu'on l'ignorerait.
    assert.equal(estHorsLigne(0), false);
    assert.equal(estHorsLigne(1), false);
  });

  it("le dit quand ça dure", () => {
    assert.equal(estHorsLigne(2), true);
    assert.equal(estHorsLigne(9), true);
  });
});

/** Un jeu de rendez-vous qu'on déclenche à la main, au lieu d'attendre. */
function horlogeFactice() {
  const rdv = new Map<number, () => void>();
  const delais: number[] = [];
  let suivant = 1;
  const horloge: Horloge = {
    planifier(action, delaiMs) {
      delais.push(delaiMs);
      const id = suivant++;
      rdv.set(id, action);
      return id;
    },
    annuler(id) {
      rdv.delete(id);
    },
  };
  return {
    horloge,
    delais,
    enAttente: () => rdv.size,
    declencher() {
      const [id, action] = [...rdv][0]!;
      rdv.delete(id);
      action();
    },
  };
}

/** Une requête dont on décide quand elle répond — c'est le temps « en vol » qu'on veut provoquer. */
function sondeFactice() {
  const attentes: ((ok: boolean) => void)[] = [];
  let total = 0;
  return {
    sonder: () => {
      total++;
      return new Promise<boolean>((r) => attentes.push(r));
    },
    appels: () => total,
    async repondre(ok: boolean) {
      while (attentes.length) attentes.shift()!(ok);
      // Laisser les `await` reprendre la main avant de regarder le résultat.
      await new Promise((r) => setTimeout(r, 0));
    },
  };
}

describe("la boucle ne se dédouble pas", () => {
  it("ne laisse qu'une chaîne quand l'onglet revient pendant une requête en vol", async () => {
    // `annuler` ne peut rien contre une requête déjà partie : sans numéro de
    // génération, les deux chaînes reprogrammaient chacune la leur et le
    // sondage doublait de cadence — pour de bon.
    const { horloge, enAttente, declencher } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(sonde.sonder, () => {}, horloge);
    assert.equal(sonde.appels(), 1);

    boucle.reprendre(); // le retour sur l'onglet, requête toujours en vol
    assert.equal(sonde.appels(), 2, "la reprise relance bien un tour");

    await sonde.repondre(true);
    assert.equal(enAttente(), 1, "une seule chaîne doit survivre");

    declencher();
    assert.equal(sonde.appels(), 3, "un tour par rendez-vous, pas deux");
    boucle.arreter();
  });

  it("tient bon sur des reprises en rafale", async () => {
    const { horloge, enAttente } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(sonde.sonder, () => {}, horloge);
    for (let i = 0; i < 5; i++) boucle.reprendre();
    await sonde.repondre(false);
    assert.equal(enAttente(), 1, `six chaînes lancées, ${enAttente()} rendez-vous en attente`);
    boucle.arreter();
  });

  it("ne laisse rien derrière elle une fois arrêtée", async () => {
    const { horloge, enAttente } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(sonde.sonder, () => {}, horloge);
    await sonde.repondre(true);
    assert.equal(enAttente(), 1);
    boucle.arreter();
    assert.equal(enAttente(), 0, "l'écran quitté ne doit plus sonder");
  });

  it("compte les échecs de la seule chaîne vivante", async () => {
    const vus: number[] = [];
    const { horloge, declencher } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(sonde.sonder, (n) => vus.push(n), horloge);
    boucle.reprendre();
    await sonde.repondre(false);
    declencher();
    await sonde.repondre(false);
    assert.deepEqual(vus, [1, 2], "un échec par tour, et la chaîne périmée ne compte pas le sien");
    boucle.arreter();
  });
});

describe("le rendez-vous suivant", () => {
  it("garde le rythme ordinaire quand on ne lui dit rien", async () => {
    const { horloge, delais } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(sonde.sonder, () => {}, horloge);
    await sonde.repondre(true);
    assert.deepEqual(delais, [DELAI_NORMAL_MS]);
    boucle.arreter();
  });

  it("suit le délai qu'on lui dicte — c'est ce qui fait une charnière", async () => {
    const { horloge, delais } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(sonde.sonder, () => {}, horloge, () => 12_345);
    await sonde.repondre(true);
    assert.deepEqual(delais, [12_345], "le délai dicté a été ignoré");
    boucle.arreter();
  });

  it("lui passe le nombre d'échecs, pour qu'il décide du repli lui-même", async () => {
    const vus: number[] = [];
    const { horloge, declencher } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(
      sonde.sonder,
      () => {},
      horloge,
      (n) => {
        vus.push(n);
        return 100;
      },
    );
    await sonde.repondre(false);
    declencher();
    await sonde.repondre(true);
    assert.deepEqual(vus, [1, 0], "le compte d'échecs n'arrive pas au décideur de délai");
    boucle.arreter();
  });
});

describe("une réponse plus ancienne n'écrase pas une plus récente", () => {
  it("ignore la réponse lente d'une requête partie avant la dernière appliquée", () => {
    // Le relevé lancé après un geste et le sondage régulier couraient chacun
    // de leur côté : le premier parti pouvait revenir le dernier, et ramener
    // l'écran à un état dépassé — une question déjà tournée, un salon d'avant.
    const garde = gardeDeFraicheur();
    const vieille = garde.partir();
    const neuve = garde.partir();
    assert.equal(garde.peutAppliquer(neuve), true);
    assert.equal(garde.peutAppliquer(vieille), false, "la réponse lente a écrasé la plus récente");
  });

  it("applique dans l'ordre quand l'ordre est respecté", () => {
    const garde = gardeDeFraicheur();
    const une = garde.partir();
    const deux = garde.partir();
    assert.equal(garde.peutAppliquer(une), true);
    assert.equal(garde.peutAppliquer(deux), true);
  });
});

describe("les écrans de jeu", () => {
  function fichiers(dossier: string): string[] {
    return readdirSync(dossier).flatMap((nom) => {
      const chemin = join(dossier, nom);
      if (statSync(chemin).isDirectory()) return fichiers(chemin);
      return /\.tsx?$/.test(nom) && !nom.endsWith(".test.ts") ? [chemin] : [];
    });
  }

  it("ne relèvent leur état que par leur sondage", () => {
    // La garde de fraîcheur ne vaut que pour les requêtes qui passent par
    // elle. Le duel, le Multijoueur et les Playoffs à plusieurs relevaient
    // chacun leur état après un geste par un fetch à eux : la course que la
    // garde ferme restait ouverte à côté d'elle.
    const aCote = ["components", "app"]
      .flatMap(fichiers)
      .filter((chemin) => /fetch\(`\/api\/(duel|multi)\/(match\/)?\$\{/.test(readFileSync(chemin, "utf8")));
    assert.deepEqual(aCote, [], `un relevé à côté du sondage : ${aCote.join(", ")}`);
  });
});

describe("une cadence plus lente", () => {
  it("espace les relevés quand tout va bien", () => {
    assert.equal(delaiACadence(0, 5_000), 5_000);
    assert.equal(delaiACadence(0), DELAI_NORMAL_MS);
  });

  it("n'est jamais raccourcie par un échec", () => {
    // Après un échec, le sondage ordinaire ralentit à deux secondes : une
    // cadence de cinq ne doit pas s'accélérer pour autant.
    assert.equal(delaiACadence(1, 5_000), 5_000);
    assert.equal(delaiACadence(4, 5_000), DELAI_MAX_MS);
  });
});
