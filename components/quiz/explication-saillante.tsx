"use client";

import { decouperSaillants } from "@/lib/quiz/saillant";

/**
 * Une explication dont les faits ressortent.
 *
 * On la lit après coup, quand on vient de se tromper ou de tomber juste :
 * l'œil y cherche la grandeur à retenir, pas la syntaxe qui la porte. Le gras
 * la lui donne sans qu'il ait à parcourir la phrase.
 *
 * Le découpage vit dans lib/quiz/saillant.ts, avec la raison de sa prudence :
 * un surlignage qui se trompe attire l'œil sur du vide.
 */
export function ExplicationSaillante({ texte }: { texte: string }) {
  // Sans enveloppe : l'appelant fournit son paragraphe. Le composant en
  // posait un, et « Mes erreurs » l'imbriquait dans le sien — un <p> dans un
  // <p>, que le navigateur referme d'autorité en cassant la mise en page.
  return (
    <>
      {decouperSaillants(texte).map((m, i) =>
        // Indexés : ce sont des morceaux d'une même phrase, sans identité
        // propre, et la liste est reconstruite entièrement à chaque texte.
        m.fort ? (
          <strong key={i} className="font-black text-foreground">
            {m.texte}
          </strong>
        ) : (
          <span key={i}>{m.texte}</span>
        ),
      )}
    </>
  );
}
