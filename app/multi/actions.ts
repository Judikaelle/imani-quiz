"use server";

import { headers } from "next/headers";
import { getSessionUsername } from "@/lib/auth/session";
import { langueDeLaRequete } from "@/lib/i18n/serveur";
import { avancerReveal, miserMulti, repondreMulti } from "@/lib/multi/jeu";
import {
  basculerEcranTele,
  rejouerALaTele,
  retirerDeLaTable,
  choisirAvatarMulti,
  creerPartie,
  type CreerPartieOptions,
  lancerPartie,
  modifierReglagesPartie,
  quitterPartie,
  reglerLesBots,
  type ReglagesDePartie,
  retirerBot,
  emettreEmoteMulti,
} from "@/lib/multi/salle";
import { type Changement, changementRecevable, changerDeFormat, type FormatDuSalon } from "@/lib/multi/format-du-salon";
import { rejoindreAuCode, type Rejoint } from "@/lib/multi/rejoindre";
import type { Confidence } from "@/lib/quiz/confidence";
import { adresseDe } from "@/lib/securite/limites";
import { refusDeCreation } from "@/lib/securite/quota";

async function requireUsername(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Connexion requise");
  return username;
}

/** Un refus du quota de création, par code que l'écran met en phrase — voir lib/securite/quota.ts. */
export async function creerPartieAction(options?: CreerPartieOptions): Promise<{ id: string; code: string } | { refus: string }> {
  const username = await requireUsername();
  const refus = await refusDeCreation(username, adresseDe(await headers()));
  if (refus) return { refus };
  // La langue de l'hôte, lue ici et non dans les options : celle de la partie. Chacun la lit dans la sienne (lib/multi/langue-du-lecteur.ts).
  return creerPartie(username, options, await langueDeLaRequete());
}

/**
 * La table de ce code, quel que soit son mode (lib/multi/rejoindre.ts) — la
 * carte « Rejoindre » de Jouer. Sans code, rien : voir
 * components/menu/rejoindre-une-table.tsx.
 */
export async function rejoindrePartieAction(code: string): Promise<Rejoint> {
  const username = await requireUsername();
  return code.trim() ? rejoindreAuCode(code, username) : { error: "not_found" };
}

export async function choisirAvatarMultiAction(partieId: string, avatarId: string) {
  await choisirAvatarMulti(partieId, await requireUsername(), avatarId);
}

/** L'emote que ce joueur joue en ce moment — diffusée à tous, polie chaque seconde. */
export async function emettreEmoteAction(partieId: string, emote: string) {
  await emettreEmoteMulti(partieId, await requireUsername(), emote);
}

/** L'écran de l'hôte devient la télé du salon, ou revient à la table — voir lib/multi/ecran-tele.ts. */
export async function basculerEcranTeleAction(partieId: string, tele: boolean) {
  return basculerEcranTele(partieId, await requireUsername(), !!tele);
}

export async function lancerPartieAction(partieId: string) {
  await lancerPartie(partieId, await requireUsername());
}

export async function quitterPartieAction(partieId: string) {
  await quitterPartie(partieId, await requireUsername());
}

// Seul le choix passe : le serveur corrige et chronomètre (voir repondreMulti),
// et dit s'il a retenu la réponse — l'écran retire la tuile sinon.
export async function repondreMultiAction(
  partieId: string,
  questionId: string,
  choice: string,
  annonceMs?: number,
  // Souris, doigt, clavier ou manette : le trajet d'une royale le garde. Le
  // serveur écrit « souris » pour tout ce qu'il ne reconnaît pas.
  entree?: string,
): Promise<boolean> {
  return repondreMulti(partieId, await requireUsername(), questionId, choice, annonceMs, entree, await langueDeLaRequete());
}

export async function miserMultiAction(partieId: string, questionId: string, confidence: Confidence, annonceMs?: number) {
  await miserMulti(partieId, await requireUsername(), questionId, confidence, annonceMs);
}

export async function avancerRevealAction(partieId: string, depuis: number) {
  await avancerReveal(partieId, await requireUsername(), depuis);
}

export async function retirerBotAction(partieId: string, bot: string) {
  await retirerBot(partieId, await requireUsername(), bot);
}

/** La tuile « Bots » du salon : le nombre voulu, d'un geste — voir reglerLesBots. */
export async function reglerLesBotsAction(partieId: string, nombre: number) {
  await reglerLesBots(partieId, await requireUsername(), nombre);
}

/**
 * La tuile « Format » du salon — voir lib/multi/format-du-salon.ts. Passer
 * d'une table à l'autre en ouvre une nouvelle : le quota de création compte.
 */
export async function changerDeFormatAction(depuis: { genre: "partie" | "match"; id: string }, format: FormatDuSalon): Promise<Changement> {
  const username = await requireUsername();
  if (!changementRecevable(depuis, format)) return { refus: "salon-ferme" };
  const changeDeTable = depuis.genre === "partie" ? format !== "rapide" : format === "rapide";
  if (changeDeTable) {
    const refus = await refusDeCreation(username, adresseDe(await headers()));
    if (refus) return { refus };
  }
  return changerDeFormat(depuis, username, format);
}

/** L'hôte retouche questions, temps ou vies au salon — voir modifierReglagesPartie. */
export async function modifierReglagesAction(partieId: string, reglages: ReglagesDePartie) {
  await modifierReglagesPartie(partieId, await requireUsername(), reglages);
}

/** Devant une télé : faire sortir de la table un téléphone parti (lib/multi/salle.ts, retirerDeLaTable). */
export async function retirerDeLaTableAction(partieId: string, cible: string) {
  await retirerDeLaTable(partieId, await requireUsername(), cible);
}

/**
 * « Rejouer » devant une télé : un salon pareil, la table déjà assise. Même
 * quota qu'une création — c'en est une.
 */
export async function rejouerALaTeleAction(partieId: string): Promise<{ id: string } | { refus: string }> {
  const username = await requireUsername();
  const refus = await refusDeCreation(username, adresseDe(await headers()));
  if (refus) return { refus };
  return rejouerALaTele(partieId, username);
}
