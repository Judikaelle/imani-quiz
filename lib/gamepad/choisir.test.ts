import assert from "node:assert/strict";
import test from "node:test";
import { aUnBoutonEnfonce, choisirEntree, choisirManette, departSansCurseur, doitReprendreEntree, type ManetteLue } from "./choisir";

test("departSansCurseur : pendant la lecture, une direction ne mène pas à la barre système", () => {
  // Seul « Signaler » est dans le contenu, et il n'est jamais l'entrée : la
  // croix posait le curseur sur « Aller au menu principal », et les
  // propositions, à leur arrivée, ne le reprenaient plus. Audit
  // d'accessibilité du 20 novembre 2026.
  assert.equal(departSansCurseur(null, false, "aller-au-menu"), null);
});

test("departSansCurseur : on entre par le contenu, pas par le premier bouton du document", () => {
  assert.equal(departSansCurseur("proposition", false, "aller-au-menu"), "proposition");
});

test("departSansCurseur : un écran sans rien d'autre garde la barre comme point de départ", () => {
  assert.equal(departSansCurseur(null, true, "aller-au-menu"), "aller-au-menu");
  assert.equal(departSansCurseur(null, true, null), null);
});

const pad = (index: number, opts: { presse?: number; mapping?: string } = {}): ManetteLue => ({
  index,
  mapping: opts.mapping ?? "standard",
  buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === opts.presse })),
});

test("aucune manette : rien à écouter", () => {
  assert.equal(choisirManette([], null), null);
});

test("une seule manette : on l'écoute sans attendre d'appui", () => {
  // Sinon la navigation au stick resterait morte tant qu'aucun bouton n'a été
  // touché — exactement le symptôme qu'on corrige.
  assert.equal(choisirManette([pad(0)], null), 0);
  assert.equal(choisirManette([pad(3)], null), 3);
});

test("un doublon muet ne vole pas la place de la vraie manette", () => {
  // Le cas qui obligeait à débrancher : le fantôme occupe l'emplacement 0.
  const fantome = pad(0);
  const vraie = pad(1, { presse: 0 });
  assert.equal(choisirManette([fantome, vraie], null), 1);
});

test("le choix tient entre deux appuis", () => {
  // Une fois désignée, elle le reste : sans cela, relâcher un bouton
  // renverrait au fantôme à la frame suivante.
  const fantome = pad(0);
  const vraie = pad(1);
  assert.equal(choisirManette([fantome, vraie], 1), 1);
});

test("une manette débranchée ne reste pas choisie", () => {
  assert.equal(choisirManette([pad(0), pad(2)], 1), 0);
});

test("sans aucun appui connu, le mapping standard l'emporte", () => {
  const exotique: ManetteLue = { index: 0, mapping: "", buttons: [] };
  assert.equal(choisirManette([exotique, pad(1)], null), 1);
});

test("aUnBoutonEnfonce ne regarde que les boutons", () => {
  assert.equal(aUnBoutonEnfonce(pad(0)), false);
  assert.equal(aUnBoutonEnfonce(pad(0, { presse: 9 })), true);
});

test("choisirEntree : la barre système n'est pas le point d'entrée", () => {
  // Elle est rendue avant le contenu : le premier élément du document est son
  // bouton retour, jamais celui qu'on est venu chercher.
  const contenu = ["duel", "playoffs"];
  assert.equal(choisirEntree(null, contenu), "duel");
});

test("choisirEntree : une cible déclarée l'emporte sur l'ordre du document", () => {
  assert.equal(choisirEntree("playoffs", ["duel", "playoffs"]), "playoffs");
});

test("choisirEntree : un élément marqué n'est jamais l'entrée, même seul à l'écran", () => {
  // Pendant la lecture, le drapeau « Signaler » était le seul élément du
  // contenu : la manette s'y posait d'office, et un appui sur A — au moment le
  // plus tendu de la partie — signalait la question.
  const pasDEntree = (el: string) => el === "signaler";
  assert.equal(choisirEntree(null, ["signaler"], pasDEntree), null);
  assert.equal(choisirEntree(null, ["signaler", "proposition"], pasDEntree), "proposition");
});

test("choisirEntree : sans cible dans le contenu, on ne choisit rien", () => {
  // Un écran qui vient d'être demandé n'a pas encore rendu ses boutons. Se
  // rabattre sur la barre système y plantait le curseur pour de bon — il a
  // atterri sur « Quitter » pendant une question, et le premier A a abandonné
  // le duel. Ne rien choisir laisse la reprise réessayer à l'image suivante.
  assert.equal(choisirEntree(null, []), null);
});

test("doitReprendreEntree : on ne prend la main que sur un curseur qu'on a posé", () => {
  // Pendant le décompte, les propositions sont désactivées et le curseur se
  // pose ailleurs ; quand elles s'activent, il doit les rejoindre.
  assert.equal(doitReprendreEntree("quitter", "quitter", "proposition"), true);

  // Mais dès que la personne a bougé, sa position lui appartient : la lui
  // prendre sous les doigts serait pire que le défaut qu'on corrige.
  assert.equal(doitReprendreEntree("un-choix-a-elle", "quitter", "proposition"), false);

  // Rien de mieux à proposer, ou déjà au bon endroit : on ne touche à rien.
  assert.equal(doitReprendreEntree("proposition", "proposition", "proposition"), false);
  assert.equal(doitReprendreEntree("quitter", "quitter", null), false);
  assert.equal(doitReprendreEntree(null, null, "proposition"), false);
});
