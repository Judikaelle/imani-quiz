import assert from "node:assert/strict";
import test from "node:test";
import { aUnBoutonEnfonce, choisirManette, type ManetteLue } from "./choisir";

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
