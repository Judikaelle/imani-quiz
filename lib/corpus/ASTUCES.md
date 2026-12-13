# Les astuces, lot par lot

*Commencé le 10 novembre 2026 par Tony. Le lot 1 est fait : 250 questions,
dans `astuces/lot-01.json`.*

Chaque question jouée **peut** avoir une **astuce** : une phrase qui accroche
la réponse à quelque chose dont on se souvient. « Doit » était la règle du lot
1 ; Pierre l'a changée le 13 novembre 2026, et c'est le lot 2 qui l'a montrée
nécessaire — **quand rien ne s'y prête, on n'en écrit pas**. Une astuce qui
reformule la réponse coûte 6,4 s de lecture à chaque joueur et n'apprend rien ;
elle est pire que pas d'astuce, parce qu'elle occupe la place et rassure. Sur
le lot 2, 14 questions sur 250 sont restées sans astuce : des noms propres
sans crochet, des définitions qui sont leur propre réponse, un calcul. Elle s'affiche **6,4 s** à la fin
de la trappe (`ASTUCE_MS`, `lib/multi/trappe.ts`), donc **cent caractères au
plus**. En novembre 2026, sur les 3 218 questions jouées, 1 575 n'en avaient
pas et 449 en avaient une trop longue.

On en profite pour juger, question par question, si un **dessin** au
pointillé expliquerait la réponse. Les dessins viendront ensuite, seulement
là où c'est « utile ».

## Qui fait quoi : un numéro de lot chacun

L'ordre ne se choisit pas à la main : `lib/corpus/lots.ts` le calcule depuis
l'export, le même pour tout le monde. On traite d'abord les questions
**faciles** (la Battle Royale ne pose qu'elles à ses premiers tours, donc
tout le monde les voit), puis les moyennes, puis les difficiles. Dans chaque
niveau, les questions sans astuce passent avant les astuces trop longues.

**Avant de commencer un lot, dis-le à l'autre** (« je prends le 3 ») : deux
personnes sur le même numéro, c'est deux fois le même travail.

| Lot | Qui | État |
|---|---|---|
| 1 | Tony | fait ; relu par des agents le 24 novembre 2026 : 207 signalements, chacun avec une proposition |
| 2 | Pierre, avec des agents | fait, 26 réserves et 46 faits à relire |
| 3 | Pierre, avec des agents | fait, 25 réserves et 67 faits à relire |
| 4 | Pierre, avec des agents | fait, 18 réserves et 59 faits à relire |
| 5 | Pierre, avec des agents | fait, 11 réserves et 2 faits à relire |
| 6 | Pierre, avec des agents | fait, 11 réserves et 1 fait à relire |
| 7 | Pierre, avec des agents | fait, 3 réserves |
| 8 | Pierre, avec des agents | fait, 3 réserves |
| 9 | Pierre, avec des agents | fait, 2 réserves — le dernier de l'export du 10 novembre |

**Tout le monde doit partir du MÊME export**, sinon les lots ne se découpent
pas pareil. Celui d'aujourd'hui : `questions-2026-11-10.csv`. Si l'un refait
un export, il le partage, et on renumérote à partir du lot suivant.

## La marche à suivre

```bash
npm run corpus:importer -- ~/Téléchargements/questions-2026-11-10.csv   # une fois
npm run astuces -- sortir 2       # écrit data/corpus/astuces/lot-02-a-faire.json
# … écrire lib/corpus/astuces/lot-02.json (à la main, ou avec le prompt plus bas)
npm run astuces -- verifier 2     # longueur, ids, champs : doit dire « Lot conforme »
```

`data/` est ignoré par git : c'est le contenu de Hyphe, il ne part pas dans
le dépôt. Seul le rendu, `lib/corpus/astuces/lot-NN.json`, est commité.

Ce qu'on rend, pour chaque question du lot :

```json
{ "id": "…", "astuce": "…", "sansAstuce": "…", "information": "…",
  "pourquoiInformation": "…", "dessin": "utile", "idee": "…",
  "aVerifier": "…", "pourPierre": "…" }
```

- `dessin` : `"utile"` si un dessin **explique** la réponse (une carte, une
  proportion, un ordre de grandeur, une forme, un mécanisme) ; `"possible"`
  s'il ne ferait qu'illustrer ; `"non"` sinon (une date, un nom propre, une
  citation, une œuvre).
