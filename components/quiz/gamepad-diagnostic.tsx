"use client";

import { useEffect, useState } from "react";
import { boutonsEnfonces, lireDirection, type PadLu } from "@/lib/gamepad/lecture";

/**
 * Ce que le navigateur dit des manettes branchées, en direct.
 *
 * Une manette qui « ne marche pas » recouvre au moins trois pannes très
 * différentes : le navigateur ne la voit pas du tout, il la voit mais avec un
 * mapping exotique dont les numéros ne correspondent à rien, ou il la voit
 * correctement et c'est le jeu qui l'ignore. Sans ce panneau, les trois se
 * ressemblent — et se corriger à l'aveugle coûte des allers-retours.
 */
interface Vue {
  index: number;
  id: string;
  mapping: string;
  boutons: number;
  axes: number[];
  enfonces: number[];
  direction: string;
}

export function GamepadDiagnostic() {
  const [vues, setVues] = useState<Vue[] | null>(null);
  /** Le focus du document conditionne tout : sans lui, aucun appui n'est transmis à la page. */
  const [focus, setFocus] = useState(true);
  /**
   * Combien de fois le navigateur a annoncé une connexion.
   *
   * Zéro alors qu'une manette est branchée est l'indice décisif : c'est que
   * le service de manettes du navigateur ne s'est jamais mis en route pour
   * cette page.
   */
  const [connexions, setConnexions] = useState(0);
  const [cherche, setCherche] = useState<string | null>(null);
  /**
   * L'API existe-t-elle seulement ?
   *
   * Un navigateur peut la retirer entièrement, ou la garder en la vidant. Les
   * deux se voient pareil depuis le jeu — zéro manette — mais ne se corrigent
   * pas au même endroit, d'où cette ligne.
   */
  const [api, setApi] = useState<string>("…");

  useEffect(() => {
    const compter = () => setConnexions((n) => n + 1);
    window.addEventListener("gamepadconnected", compter);
    return () => window.removeEventListener("gamepadconnected", compter);
  }, []);

  useEffect(() => {
    let raf = 0;
    const boucle = () => {
      const pads = navigator.getGamepads?.() ?? [];
      // Relevé dans la boucle plutôt que dans un effet à part : c'est un
      // rendu déclenché par une image d'animation, pas un état dérivé.
      setApi(typeof navigator.getGamepads === "function" ? "présente" : "absente");
      setFocus(document.hasFocus());
      setVues(
        pads
          .filter((g): g is Gamepad => g !== null)
          .map((g) => {
            const lu: PadLu = { mapping: g.mapping, buttons: g.buttons, axes: g.axes };
            return {
              index: g.index,
              id: g.id,
              mapping: g.mapping || "(non standard)",
              boutons: g.buttons.length,
              axes: [...g.axes].map((v) => Math.round(v * 100) / 100),
              enfonces: boutonsEnfonces(lu),
              direction: lireDirection(lu) ?? "—",
            };
          }),
      );
      raf = requestAnimationFrame(boucle);
    };
    raf = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="mt-5 border-t border-border pt-4">
      <p className="mb-1 text-xs font-black uppercase tracking-widest text-muted-foreground">Diagnostic</p>
      <p className="mb-3 font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
        API manette : <span className="font-bold">{api}</span> · fenêtre au premier plan :{" "}
        <span className="font-bold">{focus ? "oui" : "non"}</span> · connexions annoncées :{" "}
        <span className="font-bold">{connexions}</span>
      </p>
      {/* Une lecture déclenchée par un clic, donc depuis un contexte que le
          navigateur considère comme activé par la personne — ce que la boucle
          d'animation n'est jamais. Sur les navigateurs qui réservent l'accès
          aux périphériques à ces contextes, c'est ce bouton qui révèle la
          manette. */}
      <button
        type="button"
        onClick={() => {
          const pads = navigator.getGamepads?.() ?? [];
          setCherche(`${pads.filter(Boolean).length} manette(s) au moment du clic`);
        }}
        className="candy-btn mb-3 bg-card px-4 py-2 text-xs"
      >
        Chercher la manette
      </button>
      {cherche && <p className="mb-3 font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">{cherche}</p>}

      {vues === null || vues.length === 0 ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Aucune manette vue par le navigateur. Clique dans la fenêtre, puis appuie sur un bouton : c&apos;est ce
          geste qui la révèle. Si rien n&apos;apparaît, le blocage est dans le navigateur et non dans le jeu.
          <br />
          <span className="mt-2 block">
            Sous Linux, avec un navigateur dérivé de Firefox installé en Flatpak : il lui faut l&apos;accès à udev,
            sans quoi il ne trouve aucune manette tant qu&apos;on ne la rebranche pas. En terminal :{" "}
            <code className="break-all">flatpak override --user --filesystem=/run/udev:ro NOM.DU.PAQUET</code>
          </span>
        </p>
      ) : (
        <ul className="flex flex-col gap-3 font-mono text-[calc(0.7rem*var(--echelle-texte,1))] leading-relaxed">
          {vues.map((v) => (
            <li key={v.index} className="candy-panel px-4 py-3">
              <p className="font-bold">
                #{v.index} · {v.mapping} · {v.boutons} boutons · {v.axes.length} axes
              </p>
              <p className="truncate text-muted-foreground">{v.id}</p>
              <p>
                enfoncés : <span className="font-bold">{v.enfonces.length ? v.enfonces.join(" ") : "—"}</span> ·
                direction lue : <span className="font-bold">{v.direction}</span>
              </p>
              <p className="text-muted-foreground">axes : {v.axes.join("  ")}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
