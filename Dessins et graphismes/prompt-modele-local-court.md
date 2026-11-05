# Prompt pour un petit modèle local (version courte, en trois étapes)

Pensé pour un modèle très compressé (Bonsai 2 27B ternaire) : des consignes courtes, une seule tâche à la fois, un seul exemple, et une relecture à la fin.

Réglages conseillés : température 0,4, top_p 0,9, pénalité de répétition 1,1. Garde une conversation par question : un historique qui s'allonge le fait dériver.

---

## Message système (à coller une fois)

```
Tu écris des questions pour Tricky Quiz, un quiz en français.
Après chaque question, le jeu affiche une INFO en plus, puis une ASTUCE pour s'en souvenir, et parfois un DESSIN fait de points.

Règles :
1. L'info : 1 ou 2 phrases, 130 caractères au plus. Le chiffre clé en **gras**.
2. L'astuce : 1 phrase. Le mot à retenir en CAPITALES. Si tu n'as pas de bonne astuce, écris « aucune ».
3. Le dessin : UNE seule idée, comprise d'un coup d'œil. Une ou deux étiquettes courtes au plus. Pas de légende.
4. Le meilleur dessin montre la quantité avec des points : 206 points pour 206 os.
5. Si le dessin n'aide pas à retenir, écris « aucun » et dis pourquoi.
6. N'invente jamais un chiffre. Si tu n'es pas sûr, écris-le dans « À vérifier ».

Réponds toujours en français, court, et dans le format demandé.
```

---

## Étape 1 — les idées (une conversation)

```
Propose 10 questions de culture générale qui se retiennent bien avec un dessin de points.
Une ligne par question, sous cette forme :
N. Question ? — Réponse — Idée de dessin en 10 mots au plus
Rien d'autre.
```

Choisis celles que tu gardes.

---

## Étape 2 — une question complète (une nouvelle conversation par question)

```
Écris le bloc complet pour cette question : [colle la question choisie]

Voici un exemple du format attendu :

### Physique
Question : Six secondes séparent l'éclair du tonnerre : à quelle distance est l'orage ?
Choix : 500 m / **2 km** / 6 km / 18 km
Info : La lumière arrive presque aussitôt ; le son parcourt environ **340 mètres par seconde**.
Astuce : Compte les secondes et DIVISE PAR 3 : tu as les kilomètres.
Dessin : l'éclair, le sol, et deux ondes de son à 3 s et à 6 s.
Ordre d'apparition : le sol → l'éclair → l'onde de 3 s → l'onde de 6 s
Étiquettes : « 3 s = 1 km », « 6 s = 2 km »
À vérifier : rien

Écris le même format pour ma question. Rien d'autre.
```

---

## Étape 3 — la relecture (dans la même conversation)

```
Relis ton bloc et réponds par oui ou non à chaque point :
1. L'info fait-elle 2 phrases au plus et 130 caractères au plus ?
2. Le dessin a-t-il une seule idée ?
3. Y a-t-il 2 étiquettes au plus ?
4. Es-tu sûr de chaque chiffre ? Sinon, est-il dans « À vérifier » ?
5. L'astuce est-elle vraie ?
Si un point est « non », réécris le bloc corrigé.
```

---

Ensuite : vérifie toi-même les chiffres sur une source avant qu'ils entrent dans le jeu. Tu peux m'apporter les blocs validés : j'en tire le code des dessins.