- `idee` : obligatoire si le dessin est utile. Ce qu'il montrerait, en une
  phrase, avec ce qui bouge.
- `aVerifier` : facultatif. Un fait de l'astuce dont on n'est pas sûr.
- `sansAstuce` : **obligatoire si `astuce` est vide**, et interdit sinon. La
  raison pour laquelle rien ne s'y prête. Sans elle, on ne distingue pas un
  choix d'un oubli.
- `information` : facultatif. L'explication réécrite, quand celle du corpus
  est vide, fausse, ou si faible qu'elle ne fait que répéter la réponse
  (« C'est le drapeau Australie (Océanie). »). On ne rejuge pas un texte qui
  fait son travail : sans ce champ, l'ancienne reste. 1200 caractères au plus,
  la limite du formulaire de Debug › Corpus.
- `pourquoiInformation` : **obligatoire avec `information`**. Ce qui n'allait
  pas dans l'ancienne — sans quoi la relecture ne sait pas quoi regarder.
- `pourPierre` : facultatif. Un doute que seule une personne tranche : une
  astuce qu'on n'est pas sûr de trouver utile, une information dont on se
  demande si elle dit vrai. C'est la condition posée par Pierre pour que ce
  travail se fasse avec des agents — dans le doute, on ne tranche pas seul.

## Ce qui fait une bonne astuce

- **Une seule phrase, cent caractères au plus.** Le vérificateur refuse au-delà.
- **Elle s'accroche à la RÉPONSE**, pas au sujet en général. Après l'avoir
  lue, on doit pouvoir retrouver la réponse sans la question.
- **Les procédés qui marchent :**
  - l'étymologie : « Atome vient du grec atomos, qu'on ne peut couper » ;
  - le mot dans le mot, en capitales : « Le biais de CONFIRMATION : on
    cherche ce qui CONFIRME ce qu'on croit » ;
  - le chiffre rapporté à du connu : « Cinq litres de sang : cinq bouteilles
    d'eau » ;
  - l'anecdote frappante : « Mario s'appelait d'abord Jumpman, et il était
    charpentier » ;
  - la paire qu'on confond : « Ampère pour le courant, volt pour la tension ».
- **Elle ne répète pas l'information**, qui passe juste avant à l'écran. Elle
  peut s'en servir, pas la recopier.
- **Elle n'invente rien.** Un fait douteux va dans `aVerifier`, ou on choisit
  une autre accroche.
- **Écriture épicène** : « une personne adulte », pas « un homme adulte » ;
  « les joueurs et joueuses » ; pas de participe accordé au masculin pour
  un groupe mixte. `lib/a11y/inclusive.test.ts` veille sur les textes du jeu.
- Le tutoiement est permis : « Sur la Lune, tu pèses six fois moins ».

## Le prompt, pour faire un lot avec Claude

À coller dans une session Claude Code ouverte sur ce dépôt, en remplaçant
`NN` par le numéro du lot :

> Lis `lib/corpus/ASTUCES.md` en entier, puis fais le lot NN.
>
> 1. Lance `npm run astuces -- sortir NN`.
> 2. Lis `data/corpus/astuces/lot-NN-a-faire.json` par tranches de 50.
>    Chaque question a sa réponse, les autres propositions, l'information
>    affichée avant l'astuce, et l'astuce actuelle quand elle est trop longue.
> 3. Pour chacune, écris l'astuce et juge le dessin selon les règles du
>    guide. Garde chaque tranche dans un brouillon sous `data/corpus/astuces/`,
>    pour ne rien perdre si la session s'arrête.
> 4. Assemble le tout dans `lib/corpus/astuces/lot-NN.json`, dans l'ordre du
>    lot, puis lance `npm run astuces -- verifier NN`. Corrige jusqu'à ce
>    qu'il dise « Lot conforme ».
> 5. Lance `npx tsx --test lib/a11y/inclusive.test.ts`.
> 6. Mets à jour le tableau des lots de ce guide, et donne-moi : le nombre de
>    dessins utiles, les faits à vérifier, et dix astuces tirées au hasard
>    pour que je juge le ton.
>
> N'écris RIEN dans aucune base : les lots se relisent avant.
>
> 7. Ajoute le lot à `lib/corpus/astuces/index.ts` : sans lui, Debug ›
>    Astuces ne le montre pas (`astuces.test.ts` le vérifie).

Compter **une session par lot de 250**, avec le contexte presque plein à la
fin. Mieux vaut une session neuve par lot qu'un lot de plus dans la même.

## Les dessins, comme on les a faits

Les 117 dessins déjà dans le jeu (17 de démo, et 100 dans
`lib/dessins/lots/`, faits par Tony et Claude le 27 octobre 2026) ont fixé
une méthode. La référence complète, avec toutes les fonctions du pinceau, est
le guide des maquettes de Tony, `le-truc-qui-reste-sources/GUIDE.md`, gardé
hors du dépôt (en anglais : il a été écrit pour son modèle local). Ce qui suit
en est l'essentiel.

### Ce que montre un dessin

- **Le dessin illustre l'information de la bulle**, celle qui passe avant
  l'astuce (`lib/dessins/par-question.ts`). Une question n'a son dessin que
  si ce qu'elle dit et ce qu'il montre sont la même chose. L'`idee` notée
  dans un lot d'astuces part souvent de l'astuce : la confronter à
  l'information avant de dessiner.
- **Une idée par dessin.** Pas de légende, pas de phrase, pas de titre :
  deux étiquettes au plus.
- **Le dessin EST le fait, quand on peut compter** : 100 points pour 100 %,
  12 paires de côtes, 8 planètes. C'est l'idée la plus forte du projet.
- **Comparer à du connu** : une baleine contre un bus, le Groenland contre la
  France, cinq litres de sang contre cinq bouteilles.
- **Ne jamais inventer un fait** pour que le dessin marche. Un compte dont on
  n'est pas sûr, on ne le dessine pas.

### Comment il se révèle

- Une toile de **360 × 240**, y vers le bas, tout en points. Le sujet reste
  à peu près entre x 20–340 et y 15–225.
- **Ce qui vient avant le premier `P.etape()` est le décor** : pâle, discret,
  semé d'un coup. Un décor est une FORME (un sol, un bord de table, une
  portée), jamais des points jetés partout.
