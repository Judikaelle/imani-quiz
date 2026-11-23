"use client";

import { useActionState, useState } from "react";
import { retoucherQuestionAction } from "@/app/debug/actions";
import {
  CHAMP_LABELS,
  type EtatQuestion,
  LONGUEUR_CONSEILLEE_ASTUCE,
  LONGUEUR_MAX_ASTUCE,
  NIVEAU_LABELS,
  NIVEAUX,
  PROPOSITIONS_PAR_QCM,
  type ResultatRetouche,
} from "@/lib/debug/retouche-regles";

const champ = "w-full rounded-xl border-[3px] border-border bg-card px-3 py-2 text-sm outline-none focus:border-foreground/35";
const etiquette = "text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.12em] text-muted-foreground";

/**
 * Le formulaire qui retouche une question, sous sa fiche dans Debug › Corpus.
 *
 * Fermé tant qu'on ne le demande pas : la fouille sert d'abord à lire, et
 * vingt formulaires ouverts noieraient la page. Une fois enregistré, il reste
 * ouvert et dit ce qui a été écrit ; la fiche au-dessus se redessine avec la
 * question à jour.
 *
 * Le formulaire porte l'empreinte de la question telle qu'il l'a affichée
 * (`version`) : si quelqu'un l'a retouchée entre-temps, le serveur refuse
 * plutôt que d'effacer sa retouche. Remonté à chaque nouvelle empreinte
 * (`key`), il repart de la question à jour après chaque enregistrement.
 */
export function RetoucheQuestion({ id, version, etat }: { id: string; version: string; etat: EtatQuestion }) {
  const [ouvert, setOuvert] = useState(false);
  const [resultat, envoyer, enCours] = useActionState<ResultatRetouche | null, FormData>(retoucherQuestionAction, null);

  if (!ouvert) {
    return (
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="candy-btn self-start px-4 py-2 text-xs"
        style={{ background: "var(--card)", borderColor: "var(--border)" }}
      >
        Retoucher
      </button>
    );
  }

  return (
    <form key={version} action={envoyer} className="flex flex-col gap-3 rounded-2xl border-[3px] border-border p-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />

      <label className="flex flex-col gap-1">
        <span className={etiquette}>Énoncé</span>
        <textarea name="question" aria-label="Énoncé" defaultValue={etat.question} rows={3} required className={`${champ} resize-y`} />
      </label>

      {etat.mode === "qcm" ? (
        <fieldset className="flex flex-col gap-2">
          <legend className={`${etiquette} mb-1`}>Propositions — cocher la bonne réponse</legend>
          {Array.from({ length: PROPOSITIONS_PAR_QCM }, (_, i) => {
            const proposition = etat.choices?.[i] ?? "";
            return (
              <div key={i} className="grid grid-cols-[auto_1fr_1fr] items-center gap-2">
                <input
                  type="radio"
                  name="bonne"
                  value={i}
                  defaultChecked={proposition === etat.answer}
                  aria-label={`La proposition ${i + 1} est la bonne réponse`}
                />
                <input name={`proposition-${i}`} defaultValue={proposition} aria-label={`Proposition ${i + 1}`} className={champ} />
                <input
                  name={`note-${i}`}
                  defaultValue={etat.choiceNotes?.[proposition] ?? ""}
                  placeholder="Pourquoi elle est fausse"
                  aria-label={`Note de la proposition ${i + 1}`}
                  className={champ}
                />
              </div>
            );
          })}
        </fieldset>
      ) : (
        <>
          <label className="flex flex-col gap-1">
            <span className={etiquette}>Réponse</span>
            <input name="reponse" aria-label="Réponse" defaultValue={etat.answer} required className={champ} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={etiquette}>Autres formes acceptées, une par ligne</span>
            <textarea
              name="acceptees"
              aria-label="Autres formes acceptées"
              defaultValue={(etat.acceptedAnswers ?? []).join("\n")}
              rows={2}
              className={`${champ} resize-y`}
            />
          </label>
        </>
      )}

      <label className="flex flex-col gap-1">
        <span className={etiquette}>Explication</span>
        <textarea name="explication" aria-label="Explication" defaultValue={etat.explanation ?? ""} rows={3} className={`${champ} resize-y`} />
      </label>

      <Astuce initiale={etat.mnemonic ?? ""} />

      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1">
          <span className={etiquette}>Niveau</span>
          <select name="niveau" aria-label="Niveau" defaultValue={etat.difficulty ?? ""} className={champ}>
            <option value="">Sans niveau</option>
            {NIVEAUX.map((n) => (
              <option key={n} value={n}>
                {NIVEAU_LABELS[n]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-64 flex-1 flex-col gap-1">
          <span className={etiquette}>Variantes de l&apos;énoncé, une par ligne — Hyphe les tire au hasard</span>
          <textarea
            name="variantes"
            aria-label="Variantes de l'énoncé"
            defaultValue={(etat.variantes ?? []).join("\n")}
            rows={2}
            className={`${champ} resize-y`}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enCours}
          className="candy-btn px-5 py-2 text-xs text-[var(--candy-ink)] disabled:opacity-60"
          style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
        >
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
        <button
          type="button"
          onClick={() => setOuvert(false)}
          className="candy-btn px-4 py-2 text-xs"
          style={{ background: "var(--card)", borderColor: "var(--border)" }}
        >
          Fermer
        </button>
        <p className="text-xs text-muted-foreground">Écrit dans la base de questions de Tricky Quiz, et consigné.</p>
      </div>

      {resultat && !resultat.ok && (
        <ul role="alert" className="flex flex-col gap-1 text-sm font-bold" style={{ color: "var(--candy-lose-texte)" }}>
          {resultat.erreurs.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {resultat?.ok && (
        <p role="status" className="text-sm font-bold" style={{ color: "var(--candy-win-texte)" }}>
          {resultat.champs.length
            ? `Retouche enregistrée : ${resultat.champs.map((c) => CHAMP_LABELS[c]).join(", ")}.`
            : "Rien n'a changé : rien n'a été écrit."}
        </p>
      )}
    </form>
  );
}

/** L'astuce, avec sa longueur sous les yeux : au-delà de la conseillée, elle déborde de sa carte. */
function Astuce({ initiale }: { initiale: string }) {
  const [texte, setTexte] = useState(initiale);
  const longueur = texte.trim().length;
  const trop = longueur > LONGUEUR_CONSEILLEE_ASTUCE;
  return (
    <label className="flex flex-col gap-1">
      <span className={etiquette}>
        Astuce{" "}
        <span style={{ color: trop ? "var(--candy-lose-texte)" : undefined }}>
          · {longueur} / {LONGUEUR_CONSEILLEE_ASTUCE} caractères{trop ? ", elle débordera de sa carte" : ""}
        </span>
      </span>
      <textarea
        name="astuce"
        aria-label="Astuce"
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        maxLength={LONGUEUR_MAX_ASTUCE}
        rows={2}
        className={`${champ} resize-y`}
      />
    </label>
  );
}
