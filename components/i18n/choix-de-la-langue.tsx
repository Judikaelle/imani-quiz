"use client";

import { usePathname, useRouter } from "next/navigation";
import { useId } from "react";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { ecrireLangue } from "@/lib/i18n/changer";
import { LANGUES, NOMS_DES_LANGUES, type Langue } from "@/lib/i18n/langues";
import { adresseApresChoix } from "@/lib/seo/public";

/**
 * Poser la langue choisie : le cookie, puis une nouvelle demande au serveur.
 * Partagé par le choix des Options et par le menu du drapeau de la barre.
 */
export function useChoisirLaLangue(): (langue: Langue) => void {
  const router = useRouter();
  const chemin = usePathname();
  return (langue) => {
    ecrireLangue(langue);
    // Une page publique tient sa langue de son adresse : sans session, rafraîchir la laissait en français.
    // Chargement complet, comme le lien « English version » : la mise en page racine (`<html lang>`) ne se redessine pas à une navigation interne.
    const vers = adresseApresChoix(chemin, langue);
    if (vers) window.location.assign(vers);
    else router.refresh();
  };
}

/**
 * Le choix de la langue : chaque langue s'écrit dans la sienne, la courante est
 * marquée. On écrit le cookie, puis on redemande la page au serveur — qui la
 * rend dans la nouvelle langue sans quitter l'écran ni perdre la partie.
 */
export function ChoixDeLaLangue() {
  const choisir = useChoisirLaLangue();
  const langue = useLangue();
  const t = useT();
  const id = useId();

  const boutons = (
    <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
      {LANGUES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          onClick={() => choisir(l)}
          aria-pressed={langue === l}
          className="candy-btn px-5 py-2.5 text-sm"
          style={
            langue === l
              ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
              : { background: "var(--card)", borderColor: "var(--border)" }
          }
        >
          {NOMS_DES_LANGUES[l]}
        </button>
      ))}
    </div>
  );

  return (
    <div className="candy-card p-6">
      <p className="text-lg font-black" id={id}>
        {t.langue.titre}
      </p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">{t.langue.aide}</p>
      {boutons}
    </div>
  );
}
