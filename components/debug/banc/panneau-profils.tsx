"use client";

import { useEffect, useState, useTransition } from "react";
import {
  chargerProfil,
  ecritureDesProfils,
  enregistrerProfil,
  listerProfils,
  type ProfilListe,
  rendreActif,
} from "@/app/debug/banc-actions";
import type { ReglageReveal } from "@/lib/reveal/reglage";

const champ = "w-full rounded-lg border-[3px] border-border bg-card px-2 py-1.5 text-xs font-bold";
const etiquette = "text-[calc(0.6rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.12em] text-muted-foreground";

/**
 * Les profils, pour se faire des propositions à deux.
 *
 * Un profil est un fichier de `profils-reveal/`, commité comme le reste : on
 * règle un soir, on enregistre sous un nom, on pousse, et l'autre ouvre le
 * même Banc sur le même réglage. Comparer deux propositions devient lire un
 * diff, ce qu'aucune capture d'écran ne permet.
 *
 * `actif.json` est le seul que le jeu lit. « Rendre actif » le recopie —
 * c'est le geste qui met un réglage devant les joueurs, et il est séparé de
 * l'enregistrement exprès.
 */
export function PanneauProfils({
  reglage,
  onCharger,
  sale,
  onPropre,
}: {
  reglage: ReglageReveal;
  /** Pose ce profil comme réglage courant ET comme repère : il devient « propre ». */
  onCharger: (r: ReglageReveal) => void;
  sale: boolean;
  /** Le réglage courant vient d'être écrit sur le disque : il devient le repère. */
  onPropre: () => void;
}) {
  const [profils, setProfils] = useState<ProfilListe[]>([]);
  const [choisi, setChoisi] = useState("actif");
  const [nom, setNom] = useState("");
  const [mot, setMot] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  // Faux tant qu'on ne sait pas : un bouton grisé une seconde de trop vaut
  // mieux qu'un bouton qui échoue.
  const [ecriture, setEcriture] = useState(false);
  const rafraichir = () => void listerProfils().then(setProfils).catch(() => setProfils([]));
  useEffect(rafraichir, []);
  useEffect(() => {
    ecritureDesProfils().then(setEcriture).catch(() => setEcriture(false));
  }, []);

  const dire = (m: string) => {
    setMot(m);
    window.setTimeout(() => setMot(null), 4000);
  };

  const agir = (quoi: () => Promise<void>) =>
    demarrer(async () => {
      try {
        await quoi();
      } catch (e) {
        dire(e instanceof Error ? e.message : "Ça n'a pas marché.");
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <p className={etiquette}>Les profils du dépôt</p>

      <select className={champ} value={choisi} onChange={(e) => setChoisi(e.target.value)} aria-label="Profil">
        {profils.length === 0 && <option value="actif">actif</option>}
        {profils.map((p) => (
          <option key={p.nom} value={p.nom}>
            {p.nom}
            {p.nom === "actif" ? " — servi aux joueurs" : p.actif ? " — c'est lui qui est actif" : ""} · v{p.base}
          </option>
        ))}
      </select>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={enCours}
          onClick={() =>
            agir(async () => {
              const r = await chargerProfil(choisi);
              if (!r) return dire("Profil introuvable.");
              // `onCharger` pose le profil ET le repère. Appeler `onPropre`
              // derrière écrasait le profil tout juste chargé par celui que
              // sa fermeture avait capturé — charger ne changeait donc rien,
              // et le message annonçait pourtant le contraire.
              onCharger(r);
              dire(`« ${choisi} » chargé.`);
            })
          }
          className="candy-btn bg-card px-3 py-1.5 text-[calc(0.7rem*var(--echelle-texte,1))]"
        >
          Charger
        </button>
        <button
          type="button"
          disabled={enCours || !sale || !ecriture}
          onClick={() =>
            agir(async () => {
              const cible = choisi === "actif" ? reglage.meta.nom : choisi;
              const { nom: ecrit } = await enregistrerProfil(cible, reglage);
              onPropre();
              rafraichir();
              dire(`Écrit dans profils-reveal/${ecrit}.json`);
            })
          }
          className="candy-btn bg-card px-3 py-1.5 text-[calc(0.7rem*var(--echelle-texte,1))] disabled:opacity-40"
        >
          Enregistrer
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <p className={etiquette}>Enregistrer sous</p>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <input className={champ} value={nom} placeholder="reveal-plus-vif" onChange={(e) => setNom(e.target.value)} aria-label="Nom du nouveau profil" />
          <button
            type="button"
            disabled={enCours || nom.trim() === "" || !ecriture}
            onClick={() =>
              agir(async () => {
                const { nom: ecrit } = await enregistrerProfil(nom, reglage);
                setNom("");
                onPropre();
                rafraichir();
                setChoisi(ecrit);
                dire(`Écrit dans profils-reveal/${ecrit}.json`);
              })
            }
            className="candy-btn bg-card px-3 py-1.5 text-[calc(0.7rem*var(--echelle-texte,1))] disabled:opacity-40"
          >
            Écrire
          </button>
        </div>
      </div>

      <button
        type="button"
        disabled={enCours || choisi === "actif" || !ecriture}
        onClick={() =>
          agir(async () => {
            await rendreActif(choisi);
            rafraichir();
            dire(`« ${choisi} » est désormais ce que le jeu sert. Recharge la page pour le voir en partie.`);
          })
        }
        className="candy-btn px-3 py-2 text-[calc(0.7rem*var(--echelle-texte,1))] disabled:opacity-40"
        style={{ background: "var(--candy-magic)", borderColor: "#6f3fd0", color: "#150a2c" }}
      >
        Rendre actif
      </button>

      {mot && (
        <p role="status" className="rounded-lg border-2 border-border bg-card px-2.5 py-1.5 text-[calc(0.7rem*var(--echelle-texte,1))] font-bold">
          {mot}
        </p>
      )}

      <p className="text-[calc(0.65rem*var(--echelle-texte,1))] leading-relaxed text-muted-foreground">
        Les profils sont des fichiers de <span className="font-mono">profils-reveal/</span>, à committer comme le reste.
        <span className="font-mono"> actif.json</span> est le seul que le jeu lit, au chargement du module — d&apos;où le
        rechargement après « Rendre actif ».
      </p>
      {!ecriture && (
        <p className="text-[calc(0.65rem*var(--echelle-texte,1))] font-bold leading-relaxed text-muted-foreground">
          Les profils ne s&apos;écrivent que sur un poste de développement : ici, on peut les charger et les regarder,
          pas les enregistrer.
        </p>
      )}
    </div>
  );
}
