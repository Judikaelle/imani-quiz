import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { adresseApresChoix, adresseEn, aiguiller, alternatesDe, estHoteDAdministration } from "@/lib/seo/public";

describe("ce qu'on montre sans compte", () => {
  it("rend l'accueil public sur /, en français, et sur /en, en anglais", () => {
    assert.deepEqual(aiguiller("/", false), { type: "reecrire", vers: "/accueil", langue: "fr" });
    assert.deepEqual(aiguiller("/en", false), { type: "reecrire", vers: "/accueil", langue: "en" });
  });

  it("ouvre les trois pages éditoriales, dans la langue de leur adresse", () => {
    for (const page of ["/a-propos", "/accessibilite", "/nouveautes"]) {
      assert.deepEqual(aiguiller(page, false), { type: "suite", langue: "fr" });
      assert.deepEqual(aiguiller(`/en${page}`, false), { type: "reecrire", vers: page, langue: "en" });
    }
  });

  it("garde tout le reste derrière la connexion, préfixe ou non", () => {
    for (const chemin of ["/jouer", "/solo", "/historique", "/options", "/multi/ABCDE", "/en/jouer", "/english"]) {
      const a = aiguiller(chemin, false);
      assert.equal(a.type, "connexion", chemin);
    }
    assert.deepEqual(aiguiller("/en/jouer", false), { type: "connexion", suite: "/jouer" });
  });

  it("ne change rien avec une session, et ramène les adresses anglaises au jeu", () => {
    assert.deepEqual(aiguiller("/", true), { type: "suite" });
    assert.deepEqual(aiguiller("/jouer", true), { type: "suite" });
    assert.deepEqual(aiguiller("/en/a-propos", true), { type: "rediriger", vers: "/a-propos" });
    assert.deepEqual(aiguiller("/en", true), { type: "rediriger", vers: "/" });
  });

  it("ne laisse pas visiter la page qui rend l'accueil, qui ferait doublon", () => {
    assert.deepEqual(aiguiller("/accueil", false), { type: "rediriger", vers: "/" });
    assert.deepEqual(aiguiller("/accueil", true), { type: "rediriger", vers: "/" });
    assert.deepEqual(aiguiller("/en/accueil", false), { type: "rediriger", vers: "/en" });
  });

  it("dit à chaque page ses versions", () => {
    assert.equal(adresseEn("/", "en"), "/en");
    assert.deepEqual(alternatesDe("/a-propos", "en"), {
      canonical: "/en/a-propos",
      languages: { fr: "/a-propos", en: "/en/a-propos", es: "/es/a-propos", "x-default": "/a-propos" },
    });
  });

  it("garde la préprod comme l'administration, et elle seule de plus", async () => {
    const { sorteDHote } = await import("./public");
    assert.equal(sorteDHote("imani-quiz-preprod.vercel.app"), "preprod");
    assert.equal(sorteDHote("tricky-quiz-judikaelles-projects.vercel.app"), "administration");
    for (const h of ["imaniquiz.co", "tricky-quiz.vercel.app", "imani-quiz-preprod.vercel.app.evil.com"]) assert.equal(sorteDHote(h), "public", h);
  });

  it("ne connaît le mode debug que sur l'adresse d'administration", () => {
    assert.deepEqual(aiguiller("/debug", true), { type: "introuvable" });
    assert.deepEqual(aiguiller("/en/debug", false), { type: "introuvable" });
    assert.deepEqual(aiguiller("/debug", true, "administration"), { type: "suite" });
  });

  it("demande une session pour tout, pages publiques comprises, sur l'adresse d'administration", () => {
    assert.deepEqual(aiguiller("/", false, "administration"), { type: "connexion", suite: "/" });
    assert.deepEqual(aiguiller("/questions", false, "administration"), { type: "connexion", suite: "/questions" });
    assert.deepEqual(aiguiller("/debug", false, "administration"), { type: "connexion", suite: "/debug" });
    assert.deepEqual(aiguiller("/", false, "preprod"), { type: "connexion", suite: "/" });
  });

  it("l'administration n'est que le panneau : le jeu y mène au tableau de bord", () => {
    for (const chemin of ["/", "/jouer", "/historique", "/options", "/nouveautes", "/multi", "/solo", "/en", "/en/jouer", "/questions/abuja", "/rejoindre/ABCD", "/debugx"]) {
      assert.deepEqual(aiguiller(chemin, true, "administration"), { type: "rediriger", vers: "/debug" }, chemin);
    }
    for (const chemin of ["/debug", "/solo/abc", "/solo/abc/recap", "/multi/abc", "/multi/match/abc", "/royale/abc"]) {
      assert.deepEqual(aiguiller(chemin, true, "administration"), { type: "suite" }, chemin);
    }
    // La préproduction, elle, se joue.
    assert.deepEqual(aiguiller("/jouer", true, "preprod"), { type: "suite" });
    // En local, le debug s'ouvre, mais l'accueil reste public : les parcours le visitent sans session.
    assert.deepEqual(aiguiller("/debug", true, "local"), { type: "suite" });
    assert.deepEqual(aiguiller("/", false, "local"), { type: "reecrire", vers: "/accueil", langue: "fr" });
  });

  it("reconnaît l'adresse d'administration, et le local", () => {
    assert.ok(estHoteDAdministration("tricky-quiz-judikaelles-projects.vercel.app"));
    assert.ok(estHoteDAdministration("localhost:3210"));
    assert.ok(!estHoteDAdministration("imaniquiz.co"));
    assert.ok(!estHoteDAdministration("tricky-quiz.vercel.app"));
    assert.ok(!estHoteDAdministration(null));
  });
});

