"use client";

import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { envoyerRetourAction } from "@/app/retours/actions";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { Modale } from "@/components/ui/modale";
import { LONGUEUR_MAX_DU_RETOUR, manqueAuRetour } from "@/lib/retours/regles";
import { estAdministration, isInGame } from "@/lib/nav/routes";

/**
 * « Un retour ? » : un bouton discret en bas à gauche, à droite du choix de
 * la langue (components/ui/system-bar.tsx), sur tous les écrans
 * hors partie — comme la signature en bas à droite (components/ui/signature.tsx).
 * Au milieu d'une question, il serait une distraction et une cible de trop.
 *
 * Sans session, on demande un pseudo pour signer ; avec, c'est le sien.
 */
export function BoutonDeRetour({ signe }: { signe: boolean }) {
  const pathname = usePathname();
  const t = useT().retours;
  const langue = useLangue();
  const [ouverte, setOuverte] = useState(false);
  const [etat, setEtat] = useState<"saisie" | "envoi" | "merci">("saisie");
  const [erreur, setErreur] = useState<string | null>(null);
  const [texte, setTexte] = useState("");
  const manque = manqueAuRetour(texte);
  // L'instant où la fenêtre s'est ouverte : un robot remplit et envoie dans la même seconde (lib/retours/regles.ts).
  const [ouverteA, setOuverteA] = useState(0);
  const fermer = useCallback(() => {
    setOuverte(false);
    if (etat === "merci") setEtat("saisie");
    setErreur(null);
  }, [etat]);

  if (isInGame(pathname) || estAdministration(pathname)) return null;

  async function envoyer(form: FormData) {
    setEtat("envoi");
    setErreur(null);
    try {
      const r = await envoyerRetourAction(form.get("message"), pathname, form.get("pseudo"), langue, {
        piege: form.get("site"),
        ecouleMs: Date.now() - ouverteA,
      });
      if (r.ok) {
        setTexte("");
        return setEtat("merci");
      }
      setErreur(t.erreurs[r.erreur]);
    } catch {
      setErreur(t.erreurs.reseau);
    }
    setEtat("saisie");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOuverte(true);
          setOuverteA(Date.now());
        }}
        className="candy-btn fixed bottom-4 left-16 z-40 flex h-10 items-center px-3 text-xs"
        style={{ background: "var(--card)", borderColor: "var(--border)" }}
      >
        💬 {t.bouton}
      </button>
      <Modale titre={t.titre} ouverte={ouverte} onFermer={fermer}>
        {etat === "merci" ? (
          <p role="status" className="text-lg font-bold">{t.merci}</p>
        ) : (
          <form action={envoyer} className="flex flex-col gap-4">
            <p className="text-muted-foreground">{t.intro}</p>
            {/* Le piège : invisible pour les gens et les lecteurs d'écran, rempli par les robots qui remplissent tout. */}
            <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
            {!signe && (
              <label className="flex flex-col gap-1 font-bold">
                {t.pseudo}
                <input name="pseudo" required maxLength={24} autoComplete="nickname" className="rounded-xl border-2 border-border bg-background px-3 py-2 font-normal" />
              </label>
            )}
            <label className="flex flex-col gap-1 font-bold">
              {t.message}
              <textarea
                name="message"
                required
                maxLength={LONGUEUR_MAX_DU_RETOUR}
                rows={6}
                value={texte}
                onChange={(e) => setTexte(e.target.value)}
                aria-describedby="retour-manque"
                className="rounded-xl border-2 border-border bg-background px-3 py-2 font-normal"
              />
            </label>
            <p id="retour-manque" className="text-xs font-bold text-muted-foreground">
              {manque > 0 ? t.encore(manque) : "\u00a0"}
            </p>
            {erreur && <p role="alert" className="font-bold" style={{ color: "var(--candy-lose-texte)" }}>{erreur}</p>}
            <button type="submit" disabled={etat === "envoi" || manque > 0} className="candy-btn w-fit px-6 py-2" style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}>
              {etat === "envoi" ? t.envoi : t.envoyer}
            </button>
          </form>
        )}
      </Modale>
    </>
  );
}