- **Chaque `P.etape(son)` ouvre un élément important**, avec son son :
  `goutte` (un élément), `tic` (on compte vite), `souffle` (une masse
  apparaît), `tonnerre`, `faux` (ce qui est faux). **La dernière étape sonne
  `carillon`** : c'est la réponse, ou le chiffre clé.
- **Quatre secondes et demie au plus** pour tout révéler, entre 150 et 9 000
  points. Le hasard passe par `P.rng()`, **jamais `Math.random`** : le dessin
  doit être le même sur tous les écrans.

### Le style de Tony

- **Un bord serré, un dedans clairsemé** : une forme se lit par son contour.
  `aplat`, `forme` et `sphere` le font d'eux-mêmes. Un aplat uniforme fait
  filtre bon marché.
- **La taille des points fait l'ombre** : plus gros et plus serrés à l'ombre,
  plus fins à la lumière, qui vient d'en haut à gauche.
- **Deux ou trois couleurs par dessin**, par leur nom : `encre` par défaut,
  `rose` pour la réponse, `bleu` l'eau et le froid, `jaune`/`orange` le
  soleil, `vert` la nature, `rouge` le danger, `indigo`/`violet` la nuit,
  `gris`/`pale` le décor et l'échelle.
- **La forme qui dit CE QUE C'EST se dessine d'abord, nettement**, en encre ou
  en couleur forte. Les détails comptés viennent par-dessus.

### Comment il vit une fois posé (`VIES`)

- **Chaque dessin bouge, d'un geste tiré de son sujet** : des pièces qui
  tournent, une mâchoire qui claque, un cœur qui bat, une corde qui vibre
  (immobile à ses deux bouts), une fleur qui se balance depuis sa tige, des
  éléments comptés qui s'allument tour à tour. Faire flotter tout le dessin
  ne dit rien.
- **Les points d'un même élément bougent ensemble.** On les choisit par étape,
  par couleur ou par élément, jamais par une ligne qui coupe un élément en
  deux (le cacao déchiré du lot 06 de Tiel).