describe("adresseApresChoix — changer de langue sur une page publique", () => {
  it("mène à la version de la page dans l'autre langue", () => {
    assert.equal(adresseApresChoix("/", "en"), "/en");
    assert.equal(adresseApresChoix("/en", "fr"), "/");
    assert.equal(adresseApresChoix("/a-propos", "en"), "/en/a-propos");
    assert.equal(adresseApresChoix("/en/questions/abuja", "fr"), "/questions/abuja");
  });

  it("passe d'une langue préfixée à l'autre", () => {
    assert.equal(adresseApresChoix("/en/a-propos", "es"), "/es/a-propos");
    assert.equal(adresseApresChoix("/es", "en"), "/en");
  });

  it("laisse le cookie faire ailleurs", () => {
    for (const chemin of ["/jouer", "/options", "/solo/abc", "/debug"]) assert.equal(adresseApresChoix(chemin, "en"), null, chemin);
  });
});

describe("la première visite d'un navigateur anglophone", () => {
  it("arrive sur la version anglaise d'une page publique", () => {
    assert.deepEqual(aiguiller("/", false, "public", "en"), { type: "rediriger", vers: "/en" });
    assert.deepEqual(aiguiller("/a-propos", false, "public", "en"), { type: "rediriger", vers: "/en/a-propos" });
  });

  it("ne bouge ni l'anglais déjà là, ni le jeu, ni le français par défaut", () => {
    assert.deepEqual(aiguiller("/en", false, "public", "en"), { type: "reecrire", vers: "/accueil", langue: "en" });
    assert.deepEqual(aiguiller("/jouer", false, "public", "en"), { type: "connexion", suite: "/jouer" });
    assert.deepEqual(aiguiller("/jouer", true, "public", "en"), { type: "suite" });
    assert.deepEqual(aiguiller("/", false, "public", "fr"), { type: "reecrire", vers: "/accueil", langue: "fr" });
  });
});

describe("l'espagnol", () => {
  it("a ses adresses sous /es, et un navigateur hispanophone y arrive", () => {
    assert.deepEqual(aiguiller("/es", false), { type: "reecrire", vers: "/accueil", langue: "es" });
    assert.deepEqual(aiguiller("/es/questions/abuja", false), { type: "reecrire", vers: "/questions/abuja", langue: "es" });
    assert.deepEqual(aiguiller("/", false, "public", "es"), { type: "rediriger", vers: "/es" });
    // Une adresse choisie ne se rediscute pas : ni l'anglaise, ni un mot qui commence pareil.
    assert.deepEqual(aiguiller("/en", false, "public", "es"), { type: "reecrire", vers: "/accueil", langue: "en" });
    assert.equal(aiguiller("/escape", false).type, "connexion");
    assert.deepEqual(aiguiller("/es/jouer", true), { type: "rediriger", vers: "/jouer" });
  });
});
