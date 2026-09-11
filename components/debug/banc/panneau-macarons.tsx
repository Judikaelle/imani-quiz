"use client";

import { phraseDuDeclencheur, VARIABLES } from "@/lib/reveal/declencheur";
import type {
  CibleMacaron,
  MacaronDef,
  OperateurMacaron,
  ReglageReveal,
  VariableMacaron,
} from "@/lib/reveal/reglage";
import type { Vise } from "@/lib/reveal/vise";

/** Les tons de la palette qu'un macaron peut porter, et leur nom en clair. */
const TONS: [string, string][] = [
  ["var(--candy-gold)", "or"],
  ["var(--candy-win)", "vert"],
  ["var(--candy-lose)", "rouge"],
  ["var(--candy-p1)", "bleu"],
  ["var(--candy-p2)", "rose"],
  ["var(--candy-magic)", "violet"],
];

/** Celles de globals.css qui posent quelque chose à l'écran plutôt que de l'agiter en boucle. */
const ANIMATIONS = ["duel-pop", "duel-boing", "duel-drop", "duel-rise", "duel-slam", "duel-from-left", "duel-from-right", "duel-gain", "duel-curtain"];

const CIBLES: [CibleMacaron, string][] = [
  ["les-deux", "les deux"],
  ["mien", "le mien"],
  ["sien", "le sien"],
  ["meneur", "qui mène"],
  ["traine", "qui traîne"],
];

const GROUPES = ["question", "confiance", "réponse", "tableau", "graphe"];

const champ = "w-full rounded-lg border-[3px] border-border bg-card px-2 py-1.5 text-xs font-bold";
const etiquette = "text-[0.6rem] font-black uppercase tracking-[0.12em] text-muted-foreground";

/**
 * Le catalogue, éditable.
 *
 * Le déclencheur se construit en trois listes plutôt qu'en code : c'est ce
 * qui permet d'écrire un macaron sans ouvrir le dépôt, et de l'enregistrer
 * dans un profil qui se relit. La phrase en français dessous n'est pas une
 * décoration — c'est le seul moyen de vérifier d'un coup d'œil qu'on a bien
 * dit ce qu'on voulait dire.
 */
