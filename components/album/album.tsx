"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { PeauDAutocollant } from "@/components/multi/reveal-pieces";
import { CroixDeFermeture } from "@/components/ui/croix-de-fermeture";
import { DateLocale } from "@/components/ui/date-locale";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";
import { type Album, CAPACITE_DE_L_ALBUM, type CaseDeLAlbum, type Famille, RARETES_DE_L_ALBUM, type Succes } from "@/lib/album/catalogue";
import { ficheTraduite } from "@/lib/album/traduire";
import type { Dictionnaire } from "@/lib/i18n/fr";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import { RARETES, type Rarete } from "@/lib/reveal/rarete";

/**
 * L'onglet Album de l'Historique — la maquette retenue par Pierre le
 * 30 octobre 2026 : la progression, les dix cases, la fiche de chacune, et
 * les succès à côté. Les autocollants viennent de lib/album/.
 */

/** La pastille d'une rareté : la couleur de son métal. */
export const TEINTE_DE_RARETE: Record<Rarete, string> = {
  commune: "#e0a774",
  foil: "#c9d0dc",
  holo: "#ffc63d",
  legendaire: "#d8b4ff",
};

/** Le nom d'une rareté dans la langue de `t` : le français de la liste sans lui. */
export const nomDeRarete = (r: Rarete, t?: Dictionnaire) => t?.collection.album.raretesNoms[r] ?? RARETES.find((x) => x.id === r)?.nom ?? r;
const chanceDe = (r: Rarete) => Math.round((RARETES.find((x) => x.id === r)?.chance ?? 0) * 100);
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const FAMILLES: (Famille | "tout")[] = ["tout", "exploit", "ensemble", "gaffe"];

