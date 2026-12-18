import assert from "node:assert/strict";
import test from "node:test";
import { duckFor, duckGain, ducking, onDuck } from "./duck";

const db = (g: number) => Math.round(20 * Math.log10(g) * 10) / 10;

test("duck : un clic d'interface ne baisse rien", () => {
  let heard = 0;
  const off = onDuck(() => heard++);
  duckFor("pick", 0.5, 1, 100);
  assert.equal(heard, 0);
  assert.equal(duckGain(100.1), 1);
  off();
});

test("duck : la victoire baisse la musique de 12 dB, tenue pendant le son, puis revient en 0,4 s", () => {
  duckFor("win", 5.6, 1, 200);
  assert.equal(db(duckGain(200)), 0);
  assert.equal(db(duckGain(200.01)), -6);
  assert.equal(db(duckGain(200.02)), -12);
  assert.equal(db(duckGain(205)), -12);
  assert.equal(db(duckGain(205.8)), -6);
  assert.equal(db(duckGain(206.1)), 0);
  assert.equal(ducking(206.1), false);
});

test("duck : deux sons qui se chevauchent, le plus profond l'emporte", () => {
  duckFor("right", 1.1, 1, 300);
  duckFor("fail", 2.2, 1, 300.5);
  assert.equal(db(duckGain(300.3)), -6);
  assert.equal(db(duckGain(301)), -10);
  assert.equal(ducking(301), true);
});

test("duck : des effets réglés à zéro ne baissent pas la musique", () => {
  duckFor("win", 5.6, 0, 400);
  assert.equal(ducking(400.1), false);
  assert.equal(duckGain(400.1), 1);
});