export function PanneauMacarons({
  reglage,
  onChange,
  selection,
  onSelection,
  forcer,
  onForcer,
  onVise,
}: {
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
  selection: number;
  onSelection: (i: number) => void;
  forcer: boolean;
  onForcer: (v: boolean) => void;
  onVise: (v: Vise) => void;
}) {
  const macarons = reglage.macarons;
  const m = macarons[selection];

  // Survol pour la souris, focus pour la manette. Posé sur l'éditeur entier
  // plutôt que champ par champ : ils règlent tous le même macaron, et un
  // halo qui clignote d'un champ à l'autre fatiguerait pour rien.
  const designe = (id: string | undefined) => ({
    onMouseEnter: () => onVise(id ? { quoi: "macaron", id } : null),
    onMouseLeave: () => onVise(null),
    onFocus: () => onVise(id ? { quoi: "macaron", id } : null),
    onBlur: () => onVise(null),
  });

  const poser = (suite: Partial<MacaronDef>) =>
    onChange({ ...reglage, macarons: macarons.map((x, i) => (i === selection ? { ...x, ...suite } : x)) });

  const ajouter = () => {
    const nouveau: MacaronDef = {
      id: `macaron-${macarons.length + 1}`,
      emoji: "✨",
      texte: "",
      tone: "var(--candy-gold)",
      quand: { variable: "serie", operateur: ">=", valeur: 3 },
      cible: "les-deux",
      apparition: { groupe: 2, delaiMs: 0, animation: "duel-pop" },
      position: { x: 5, y: 45, rotation: -6 },
    };
    onChange({ ...reglage, macarons: [...macarons, nouveau] });
    onSelection(macarons.length);
    onForcer(true);
  };

  const supprimer = () => {
    if (macarons.length <= 1) return;
    onChange({ ...reglage, macarons: macarons.filter((_, i) => i !== selection) });
    onSelection(Math.max(0, selection - 1));
  };

  const dupliquer = () => {
    const copie = { ...m, id: `${m.id}-2` };
    onChange({ ...reglage, macarons: [...macarons.slice(0, selection + 1), copie, ...macarons.slice(selection + 1)] });
    onSelection(selection + 1);
  };

  const nature = VARIABLES[m?.quand.variable ?? "serie"].nature;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className={etiquette}>{macarons.length} macarons</h3>
        <button
          type="button"
          onClick={ajouter}
          className="candy-btn px-3 py-1 text-[0.7rem]"
          style={{ background: "var(--candy-magic)", borderColor: "#6f3fd0", color: "#150a2c" }}
        >
          + Nouveau
        </button>
      </div>

      <ul className="flex flex-col gap-1.5">
        {macarons.map((x, i) => (
          <li key={x.id}>
            <button
              type="button"
              onClick={() => onSelection(i)}
              {...designe(x.id)}
              aria-current={i === selection ? "true" : undefined}
              className="flex w-full items-center gap-2.5 rounded-xl border-[3px] bg-card px-2.5 py-1.5 text-left"
              style={{ borderColor: i === selection ? "var(--candy-gold)" : "var(--border)" }}
            >
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full border-[3px] text-sm"
                style={{ background: x.tone, borderColor: "rgba(255,255,255,0.9)", color: "var(--candy-ink)" }}
              >
                {x.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-black">{x.texte || x.id}</span>
                <span className="block truncate text-[0.65rem] text-muted-foreground">{phraseDuDeclencheur(x.quand)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {m && (
        <div className="flex flex-col gap-3 border-t-2 border-border pt-4" {...designe(m.id)}>
          <p className={etiquette}>Le macaron</p>
          <div className="grid grid-cols-[3rem_1fr] gap-2">
            <input className={`${champ} text-center text-base`} value={m.emoji} maxLength={4} onChange={(e) => poser({ emoji: e.target.value })} aria-label="Emoji" />
            <input className={champ} value={m.texte} placeholder="texte — gabarit : ×{serie}" onChange={(e) => poser({ texte: e.target.value })} aria-label="Texte" />
          </div>
          <input className={champ} value={m.id} onChange={(e) => poser({ id: e.target.value })} aria-label="Identifiant" />

          <p className={etiquette}>Ton</p>
          <div className="flex gap-2">
            {TONS.map(([v, nom]) => (
              <button
                key={v}
                type="button"
                onClick={() => poser({ tone: v })}
                aria-pressed={m.tone === v}
                title={nom}
                className="size-6 rounded-full border-[3px] border-white/80"
                style={{ background: v, outline: m.tone === v ? "3px solid var(--foreground)" : undefined, outlineOffset: "2px" }}
              />
            ))}
          </div>

          <p className={etiquette}>Déclencheur</p>
          <div className="grid grid-cols-[1fr_3.5rem_4.5rem] gap-1.5">
            <select
              className={champ}
              value={m.quand.variable}
              onChange={(e) => {
                const variable = e.target.value as VariableMacaron;
                const n = VARIABLES[variable].nature;
                poser({ quand: { variable, operateur: n === "nombre" ? ">=" : "vrai", valeur: n === "nombre" ? 2 : undefined } });
              }}
              aria-label="Variable"
            >
              {Object.entries(VARIABLES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <select
              className={champ}
              value={m.quand.operateur}
              disabled={nature !== "nombre"}
              onChange={(e) => poser({ quand: { ...m.quand, operateur: e.target.value as OperateurMacaron } })}
              aria-label="Opérateur"
            >
              <option value=">=">≥</option>
              <option value="<=">≤</option>
              <option value="==">=</option>
            </select>
            <input
              className={champ}
              type="number"
              value={m.quand.valeur ?? ""}
              disabled={nature !== "nombre"}
              onChange={(e) => poser({ quand: { ...m.quand, valeur: Number(e.target.value) } })}
              aria-label="Valeur"
            />
          </div>
          <p className="rounded-lg border-2 border-dashed border-border px-2.5 py-1.5 text-[0.7rem] font-bold" style={{ background: "color-mix(in srgb, var(--candy-magic) 10%, var(--card))" }}>
            {phraseDuDeclencheur(m.quand)}
          </p>

          <p className={etiquette}>Sur quel joueur</p>
          <div className="flex flex-wrap gap-1.5">
            {CIBLES.map(([v, nom]) => (
              <button
                key={v}
                type="button"
                onClick={() => poser({ cible: v })}
                aria-pressed={m.cible === v}
                className="rounded-lg border-2 px-2 py-1 text-[0.7rem] font-bold"
                style={
                  m.cible === v
                    ? { background: "var(--candy-magic)", borderColor: "#6f3fd0", color: "#150a2c" }
                    : { background: "var(--card)", borderColor: "var(--border)" }
                }
              >
                {nom}
              </button>
            ))}
          </div>

          <p className={etiquette}>Apparition</p>
          <div className="grid grid-cols-2 gap-2">
            <select
              className={champ}
              value={m.apparition.groupe}
              onChange={(e) => poser({ apparition: { ...m.apparition, groupe: Number(e.target.value) as MacaronDef["apparition"]["groupe"] } })}
              aria-label="Chapitre d'apparition"
            >
              {GROUPES.map((g, i) => (
                <option key={g} value={i}>
                  dès « {g} »
                </option>
              ))}
            </select>
            <select className={champ} value={m.apparition.animation} onChange={(e) => poser({ apparition: { ...m.apparition, animation: e.target.value } })} aria-label="Animation">
              {ANIMATIONS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-[1fr_auto] items-baseline gap-2">
            <label className="text-xs font-bold" htmlFor="mac-delai">
              délai d&apos;entrée
            </label>
            <output className="font-mono text-[0.7rem]" style={{ color: "var(--candy-gold)" }}>
              {m.apparition.delaiMs} ms
            </output>
          </div>
          <input
            id="mac-delai"
            type="range"
            min={0}
            max={1500}
            step={50}
            value={m.apparition.delaiMs}
            onChange={(e) => poser({ apparition: { ...m.apparition, delaiMs: Number(e.target.value) } })}
            style={{ accentColor: "var(--candy-gold)" }}
          />

          <p className={etiquette}>Position</p>
          <div className="grid grid-cols-3 gap-2">
            {(["x", "y", "rotation"] as const).map((axe) => (
              <label key={axe} className="flex flex-col gap-1 text-[0.65rem] font-bold text-muted-foreground">
                {axe}
                <input
                  className={champ}
                  type="number"
                  value={m.position[axe]}
                  onChange={(e) => poser({ position: { ...m.position, [axe]: Number(e.target.value) } })}
                />
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-[0.7rem] text-muted-foreground">
            <input type="checkbox" checked={forcer} onChange={(e) => onForcer(e.target.checked)} style={{ accentColor: "var(--candy-magic)" }} />
            le montrer même si la partie ne le déclenche pas — pour le placer
          </label>
          <p className="text-[0.65rem] leading-snug text-muted-foreground">
            Le côté du joueur adverse est le miroir de celui-ci : régler <span className="font-mono">x</span> règle les deux.
            On peut aussi attraper le macaron sur la scène.
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button type="button" onClick={dupliquer} className="candy-btn bg-card px-3 py-1.5 text-[0.7rem]">
              Dupliquer
            </button>
            <button
              type="button"
              onClick={supprimer}
              disabled={macarons.length <= 1}
              className="candy-btn bg-card px-3 py-1.5 text-[0.7rem] disabled:opacity-40"
              style={{ borderColor: "var(--candy-lose)", color: "var(--candy-lose)" }}
            >
              Supprimer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
