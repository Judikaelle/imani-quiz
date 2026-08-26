import assert from "node:assert/strict";
import test from "node:test";
import { aUnBoutonEnfonce, choisirEntree, choisirManette, type ManetteLue } from "./choisir";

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

test("choisirEntree : sans cible dans le contenu, on ne choisit rien", () => {
  // Un écran qui vient d'être demandé n'a pas encore rendu ses boutons. Se
  // rabattre sur la barre système y plantait le curseur pour de bon — il a
  // atterri sur « Quitter » pendant une question, et le premier A a abandonné
  // le duel. Ne rien choisir laisse la reprise réessayer à l'image suivante.
  assert.equal(choisirEntree(null, []), null);
});