export function AlbumDAutocollants({ album, succes, noms }: { album: Album; succes: Succes[]; noms: Record<string, string> }) {
  const t = useT();
  const c = t.collection.album;
  const [vue, setVue] = useState<"autocollants" | "succes">("autocollants");
  const [famille, setFamille] = useState<Famille | "tout">("tout");
  const [ouverte, setOuverte] = useState<string | null>(null);
  const fiche = album.cases.find((c) => c.entree.titre === ouverte) ?? null;
  const atteints = succes.filter((s) => s.atteintLe !== null).length;
  const visibles = album.cases.filter((c) => famille === "tout" || c.entree.famille === famille);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid items-center gap-x-6 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-2">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="candy-title text-4xl leading-none" data-album-remplies={album.remplies}>
              {c.sur(album.remplies, CAPACITE_DE_L_ALBUM)}
            </span>
            <span className="text-sm text-muted-foreground">{c.casesRemplies}</span>
          </p>
          <div className="h-3 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
            <div className="h-full rounded-full" style={{ width: `${(album.remplies / CAPACITE_DE_L_ALBUM) * 100}%`, background: "var(--candy-p1)" }} />
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-muted-foreground">
            {RARETES_DE_L_ALBUM.map((r) => (
              <span key={r} className="inline-flex items-center gap-1.5">
                <span className="inline-block size-3 rounded-full" style={{ background: TEINTE_DE_RARETE[r] }} aria-hidden="true" />
                {majuscule(nomDeRarete(r, t))} {album.parRarete[r]}/{album.cases.length}
              </span>
            ))}
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={c.dansLAlbum}>
          <Pilule active={vue === "autocollants"} onClick={() => setVue("autocollants")}>
            {c.autocollants} · {album.remplies}/{CAPACITE_DE_L_ALBUM}
          </Pilule>
          <Pilule active={vue === "succes"} onClick={() => setVue("succes")}>
            {c.succes} · {atteints}/{succes.length}
          </Pilule>
        </div>
      </div>

      {vue === "autocollants" ? (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label={c.filtrer}>
            {FAMILLES.map((f) => (
              <Pilule key={f} active={famille === f} onClick={() => setFamille(f)}>
                {c.familles[f]}
              </Pilule>
            ))}
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label={c.listeDesAutocollants}>
            {visibles.map((cas) => (
              <li key={cas.entree.titre}>
                <CaseDAlbum c={cas} onOuvrir={() => setOuverte(cas.entree.titre)} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <ListeDesSucces succes={succes} />
      )}

      {fiche && <FicheDAutocollant c={fiche} noms={noms} onFermer={() => setOuverte(null)} />}
    </div>
  );
}

function Pilule({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="h-9 rounded-full border-2 border-foreground/15 px-3.5 text-sm font-bold transition-colors"
      style={active ? { background: "var(--foreground)", color: "var(--background)", borderColor: "var(--foreground)" } : { color: "var(--muted-foreground)" }}
    >
      {children}
    </button>
  );
}

/** Les quatre pastilles d'une case : les raretés qu'on a, du bronze au shiny. */
function Pastilles({ c }: { c: CaseDeLAlbum }) {
  const t = useT();
  return (
    <span className="flex gap-1.5" aria-label={t.collection.album.raretes(RARETES_DE_L_ALBUM.filter((r) => c.parRarete[r] > 0).map((r) => nomDeRarete(r, t)))}>
      {RARETES_DE_L_ALBUM.map((r) => (
        <span
          key={r}
          className="inline-block size-3 rounded-full border-2"
          style={c.parRarete[r] > 0 ? { background: TEINTE_DE_RARETE[r], borderColor: TEINTE_DE_RARETE[r] } : { borderColor: "var(--border)" }}
        />
      ))}
    </span>
  );
}

function CaseDAlbum({ c, onOuvrir }: { c: CaseDeLAlbum; onOuvrir: () => void }) {
  const t = useT();
  const f = ficheTraduite(t, c.entree.titre, c.entree.sous, c.entree.comment);
  const remplie = c.plusRare !== null;
  return (
    <button
      type="button"
      onClick={onOuvrir}
      data-case={c.entree.titre}
      data-remplie={remplie ? "" : undefined}
      className={`album-case flex h-full w-full flex-col items-center gap-2 rounded-3xl border-[3px] px-2 pb-3 pt-4 text-center transition hover:opacity-90 ${
        remplie ? "candy-card" : "border-dashed border-foreground/20"
      }`}
    >
      {remplie ? (
        <span className="album-autocollant grid h-20 place-items-center">
          <PeauDAutocollant a={{ titre: c.entree.titre, sous: c.entree.sous, rarete: c.plusRare! }} data={false} />
        </span>
      ) : (
        <span className="grid h-20 w-full place-items-center rounded-2xl border-[3px] border-dashed border-foreground/20 candy-title text-4xl text-muted-foreground">
          ?
        </span>
      )}
      {/* Vide, la case ne dit pas son nom : elle dit comment l'avoir. */}
      {remplie ? (
        <span className="text-sm font-black leading-tight">{f.titre}</span>
      ) : (
        <span className="text-xs font-semibold leading-snug text-muted-foreground">{f.comment}</span>
      )}
      <Pastilles c={c} />
      <span className="font-mono text-xs font-bold text-muted-foreground">{remplie ? `×${c.total}` : t.collection.album.pasEncore}</span>
    </button>
  );
}

/**
 * La fiche d'un autocollant : ses quatre raretés côte à côte, et son histoire.
 *
 * Rendue dans <body>, comme les autres fenêtres du jeu : la page vit dans un
 * conteneur `relative z-10` qui bornerait le voile.
 */
function FicheDAutocollant({ c, noms, onFermer }: { c: CaseDeLAlbum; noms: Record<string, string>; onFermer: () => void }) {
  const t = useT();
  const a = t.collection.album;
  const f = ficheTraduite(t, c.entree.titre, c.entree.sous, c.entree.comment);
  const boite = useRef<HTMLDivElement>(null);
  usePiegeAFocus(boite, true);
  // Échap et B referment, comme toute fenêtre du jeu.
  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
    };
    window.addEventListener("keydown", auClavier);
    window.addEventListener("duel:fermer", onFermer);
    return () => {
      window.removeEventListener("keydown", auClavier);
      window.removeEventListener("duel:fermer", onFermer);
    };
  }, [onFermer]);

  const lignes: { libelle: string; valeur: ReactNode }[] = [];
  if (c.total > 0) lignes.push({ libelle: a.enTout, valeur: a.fois(c.total) });
  if (c.premiere) lignes.push({ libelle: a.laPremiere, valeur: <DateLocale ms={c.premiere.quand} options={{ day: "numeric", month: "long", year: "numeric" }} /> });
  if (c.derniere && c.total > 1) lignes.push({ libelle: a.laDerniere, valeur: <DateLocale ms={c.derniere.quand} options={{ day: "numeric", month: "long", year: "numeric" }} /> });
  if (c.matiere) lignes.push({ libelle: a.lePlusSouvent, valeur: a.lePlusSouventDans(libelleDesMatieres(c.matiere.theme, (s) => noms[s], t), c.matiere.fois) });

  return createPortal(
    <div
      ref={boite}
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-de-la-fiche"
      className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-4 py-6"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onFermer();
      }}
    >
      <div className="candy-card flex max-h-full w-full max-w-3xl flex-col gap-5 overflow-y-auto p-6 text-left">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="titre-de-la-fiche" className="candy-title text-4xl leading-none">
              {f.titre}
            </h2>
            <p className="text-sm font-semibold text-muted-foreground">{f.comment}</p>
          </div>
          <CroixDeFermeture onFermer={onFermer} />
        </div>

        <p className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.16em] text-muted-foreground">
          {a.ensembleDesRaretes(RARETES_DE_L_ALBUM.filter((r) => c.parRarete[r] > 0).length)}
        </p>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {RARETES_DE_L_ALBUM.map((r) => (
            <li key={r} className="flex flex-col items-center gap-2 text-center" data-version={r}>
              {c.parRarete[r] > 0 ? (
                <span className="album-autocollant grid h-20 place-items-center">
                  <PeauDAutocollant a={{ titre: c.entree.titre, sous: c.entree.sous, rarete: r }} data={false} />
                </span>
              ) : (
                <span className="grid h-20 w-full place-items-center rounded-2xl border-[3px] border-dashed border-foreground/20 candy-title text-3xl text-muted-foreground">
                  ?
                </span>
              )}
              <span className="text-sm font-black">{majuscule(nomDeRarete(r, t))}</span>
              <span className="font-mono text-xs font-bold text-muted-foreground">
                {c.parRarete[r] > 0 ? `×${c.parRarete[r]}` : a.pasEncore} · {a.chance(chanceDe(r))}
              </span>
            </li>
          ))}
        </ul>

        {lignes.length > 0 && (
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
            {lignes.map((l) => (
              <div key={l.libelle} className="contents">
                <dt className="text-muted-foreground">{l.libelle}</dt>
                <dd className="font-bold">{l.valeur}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>,
    document.body,
  );
}

function ListeDesSucces({ succes }: { succes: Succes[] }) {
  const t = useT();
  const a = t.collection.album;
  return (
    <ul className="flex flex-col gap-3" aria-label={a.listeDesSucces}>
      {succes.map((s) => {
        const texte = (t.collection.succes as Record<string, { nom: string; description: string } | undefined>)[s.id] ?? s;
        const detail = s.detail ? a.detail[s.detail.code](ficheTraduite(t, s.detail.titre).titre) : null;
        const atteint = s.atteintLe !== null;
        return (
          <li
            key={s.id}
            data-succes={s.id}
            data-atteint={atteint ? "" : undefined}
            className="candy-card grid items-center gap-4 px-5 py-4 sm:grid-cols-[3rem_minmax(0,1fr)_14rem]"
            style={atteint ? { borderColor: "var(--candy-gold)" } : undefined}
          >
            <span
              className="hidden size-12 place-items-center rounded-full sm:grid"
              style={{ background: atteint ? "var(--candy-gold)" : "color-mix(in srgb, var(--foreground) 12%, transparent)" }}
              aria-hidden="true"
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={atteint ? "var(--candy-ink)" : "var(--muted-foreground)"} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z" />
              </svg>
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-black">{texte.nom}</span>
              <span className="text-xs font-semibold text-muted-foreground">{texte.description}</span>
            </span>
            <span className="flex flex-col gap-1.5">
              <span className="h-2.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${(s.progres / s.objectif) * 100}%`, background: atteint ? "var(--candy-gold)" : "var(--candy-p1)" }}
                />
              </span>
              <span className="text-right font-mono text-xs font-bold text-muted-foreground">
                {atteint ? (
                  <>
                    {a.obtenuLe} <DateLocale ms={s.atteintLe!} options={{ day: "numeric", month: "long" }} />
                  </>
                ) : (
                  `${a.progres(s.progres, s.objectif)}${detail ? ` — ${detail}` : ""}`
                )}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
