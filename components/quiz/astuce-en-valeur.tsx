import { morceauxDAstuce } from "@/lib/quiz/astuce";

/**
 * Une astuce mnémotechnique, son crochet en gras de couleur : les capitales
 * qui le marquent (« SATURne est SATURée ») — voir lib/quiz/astuce.ts.
 */
export function AstuceEnValeur({ texte }: { texte: string }) {
  return (
    <>
      {morceauxDAstuce(texte).map((m, i) =>
        m.fort ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: un morceau n'a d'identité que son rang
          <b key={i} className="astuce-fort">
            {m.texte}
          </b>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: un morceau n'a d'identité que son rang
          <span key={i}>{m.texte}</span>
        ),
      )}
    </>
  );
}
