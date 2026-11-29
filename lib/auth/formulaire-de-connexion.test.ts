import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LoginForm } from "@/components/auth/login-form";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { fr } from "@/lib/i18n/fr";
import type { Langue } from "@/lib/i18n/langues";
import { champManquant } from "./champ-manquant";

/**
 * Le formulaire de connexion dit ce qu'il attend.
 *
 * Ses trois champs n'avaient qu'un placeholder, qui s'efface à la première
 * lettre : le prénom de démonstration, seul à dire à quoi il sert, perdait
 * son explication dès qu'on tapait. Et tant qu'un champ était vide, « Se
 * connecter » restait désactivé sans dire pourquoi : hors de la tabulation et
 * de la manette, et Entrée ne faisait rien. Relevé par l'audit
 * d'accessibilité du 20 novembre 2026.
 */
const vide = { username: "", password: "", isDemo: false, displayName: "" };

describe("le champ qui manque", () => {
  it("se nomme, dans l'ordre de l'écran", () => {
    assert.equal(champManquant(vide)?.champ, "identifiant");
    assert.equal(champManquant({ ...vide, username: "tony" })?.champ, "mot-de-passe");
    assert.equal(champManquant({ ...vide, username: "demo", password: "x", isDemo: true })?.champ, "prenom");
    assert.equal(champManquant({ ...vide, username: "demo", password: "x", isDemo: true, displayName: "Camille" }), null);
    assert.equal(champManquant({ ...vide, username: "tony", password: "x" }), null);
  });

  it("dit lequel, en toutes lettres", () => {
    const dit = (champ: "identifiant" | "mot-de-passe" | "prenom") => fr.connexion.manque[champ];
    assert.match(dit(champManquant(vide)!.champ), /identifiant/i);
    assert.match(dit(champManquant({ ...vide, username: "tony" })!.champ), /mot de passe/i);
    assert.match(dit(champManquant({ ...vide, username: "demo", password: "x", isDemo: true })!.champ), /pseudo/i);
  });

  it("ne compte pas des espaces pour un identifiant", () => {
    assert.equal(champManquant({ ...vide, username: "   ", password: "x" })?.champ, "identifiant");
  });
});

describe("le formulaire de connexion", () => {
  const rendu = (langue: Langue) =>
    renderToStaticMarkup(createElement(FournisseurDeLangue, { langue } as ComponentProps<typeof FournisseurDeLangue>, createElement(LoginForm, { next: "/" })));
  const html = rendu("fr");

  it("se dit en anglais quand la langue l'est", () => {
    const en = rendu("en");
    assert.match(en, /<label[^>]*>Username<\/label>/);
    assert.match(en, />Log in<\/button>/);
    assert.doesNotMatch(en, /Identifiant|Se connecter/);
  });

  it("a une étiquette visible, reliée, pour l'identifiant et le mot de passe", () => {
    for (const texte of ["Identifiant", "Mot de passe"]) {
      const etiquette = html.match(new RegExp(`<label[^>]*for="([^"]+)"[^>]*>${texte}</label>`));
      assert.ok(etiquette, `pas d'étiquette « ${texte} »`);
      assert.match(html, new RegExp(`<input[^>]*id="${etiquette[1]}"`), `« ${texte} » ne vise aucun champ`);
    }
  });

  it("donne une étiquette et une consigne qui restent au prénom de démonstration", () => {
    // Le champ n'apparaît qu'en tapant « demo » : le rendu statique ne le
    // voit pas, la source si.
    const source = readFileSync(join(import.meta.dirname, "..", "..", "components", "auth", "login-form.tsx"), "utf8");
    assert.match(source, /<label htmlFor="prenom-de-demo"/);
    assert.match(source, /aria-describedby="consigne-du-prenom"/);
  });

  it("laisse « Se connecter » actif, champs vides compris", () => {
    const bouton = html.match(/<button[^>]*type="submit"[^>]*>/)?.[0] ?? "";
    assert.ok(bouton, "pas de bouton d'envoi");
    // L'attribut, pas la classe `disabled:opacity-50`.
    assert.doesNotMatch(bouton, /\sdisabled(=|\s|>)/);
  });

  it("a une alerte montée d'avance pour dire ce qui manque", () => {
    assert.match(html, /role="alert"/);
  });
});