- Petit et doux : quelques unités, périodique, sans jamais cacher la réponse.
  Les fabriques prêtes sont dans `lib/dessins/pinceaux.ts` (`lueur`,
  `respire`, `flotte`, `vague`, `balance`, `tourne`, `tour`, et `selon` pour
  donner un geste différent à chaque partie).

### Où il entre dans le jeu

- Un lot de dessins est un fichier `lib/dessins/lots/lot-NN.ts`, inscrit dans
  `LOTS` (`lib/dessins/catalogue.ts`). Les noms de dessin sont uniques dans
  tout le catalogue.
- `lib/dessins/dessins.test.ts` fait respecter les règles d'en haut à chaque
  dessin : carillon final, cadre, durée, mouvement réel, élément qui ne se
  disperse pas.
- **Les questions DU CORPUS se relient à leur dessin par leur identifiant**,
  dans `DESSIN_DU_CORPUS` (`lib/dessins/corpus.ts`). Les cent de la maquette
  se relient par leur énoncé, parce qu'elles ont été écrites pour leur
  dessin. Un lot pour le corpus ne porte pas de `QUESTIONS` : le lot 05
  (24 novembre 2026, `lib/dessins/lots/lot-05/`, un fichier par dessin) en
  est le premier, et la même table relie aussi 54 questions du corpus aux
  dessins de la maquette qui disent la même chose qu'elles.
- **Les voir dans le jeu** : Debug › Corpus, filtre « avec un dessin », puis
  « Voir le dessin » dans la fiche — le moteur de la Battle Royale, sons
  compris. Les lots 05 à 29 sont dans `lib/dessins/lots/`.
- **Un dessin peut suivre l'information RÉÉCRITE d'un lot d'astuces**, pas
  encore appliquée : le « 1920 » du drapeau tchèque, le tour des bases du
  home run (lot 07). Il ne contredit pas l'information d'aujourd'hui, mais il
  ne se lit pleinement qu'une fois le lot appliqué.
- **Avant de relier un dessin existant**, lire l'information de la question :
  la mer Morte de la maquette est à −430 m, celle du corpus à 440 m, et les
  deux nombres ne doivent pas se croiser dans la même bulle.
- **Regarder chaque dessin avant de le rendre.** `data/dessins/voir-dessins.ts`
  (non suivi par git, comme tout `data/`) en photographie la planche et
  vérifie ses règles ; un brouillon est un module qui exporte `nom`, `dessin`
  et `vie`. Le vérificateur ne voit pas
  l'allure : un dessin conforme peut être illisible (la main en colonnes du
  lot 06). Tony juge.

## Et ensuite

- **Relire, dans Debug › Astuces.** Un lot rendu n'est pas un lot juste.
  Chaque entrée qui porte une réserve (`pourPierre`) ou un fait à vérifier
  (`aVerifier`) s'y montre avec sa question, et Tony ou Pierre la **garde**,
  la **corrige** ou l'**écarte**. Trancher n'écrit que la décision, dans la
  base de jeu (`astuce_de_lot`) : aucune question ne change pour les joueurs.
  La vue « Tout le lot » sert aux lots sans signalement, comme le lot 1, qui
  se relisent en entier.
- **Appliquer, à la main, par Pierre.**

  ```bash
  npm run astuces:appliquer -- 2            # à blanc : ce qui partirait
  npm run sauvegarde                        # exigée, de moins de deux heures
  npm run astuces:appliquer -- 2 --ecrire   # écrit
  ```

  Part ce qui a été gardé ou corrigé, et les entrées sans signalement que
  personne n'a écartées. Une entrée signalée et pas encore tranchée attend ;
  une question retouchée depuis l'export du lot est laissée, et dite. Chaque
  écriture se consigne au journal des retouches (avant, après, numéro du
  lot), donc se défait à la main. La question ne passe pas « vérifiée » : la
  relecture a jugé l'astuce, pas les faits. Les règles : `lib/corpus/application.ts`.
- **La source d'une explication se garde.** Une information réécrite ne
  remplace que le corps : la source qui suit — après une ligne vide, ou à la
  suite de la dernière phrase — reste celle de la base.
- **Dessiner.** Les questions marquées `"utile"`, en commençant par les
  faciles, selon la section précédente.
