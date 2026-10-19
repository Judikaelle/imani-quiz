import { LOTS } from "./lots";

/**
 * Ce qui reste pas sûr après vérification.
 *
 * Un lot vérifie chaque question, mais il ne tranche pas tout. Certaines en
 * sortent avec une décision ouverte — refaite de fond en comble, doublon d'une
 * autre, pièges inventés par nature, choix de forme laissé à Pierre — et
 * d'autres reposent sur un fait qui vieillira : un record, un palmarès, un
 * compte arrêté au jour de la vérification. Le rapport de chaque lot le dit,
 * mais c'est dans le jeu qu'on relit les questions : la liste vit donc ici, à
 * côté des lots, et Debug › Corpus la filtre.
 *
 * Contrairement à un lot, un doute se lève : la décision prise, ou le fait
 * revérifié, son entrée quitte la liste.
 */
export const CATEGORIES_DE_DOUTE = ["a-trancher", "date"] as const;
export type CategorieDeDoute = (typeof CATEGORIES_DE_DOUTE)[number];

export const CATEGORIE_LABELS: Record<CategorieDeDoute, string> = {
  "a-trancher": "à trancher",
  date: "datée",
};

export interface Doute {
  /** L'identifiant de la question, dans la base de Hyphe. */
  question: string;
  categorie: CategorieDeDoute;
  /** Ce qui reste en suspens, en une phrase qui se lit sans le rapport. */
  motif: string;
}

export const DOUTES: readonly Doute[] = [
  // Lot 1
  {
    question: "e738beb6-bd2f-4770-8079-24ebd749dc2e", // n° 2
    categorie: "date",
    motif: "Sydney devance Melbourne en aire métropolitaine (5 638 830 contre 5 435 590 au 30 juin 2025), mais le Grand Melbourne grandit plus vite et devrait passer devant : à revoir vers 2031.",
  },
  {
    question: "0028d695-6238-48ab-937d-1cfe2db106cc", // n° 4
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : trois nouvelles propositions (rétrogaming, let's play, ludification), les anciennes étant de vrais synonymes de l'esport. À garder ou à revoir.",
  },
  {
    question: "02e7773a-2d0f-4915-927e-cc26123fd0f3", // n° 32
    categorie: "date",
    motif: "Population de Chongqing : 31,87 millions fin 2025 (32,05 au recensement de 2020) ; l'énoncé dit « près de 32 millions » et les notes chiffrent Shanghai, Pékin et Canton : à revérifier.",
  },
  {
    question: "03993bf4-33e7-4a69-9252-c2bb5494ac46", // n° 41
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : le rugby à XIII se désigne désormais par la cause de la scission de 1895, et non plus par « treize », qui donnait la réponse. À garder ou à revoir.",
  },
  {
    question: "0441cf8b-3597-4ee2-b054-a3f2ed3b6234", // n° 48
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : on ne demande plus que l'année (1843), le Broom Bridge passe dans l'énoncé ; réponse et propositions changées. À garder ou à revoir.",
  },
  // Lot 2
  {
    question: "0611625b-a1bc-4089-975b-9adb293f98ac", // n° 13
    categorie: "date",
    motif: "Conjecture de Syracuse sans démonstration reconnue au 5 octobre 2026 (seules circulent des prépublications) ; l'énoncé la dit « non résolue » : à revérifier.",
  },
  {
    question: "061c7fc6-bd2a-4931-b238-036f40d7cc11", // n° 14
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : le Krubera se désigne par le premier passage sous les 2 000 m (2004), plutôt que par un record de profondeur contesté. À garder ou à revoir.",
  },
  {
    question: "061c7fc6-bd2a-4931-b238-036f40d7cc11", // n° 14
    categorie: "date",
    motif: "Record de profondeur disputé : Krubera remesuré à 2 224 m en 2024, mais la liste NSS Geo2 du 3 octobre 2026 met encore le Veryovkina en tête ; l'explication le dit : à revérifier.",
  },
  {
    question: "06b2d698-11da-4cf3-984f-4eb021d539cc", // n° 23
    categorie: "date",
    motif: "Record du monde de Ja'Kobe Tharp (12 s 75, 10 juin 2026), homologué le 3 septembre 2026 et toujours en tête au 5 octobre : à revérifier après chaque saison.",
  },
  {
    question: "0783095e-b96f-4d4e-8122-f8df68dd58fb", // n° 27
    categorie: "date",
    motif: "Sélections de Cristiano Ronaldo : 234 au 5 octobre 2026 (la dernière le 24 septembre), record masculin, pour « plus de 230 » dans l'énoncé : à revérifier.",
  },
  {
    question: "07c2ab2c-d16b-46ec-974e-ea3489e29fa1", // n° 31
    categorie: "date",
    motif: "Record de 35 victoires d'étapes du Tour (Cavendish), toujours debout au 5 octobre 2026 : Merckx 34, Hinault 28, Pogačar 26. À revérifier après chaque Tour.",
  },
  {
    question: "0802d130-aca3-4759-bfff-b7d17fe38c36", // n° 34
    categorie: "a-trancher",
    motif: "L'adresse de l'image contient « La Balsa de la Medusa », le peintre et le musée : elle donne la réponse à qui l'ouvre. Parade proposée : servir les images depuis le jeu, sous un nom neutre.",
  },
  {
    question: "08c2c7d0-a42b-4bad-b6cb-46a96f9626e2", // n° 38
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : « Paix » remplace une proposition que l'énoncé écartait d'office. À garder ou à revoir.",
  },
  {
    question: "090cb023-714a-48e9-b787-32e4724412c9", // n° 42
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : Red Dead Redemption 2 remplace Tetris, défendable en additionnant ses versions (520 millions). À garder ou à revoir.",
  },
  {
    question: "090cb023-714a-48e9-b787-32e4724412c9", // n° 42
    categorie: "date",
    motif: "Ventes de Minecraft : 425 millions fin septembre 2026 (Xbox) pour « plus de 400 millions » dans l'énoncé ; GTA V suit avec 230 millions : chiffres à revérifier.",
  },
  {
    question: "09572de7-0c9b-4073-b3eb-5878b8ebd762", // n° 44
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : « Environ 1,414 » remplace « Exactement 2 », et « depuis l'Antiquité » est retiré de l'énoncé. À garder ou à revoir.",
  },
  // Lot 3
  {
    question: "09b0f188-9acb-428f-9b9a-b1eea553938c", // n° 2
    categorie: "date",
    motif: "Population de Lagos selon le périmètre : 12,8 millions pour l'ONU (agglomération, 2025), 16,5 selon Wikipédia ; l'énoncé dit « plus de 10 millions » : à revérifier.",
  },
  {
    question: "0a482718-02dd-49e2-8a5e-aeede43d3e8e", // n° 6
    categorie: "date",
    motif: "Record de neuf titres olympiques en water-polo masculin pour la Hongrie, toujours valable au 5 octobre 2026 (Serbie : trois) : à revérifier après chaque olympiade.",
  },
  {
    question: "0a9e12e3-e397-4d54-8566-a4987f76cf41", // n° 8
    categorie: "date",
    motif: "Record de 16 nominations de « Sinners » aux Oscars 2026, devant les 14 d'« Ève », « Titanic » et « La La Land » ; l'explication le dit « record absolu » : à revérifier.",
  },
  {
    question: "0b55c2f3-4ab5-44c3-baa9-8cd81293cb6d", // n° 22
    categorie: "date",
    motif: "Record du monde du 500 m de Pavel Koulijnikov (33 s 61, 2019), toujours valable au 6 mai 2026 selon l'ISU : à revérifier si le record tombe.",
  },
  {
    question: "0d0610c9-4b90-4efd-854d-69c7d4085425", // n° 38
    categorie: "date",
    motif: "Record de Lara (400*, 2004) debout, le 367* de Mulder (2025) en deçà ; la note fait de Tendulkar le meilleur marqueur en Test (15 921), Root à 14 278 au 14 juillet 2026 : à revérifier.",
  },
  // Lot 4
  {
    question: "0e1b5458-c4e3-4f83-aa87-dbcffb0c518a", // n° 4
    categorie: "a-trancher",
    motif: "L'adresse de l'image contient « The Garden of Earthly Delights by Bosch » : elle donne la réponse à qui l'ouvre. Parade proposée : servir les images depuis le jeu, sous un nom neutre.",
  },
  {
    question: "0e37bccf-a491-4478-b920-854136ca5e2f", // n° 5
    categorie: "date",
    motif: "La version 1.0 de Valheim est sortie le 9 septembre 2026 ; cette date sert de piège et figure dans l'explication : fait très récent, à revérifier.",
  },
  {
    question: "0f4d4432-a029-42c3-8f59-4e34f6bf5528", // n° 19
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : « l'une des plus longues sagas », sans le superlatif contesté (le Guinness donne la plus longue franchise à Godzilla). À garder ou à revoir.",
  },
  {
    question: "0f65a49e-566d-43d2-8a55-1895a25a4032", // n° 23
    categorie: "a-trancher",
    motif: "Les types de la fiche (« niveau-a1 », « mot-anglais ») paraissent erronés pour une question d'escrime : à regarder côté Hyphe.",
  },
  {
    question: "0f65a49e-566d-43d2-8a55-1895a25a4032", // n° 23
    categorie: "date",
    motif: "Record féminin de six titres olympiques en escrime (Vezzali), en tête à fin 2024 selon Olympedia, devant Trillini et Belova (quatre) : à revérifier après chaque olympiade.",
  },
  {
    question: "0ffcd138-1710-4f93-9f9a-395828dac401", // n° 32
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : il porte désormais l'inégalité de Lipschitz au lieu du mot « lipschitzienne », qui soufflait la réponse. Lisible sous chrono ?",
  },
  {
    question: "10b388f8-3588-4355-9090-6b9a54edf66e", // n° 43
    categorie: "date",
    motif: "La Sagrada Família reste un chantier : intérieur de la tour de Jésus-Christ en 2027-2028, façade de la Gloire pour une dizaine d'années ; l'énoncé dit « toujours inachevée » : à revérifier.",
  },
  {
    question: "11365f9b-7894-4503-ac2e-9d70299bb1df", // n° 47
    categorie: "date",
    motif: "Audience des Game Awards : record de 171 millions de flux en 2025, cité dans l'explication : à revérifier après chaque édition.",
  },
  {
    question: "11838b49-ba99-4e1a-80a7-94b585d0c4d7", // n° 49
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : Eiffel « a construit avec son entreprise » la tour, conçue par Koechlin et Nouguier, ses ingénieurs. À garder ou à revoir.",
  },
  // Lot 5
  {
    question: "11e755c0-20fa-4349-8f55-6e0ff8e76212", // n° 10
    categorie: "a-trancher",
    motif: "Doublon : la n° 10 du lot 8 reprend cette question à un mot près. Les deux sont justes : laquelle garder ? Une suppression demande l'accord de Pierre.",
  },
  {
    question: "1354faf6-1dd1-487a-aeb6-1dc0509a2759", // n° 24
    categorie: "a-trancher",
    motif: "Énoncé long, depuis qu'il nomme le titre original et sa traduction : lisible sous chrono ?",
  },
  {
    question: "13a82bf8-a9a8-4e1f-b2d5-12bee685c8c5", // n° 29
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : au pluriel, avec quatre paires de réalisateurs. Autre voie : ne demander que « Gravity » (Alfonso Cuarón).",
  },
  {
    question: "142c9101-a326-40b5-bc2e-d37fa6409003", // n° 33
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : il porte sur la sortie européenne de 1999, l'ancien contenait la réponse. À garder ou à revoir.",
  },
  {
    question: "142c9101-a326-40b5-bc2e-d37fa6409003", // n° 33
    categorie: "date",
    motif: "L'explication fait de Pokémon la franchise média la plus rentable de tous les temps, devant Mickey, Winnie l'ourson et Star Wars, vrai en 2026 : à revérifier.",
  },
  {
    question: "14322db0-9fed-463b-be5a-6dd9a8ac40ff", // n° 34
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : la question porte sur le studio fondé en 2019. Autre voie : demander qui a développé Celeste, réponse « Maddy Makes Games ».",
  },
  {
    question: "14649f3c-894c-48e0-85ca-4cc0b8dc4366", // n° 36
    categorie: "date",
    motif: "Cagnotte de The International 2021 (40 millions de dollars), toujours la plus grosse d'un tournoi d'esport au 5 octobre 2026 selon Esports Earnings : à revérifier.",
  },
  {
    question: "1495ce76-dc75-42c3-88dd-7f6d90bfbf94", // n° 40
    categorie: "a-trancher",
    motif: "Énoncé long, plus de 250 caractères : lisible sous chrono ?",
  },
  // Lot 6
  {
    question: "167214bb-94af-40e7-8f60-a2de645c3555", // n° 6
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : Dirichlet n'y est plus nommé, et la réponse devient « Le théorème de Dirichlet ». À garder ou à revoir.",
  },
  {
    question: "1750d42c-6fbe-42bc-a4a8-5f3abcfb1f06", // n° 17
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : daté de mai 2026, en valeurs « environ », car trois propositions en « plus de » étaient vraies à la fois. À garder ou à revoir.",
  },
  {
    question: "1750d42c-6fbe-42bc-a4a8-5f3abcfb1f06", // n° 17
    categorie: "date",
    motif: "Ventes de Terraria : 70 millions annoncés par Re-Logic le 16 mai 2026, aucun chiffre plus récent : à revérifier à la prochaine annonce.",
  },
  {
    question: "1765d0b5-fa52-4d04-90d0-0fcdd6326bb2", // n° 18
    categorie: "a-trancher",
    motif: "« Le pont », défendable, remplacé par « Le post-refrain », ce qui rend la question facile. Autre voie : garder le pont avec une explication.",
  },
  {
    question: "179d91d8-a6be-49cf-8132-cbf81b7260f6", // n° 21
    categorie: "date",
    motif: "Les notes de Keneally et Carey disent « jamais prix Nobel » : vrai après le Nobel de littérature 2026, allé le 8 octobre à la Canadienne Anne Carson ; à revérifier après chaque annonce.",
  },
  {
    question: "189b143e-b997-42c0-85e3-bf023237393a", // n° 25
    categorie: "date",
    motif: "Conjecture non démontrée au 6 octobre 2026 ; la borne de 246 (Polymath, 2014) a été abaissée en 2026 par des prépublications : à revérifier.",
  },
  {
    question: "1978d5f5-2d0a-4774-b38a-840a49cbc69c", // n° 31
    categorie: "date",
    motif: "Record de 45 titres en division suprême (Hakuhō) : personne n'en approche au 6 octobre 2026 (Chiyonofuji 31, Asashōryū 25). À revérifier un jour.",
  },
  {
    question: "1a828407-3cb1-4ccc-86bd-60d0b4b64ca4", // n° 43
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : seule la denture définitive, réponse « 32 ». Autre voie : garder la paire 32 dents définitives et 20 dents de lait.",
  },
  // Lot 7
  {
    question: "1b8fa01c-dbb4-4af5-afab-4bb208628f1c", // n° 4
    categorie: "date",
    motif: "Au 6 octobre 2026 : Ferrari 16 titres constructeurs, McLaren 10, Williams 9, Mercedes 8 ; la saison 2026, en cours, peut changer ces comptes (l'astuce dit « seize »).",
  },
  {
    question: "1c77e98c-48d9-4ced-9856-b79940c22664", // n° 15
    categorie: "date",
    motif: "Record des décimales de π cité dans l'explication : 314 000 milliards, calcul achevé en 2025 : à revérifier.",
  },
  {
    question: "1cbf7082-8782-44cc-bfd6-f969c52d53ed", // n° 18
    categorie: "date",
    motif: "Identité de Banksy officiellement non confirmée au 6 octobre 2026 (enquête de Reuters de mars 2026, que l'artiste n'a pas confirmée) ; l'énoncé le dit : à revérifier.",
  },
  {
    question: "1e1eb020-5179-4daa-90c3-22bf8732715a", // n° 31
    categorie: "a-trancher",
    motif: "Date changée : le cyclotron « imaginé en 1929 » (Fondation Nobel), et non « inventé en 1930 », année des premiers modèles ; le piège devient 1929. À valider.",
  },
  {
    question: "1e7daa36-fde0-4316-bfcf-8cacab447b32", // n° 37
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : l'Académie Goncourt se désigne par Drouant et ses dix membres, et deux pièges qui n'existaient pas sont remplacés. À garder ou à revoir.",
  },
  {
    question: "1f1f063c-dd22-40da-8da3-d6edb8bfe871", // n° 44
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : il porte sur le prix annoncé en janvier 2022, avec trois vrais rachats pour pièges. À garder ou à revoir.",
  },
  {
    question: "1fc5f15d-9f54-4af6-b497-135fe3c39557", // n° 49
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : le roman se désigne par la lettre de l'empereur au jeune Marc Aurèle, sans « mémoires » ni « Hadrien ». À garder ou à revoir.",
  },
  {
    question: "1fd24c59-ec5a-4329-9c56-c4b5acdb3365", // n° 50
    categorie: "date",
    motif: "Record du monde de Duplantis (6,31 m, 12 mars 2026), toujours debout au 6 octobre 2026 : à revérifier après chaque saison.",
  },
  // Lot 8
  {
    question: "206f2438-bb45-491f-a68b-7e1b4ff98025", // n° 8
    categorie: "date",
    motif: "L'explication dit qu'Ernst Fehr dirige depuis 2012 le centre UBS de l'université de Zurich, vrai au 6 octobre 2026 : à revérifier.",
  },
  {
    question: "208a8a78-bfd8-4578-bf62-4c7f61c6ab52", // n° 10
    categorie: "a-trancher",
    motif: "Doublon : reprend à un mot près la n° 10 du lot 5 (id 11e755c0). Les deux sont justes : laquelle garder ? Une suppression demande l'accord de Pierre.",
  },
  {
    question: "20e93a9f-3bb9-4575-8f1f-841645f7f91d", // n° 15
    categorie: "date",
    motif: "Record du monde du 400 m de van Niekerk (43 s 03, Rio 2016), toujours debout au 6 octobre 2026 : à revérifier après chaque saison.",
  },
  {
    question: "215120d5-3a49-46c3-87d9-3fce601a04d7", // n° 19
    categorie: "a-trancher",
    motif: "D'Alembert reste un piège, faux depuis que l'énoncé dit « jusqu'à son achèvement, en 1772 ». Autre voie : Montesquieu à sa place, pour un énoncé qu'aucun résumé ne conteste.",
  },
  {
    question: "21787ce4-81c4-4532-a930-bf7a1b857e4d", // n° 22
    categorie: "a-trancher",
    motif: "Réponse changée : « 1807 » au lieu de « 1807 et 1808 » (sodium et potassium isolés tous deux en 1807), avec 1774, 1898 et 1932 pour pièges. À relire.",
  },
  {
    question: "2237c6ad-555a-4f7d-97f7-baf5b07aad83", // n° 34
    categorie: "date",
    motif: "L'explication fait de Lawrence Bragg, primé à 25 ans, le plus jeune lauréat d'un Nobel scientifique, vrai au 6 octobre 2026 : à revérifier après chaque série de Nobel.",
  },
  {
    question: "23132890-de9d-44f5-a8fc-93c52c64107c", // n° 42
    categorie: "date",
    motif: "Le tampon épisodique a été rebaptisé « awareness buffer » par ses auteurs en 2026 ; l'explication le dit : fait récent, à revérifier.",
  },
  {
    question: "231b170f-f5e4-44ad-8cd3-291c7d632091", // n° 43
    categorie: "date",
    motif: "Cinq titres olympiques en plongeon, record que personne n'a dépassé, Paris 2024 compris ; l'énoncé le dit « toujours en vigueur » : à revérifier après chaque olympiade.",
  },
  {
    question: "231f45ac-d515-4915-8b34-f1b4343924f0", // n° 44
    categorie: "date",
    motif: "Nigeria : plus de 235 millions d'habitants en 2025, et projections de l'ONU de 2024, toujours les dernières (révision reportée à 2027) : à revérifier.",
  },
  {
    question: "2347dd4e-27b4-4d65-866d-2e754a506b82", // n° 46
    categorie: "date",
    motif: "Avengers: Endgame a repris à Avatar la première place du box-office mondial le 4 octobre 2026 ; sans effet sur l'énoncé, mais classement mouvant : à revérifier.",
  },
  {
    question: "23e18cad-9d4f-4ff1-93ec-20fc4b092097", // n° 50
    categorie: "date",
    motif: "Records du monde de Ledecky au 800 m (8 min 4 s 12, 2025) et au 1 500 m (2018), toujours à elle au 6 octobre 2026 selon World Aquatics : à revérifier.",
  },
  // Lot 9
  {
    question: "24ce2730-521f-4cf9-b408-01a5c5544e69", // n° 6
    categorie: "date",
    motif: "Nombre d'îles : Suède 267 570 (décompte de 2013), Finlande environ 198 000 (décompte de 2022) : chiffres de recensements datés, à revérifier.",
  },
  {
    question: "256700b6-3576-4669-b7aa-9fa51cb179b0", // n° 15
    categorie: "date",
    motif: "Fait fragile : le rôle de M-Two dans le remake de Resident Evil 4 ne repose que sur des sources anonymes de Video Games Chronicle : à revérifier.",
  },
  {
    question: "258fadfe-3e91-4639-852e-795f1133d040", // n° 17
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 39 du lot 10 pose le même fait dans l'autre sens (qui a écrit « Dette : 5000 ans d'histoire » ?). Les deux sont justes : laquelle garder ?",
  },
  {
    question: "25ba63d0-d651-4c43-816f-2f7348f3ecc5", // n° 19
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : Atget vendait ses tirages de son vivant à la Bibliothèque nationale, qui n'a pas racheté ses négatifs à sa mort. À garder ou à revoir.",
  },
  {
    question: "263105d8-c9f6-413a-b913-49f7e096d43c", // n° 26
    categorie: "date",
    motif: "Fait fragile : la solidité de la menace du stéréotype est discutée (des méta-analyses jugent l'effet faible) ; l'explication le dit : à revérifier.",
  },
  {
    question: "266825a5-8247-4111-be70-8db38ab183de", // n° 28
    categorie: "a-trancher",
    motif: "Classée en psychologie, la question relève du design industriel ; aucune catégorie « design » n'existe, l'art est la plus proche. Catégorie à revoir.",
  },
  {
    question: "274ceea8-f399-45ee-9a9b-f160ca1f7d8e", // n° 39
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : un nombre décimal entre 1 et 10 et non plus « un chiffre », et « la notation polonaise » remplace un piège qui n'existait pas. À garder ou à revoir.",
  },
  {
    question: "278768da-bdec-4117-81af-96c0ce6a49f6", // n° 42
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : la série se désigne par l'horloge de la console et l'île de 2020, sans « développé par Nintendo », qui donnait la réponse. À garder ou à revoir.",
  },
  {
    question: "27cbb525-240b-491a-807e-e794b0177b89", // n° 46
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : l'ouvrage de Métraux se désigne par ses enquêtes à Port-au-Prince, sans le titre dans l'énoncé. À garder ou à revoir.",
  },
  {
    question: "2879abce-9c21-4bff-9245-1205e0fbbee3", // n° 50
    categorie: "a-trancher",
    motif: "Énoncé réécrit plutôt qu'ajusté : l'Ironman n'est plus « la version la plus longue » du triathlon, l'Ultraman, proposé, l'étant davantage. À garder ou à revoir.",
  },
  // Lot 10
  {
    question: "288fd905-adaa-4778-a25d-ae7e680045b8", // n° 4
    categorie: "a-trancher",
    motif: "Question refaite : datée de l'été 2026, en valeurs « environ », car trois propositions sur quatre étaient vraies. À garder ou à revoir.",
  },
  {
    question: "288fd905-adaa-4778-a25d-ae7e680045b8", // n° 4
    categorie: "date",
    motif: "Ventes de Cyberpunk 2077 : 40 millions franchis le 3 juillet 2026, aucun chiffre plus récent au 6 octobre 2026 : à revérifier à la prochaine annonce.",
  },
  {
    question: "29e241f6-70b1-470c-ba64-dbc2b19e0a16", // n° 13
    categorie: "date",
    motif: "Record de 56,7 °C (1913) toujours retenu par l'OMM, mais une étude de 2026 le juge trop haut d'environ 8 °C : à revérifier si l'OMM le révoque.",
  },
  {
    question: "2b7fd485-6bf2-4224-afd0-d2532784f800", // n° 29
    categorie: "a-trancher",
    motif: "Question refaite sur les plus de 10 millions en trois jours que confirme Game Science. Autre voie : le total de plus de 30 millions, attribué au rapport chinois de juin 2026.",
  },
  {
    question: "2b9d301f-f806-4eb9-8df3-b9269d5c6929", // n° 32
    categorie: "date",
    motif: "Huit Ballons d'or de Messi ; celui de 2026 est remis le 26 octobre à Londres, Messi en lice : à revérifier après la cérémonie.",
  },
  {
    question: "2bd203ea-1aee-486e-b6f5-f8f2259df9b6", // n° 39
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 17 du lot 9 pose le même fait dans l'autre sens (quel livre de Graeber conteste le mythe du troc ?). Les deux sont justes : laquelle garder ?",
  },
  {
    question: "2bd263fc-ceb9-4fa9-8ba2-99a967482f0f", // n° 40
    categorie: "date",
    motif: "Quatre titres mondiaux pour l'Afrique du Sud (1995, 2007, 2019, 2023), trois pour la Nouvelle-Zélande ; prochaine Coupe du monde en 2027 : à revérifier après.",
  },
  {
    question: "2c18b9ea-23a4-4a39-b355-986a527dfca2", // n° 45
    categorie: "date",
    motif: "Le Louvre, musée le plus visité au monde : 9 millions de visiteurs en 2025 (record de 10,2 millions en 2018) : chiffres à revérifier chaque année.",
  },
  {
    question: "2ca45bc8-d8f9-476c-bea1-247819f0098d", // n° 50
    categorie: "date",
    motif: "Record de 36 titres mondiaux masculins de curling pour le Canada au 6 octobre 2026, championnat d'avril 2026 compris : à revérifier après chaque championnat.",
  },
  // Lot 11
  {
    question: "2d0b29b2-c922-4cc3-a858-7a4be065894c", // n° 6
    categorie: "a-trancher",
    motif: "Pièges inventés par nature : pour un nom de naissance, les mauvaises propositions sont des noms qui n'existent pas (même longueur, une erreur chacune). À garder, ou question à retirer ?",
  },
  {
    question: "2d8bdaa1-1261-4a6a-878e-5def0cd1098f", // n° 17
    categorie: "date",
    motif: "Depuis février 2026, « Overwatch » désigne aussi sa suite, rebaptisée ; « sorti en 2016 » lève le doute : fait récent, à revérifier.",
  },
  {
    question: "2e282f13-2158-4439-aaf9-65fef1fba961", // n° 22
    categorie: "date",
    motif: "Pelé, seul à avoir remporté trois Coupes du monde : toujours vrai après celle de 2026, gagnée par l'Espagne ; à revérifier après la prochaine.",
  },
  {
    question: "2e5109b6-ced0-4d67-a200-72e151a7b688", // n° 25
    categorie: "date",
    motif: "Oscar de Jessie Buckley le 15 mars 2026, fait récent ; l'astuce compte trois candidatures de Saoirse Ronan sans succès, une note dit Emma Stone double oscarisée : à revérifier.",
  },
  {
    question: "2e6e0ec9-3258-4ed9-9eb9-d5b86c564550", // n° 26
    categorie: "a-trancher",
    motif: "Question refaite : on demande désormais la notion, « Les jeux de langage » ; l'ancienne réponse se trouvait sans rien savoir. À garder ou à revoir.",
  },
  {
    question: "2f8bb2e1-6c9d-49bf-83bf-c409680ffc2d", // n° 33
    categorie: "a-trancher",
    motif: "Question refaite : les quatre lois sont nommées d'après leurs auteurs (Smoot-Hawley, Glass-Steagall, Wagner, Volstead) ; « Tariff » désignait la réponse. À garder ou à revoir.",
  },
  {
    question: "305bdd46-0414-472d-b132-d55c4e4aabae", // n° 40
    categorie: "date",
    motif: "Une quatrième paire de glandes salivaires, les glandes tubaires, proposée en 2020, n'était toujours pas admise au 6 octobre 2026 : à revérifier.",
  },
  {
    question: "30a541aa-7084-4336-814e-58bd46f06314", // n° 45
    categorie: "date",
    motif: "La Russie compte 11 fuseaux, dont 10 d'un seul tenant, toujours le record en 2026 (le Canada n'en a plus que 5) : à revérifier si les fuseaux changent.",
  },
  {
    question: "30ab4a41-abe1-47a3-b180-64871820a46f", // n° 46
    categorie: "date",
    motif: "Tendulkar reste seul à 100 centuries internationales ; Virat Kohli, deuxième, en compte 86 au 1er octobre 2026 (sa note dit « plus de 80 ») : à revérifier.",
  },
  {
    question: "31201e47-2e23-444a-b68c-037545e7768f", // n° 50
    categorie: "date",
    motif: "Record de 24 Coupes Stanley des Canadiens de Montréal, intact au 6 octobre 2026 (Carolina a gagné en juin 2026) ; les notes chiffrent aussi Toronto, Detroit et Boston.",
  },
  // Lot 12
  {
    question: "31287254-6553-443e-945d-78ad4baf03d3", // n° 1
    categorie: "date",
    motif: "Record du monde de Simon Billy (255,5 km/h, 2023), toujours debout au 6 octobre 2026 : à revérifier après chaque saison de Vars.",
  },
  {
    question: "31d34edb-163d-486e-8207-eb7b1d906afd", // n° 10
    categorie: "date",
    motif: "Record de huit gros globes de Hirscher ; en mars 2026, Odermatt en comptait cinq et Shiffrin six, la saison 2026-2027 pas encore commencée : à revérifier chaque printemps.",
  },
  {
    question: "32a59885-8d60-4e4c-8880-35fdbb5c52ef", // n° 22
    categorie: "date",
    motif: "Huit planètes depuis 2006 ; la NASA (page mise à jour le 30 septembre 2026) dit qu'aucune preuve directe d'une autre planète n'a été trouvée : à revérifier.",
  },
  {
    question: "32b13a63-6758-4d5c-acf2-db0ba6dd37ab", // n° 24
    categorie: "a-trancher",
    motif: "Port Elizabeth ou Gqeberha : le piège garde « Port Elizabeth », le nom que l'on reconnaît et que Wikipédia titre encore ; autre voie, afficher Gqeberha, nom officiel depuis 2021.",
  },
  {
    question: "32ba96a2-debf-4ff6-9eaf-40c28116e593", // n° 26
    categorie: "date",
    motif: "Record de 11 défenses consécutives d'un titre à l'UFC (Demetrious Johnson, 2013-2017), toujours debout au 6 octobre 2026 : à revérifier.",
  },
  {
    question: "3303dada-15d7-4625-8b19-40011f7f120a", // n° 30
    categorie: "date",
    motif: "Record du monde du décathlon de Kevin Mayer (9 126 points, 2018), toujours debout après le Décastar 2026 : à revérifier après chaque saison.",
  },
  {
    question: "333b5524-3a9f-4954-946b-8b2b98852bae", // n° 32
    categorie: "date",
    motif: "Quinze Ligues des champions du Real Madrid, la dernière en 2024 (le PSG a gagné en 2025 et 2026) : compte à revérifier après chaque finale.",
  },
  {
    question: "336020fe-9ac2-42e2-9dca-d2b8d649a319", // n° 33
    categorie: "date",
    motif: "L'explication dit Marie Curie seule personne primée dans deux sciences différentes, vrai au 6 octobre 2026 : à revérifier après chaque série de Nobel.",
  },
  // Lot 13
  {
    question: "35d5f8f1-f801-4843-afe1-cb8dbaa44726", // n° 3
    categorie: "a-trancher",
    motif: "Énoncé et pièges refaits : la cérémonie n'est plus nommée, pour ne pas donner la réponse de la n° 47 du lot 4 (les Game Awards), et deux rédactions laissent place à des journalistes. À garder ou à revoir.",
  },
  {
    question: "362ff75f-9c93-47d1-8a22-909dea061453", // n° 9
    categorie: "date",
    motif: "23 titres du Grand Chelem en simple au 7 octobre 2026 ; Serena Williams est revenue sur le circuit en 2026 (au Queen's en double, à Wimbledon en simple) : à revérifier.",
  },
  {
    question: "3667a822-170a-40a2-a2d3-4e8bdf428180", // n° 10
    categorie: "date",
    motif: "Les notes disent Houellebecq et Quignard « jamais lauréat du Nobel » : vrai après le Nobel de littérature 2026, allé le 8 octobre à Anne Carson ; à revérifier après chaque annonce.",
  },
  {
    question: "36ba2be6-c77d-42b8-84de-2b300daaa8f4", // n° 19
    categorie: "date",
    motif: "11 titres mondiaux individuels de Teddy Riner (2007-2023), et l'énoncé dit « avec 11 sacres » ; forfait aux Mondiaux d'octobre 2026, il peut encore en gagner : à revérifier après les Mondiaux 2027.",
  },
  {
    question: "37a63642-474f-4cb9-a98d-99ec6166a229", // n° 29
    categorie: "a-trancher",
    motif: "Question refaite : l'œuvre citée devient le « Chariot de foin », pour ne plus donner la réponse de la n° 4 du lot 4 (« Le Jardin des délices ») ; plus difficile. À garder ou à revoir.",
  },
  {
    question: "37e79af5-e5d6-4a97-8b00-f05bf10a1841", // n° 31
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 48 du lot 4 pose le même fait dans l'autre sens (quel portrait a peint Léonard de Vinci ?). Les deux sont justes : laquelle garder ?",
  },
  {
    question: "384bbb9e-bc91-4706-98f0-91ff846507b9", // n° 35
    categorie: "date",
    motif: "Record du monde de Ryan Crouser (23,56 m, 2023), toujours en tête au 7 octobre 2026 : à revérifier après chaque saison.",
  },
  {
    question: "3871e1f9-e6b3-415c-a15a-e51052d7fcdc", // n° 37
    categorie: "date",
    motif: "41 médailles mondiales et olympiques à l'issue de Paris 2024, record de la gymnastique : à revérifier si Simone Biles reprend la compétition.",
  },
  {
    question: "39933c30-4499-462d-9686-c0b254343925", // n° 50
    categorie: "a-trancher",
    motif: "Question refaite autour de Versailles pour ne plus doubler la n° 26 du lot 1 (le Roi-Soleil, 72 ans de règne) ; la réponse reste Louis XIV. À garder ou à revoir.",
  },
  // Lot 14
  {
    question: "3b601c0f-e939-4c26-b6a6-b06b0c1d8326", // n° 24
    categorie: "date",
    motif: "L'explication compte 110 victoires en Coupe du monde au terme de la saison 2025-2026 ; Shiffrin court encore : à mettre à jour après chaque saison.",
  },
  {
    question: "3b7962ca-b543-4ea6-ae64-cd4530191d3e", // n° 27
    categorie: "date",
    motif: "24 titres du Grand Chelem en simple au 7 octobre 2026 ; Djokovic joue encore (finaliste à l'Open d'Australie 2026) : à revérifier après chaque tournoi majeur.",
  },
  {
    question: "3baea461-636f-4479-bf6f-fe6b96da6bce", // n° 31
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 27 du lot 18 demande le navigateur des trois caravelles, et cet énoncé nomme sa réponse, Colomb ; elle ne donne plus 1492. Laquelle garder ?",
  },
  {
    question: "3c395a3d-0f1d-42ac-a176-740e388546a8", // n° 34
    categorie: "date",
    motif: "Kejelcha a repris le record le 23 août 2026 (56 min 51 s, homologation en attente) : la question, sur Lisbonne en mars 2026, reste juste ; l'explication est à revoir à l'homologation.",
  },
  {
    question: "3dd4c568-6748-4912-8c8e-541274395037", // n° 50
    categorie: "a-trancher",
    motif: "Énoncé refait (il contenait la réponse et donnait 1989, réponse de la n° 30 du lot 7) ; une question encore à vérifier (5e498943…) pose la même. Laquelle garder ?",
  },
  // Lot 15
  {
    question: "3e88cc0d-840f-4f8a-bb5f-46a2a141e8b3", // n° 9
    categorie: "date",
    motif: "Kimi Antonelli, né en 2006, mène le championnat 2026 : s'il est titré, il prendra le record de Vettel. L'énoncé, au passé, reste juste ; l'explication et l'astuce seraient alors à revoir.",
  },
  {
    question: "3f38a648-de4e-492d-b27f-ba880071434c", // n° 14
    categorie: "date",
    motif: "Record du monde de Mike Powell (8,95 m, 1991), toujours en tête au 7 octobre 2026 : à revérifier après chaque saison.",
  },
  {
    question: "3f7cd695-68f9-4f7f-b08f-fcf2a440977a", // n° 16
    categorie: "a-trancher",
    motif: "Question refaite sur l'exploit daté de Watson (deux records à Bali en mai 2025) : le record a changé huit fois depuis 2024, trop souvent pour demander son détenteur. À garder ou à revoir.",
  },
  {
    question: "3ff11dd4-fe4d-4870-b9b5-ac74a874ed80", // n° 21
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 48 du lot 23 (63b7ebcd…) demande le roman d'Elizabeth Bennet et de M. Darcy, que celle-ci nomme ; elle ne nomme plus Jane Austen. Laquelle garder ?",
  },
  {
    question: "408d1a1c-29a7-4610-a66d-d14ecf2d4df9", // n° 29
    categorie: "a-trancher",
    motif: "Doublon partiel : une question encore à vérifier (8ebf3b75…) demande en quelle année Robert Boyle publie sa loi des gaz, et son énoncé donne la réponse de celle-ci. Laquelle garder ?",
  },
  {
    question: "40cf7d57-15d1-46a6-a5b0-97f9b6ec73c7", // n° 33
    categorie: "date",
    motif: "Record du monde de Jonathan Edwards (18,29 m, 1995), toujours en tête au 7 octobre 2026 : à revérifier après chaque saison.",
  },
  // Lot 16
  {
    question: "427196dd-d07d-4de3-928b-e92fa9a56d8d", // n° 8
    categorie: "date",
    motif: "Record de huit titres en simple messieurs à Wimbledon (Federer), intact au 7 octobre 2026 ; la note de Djokovic lui en donne sept, le dernier en 2022 : à revérifier après chaque édition.",
  },
  {
    question: "436e37c0-52bc-4825-8ce3-facfab00a234", // n° 16
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 1 du lot 4 nomme « la série Metal Gear Solid » pour faire trouver Kojima, et donne donc la réponse de celle-ci. Kojima n'est plus nommé ici. Les deux sont justes : laquelle garder ?",
  },
  {
    question: "43f068dd-bc3e-4756-804c-2dc29e3cf38f", // n° 23
    categorie: "a-trancher",
    motif: "Doublon partiel avec la n°48 de ce lot : même film, Grand Prix 2025 et Oscar 2026. Les énoncés ne se soufflent plus, mais l'explication de chacune donne la réponse de l'autre. Garder les deux ?",
  },
  {
    question: "44d8dd57-2a38-4652-9a18-2235cb51ce4c", // n° 36
    categorie: "date",
    motif: "Record du monde de Sotomayor (2,45 m, 1993), toujours debout au 7 octobre 2026 selon World Athletics ; l'explication le dit « encore en vigueur » : à revérifier après chaque saison.",
  },
  {
    question: "454e7108-b702-4cdb-b509-63e420366e7c", // n° 41
    categorie: "date",
    motif: "Six Super Bowls chacun pour les Steelers et les Patriots au 7 octobre 2026 (Seattle a battu les Patriots au Super Bowl LX) : à revérifier après chaque Super Bowl.",
  },
  // Lot 17
  {
    question: "499ebd40-0b3d-48fd-9459-cd275c9400ed", // n° 31
    categorie: "date",
    motif: "Record de 100 points de Chamberlain debout au 7 octobre 2026 ; l'explication et la note de Kobe Bryant classent Bam Adebayo deuxième (83 points, 10 mars 2026) : à revérifier après chaque saison.",
  },
  {
    question: "4a0030e9-7dbf-41c3-bad1-8f732d052174", // n° 34
    categorie: "date",
    motif: "Record de neuf titres en simple à Wimbledon (Navratilova), intact au 7 octobre 2026 (Federer huit, Djokovic sept) ; l'explication le dit jamais égalé : à revérifier après chaque édition.",
  },
  {
    question: "4a947a9f-f443-4260-b2be-1189fa878e28", // n° 36
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 48 du lot 8 (où est exposé le David de Michel-Ange ?) nomme la réponse de celle-ci. Que garder ?",
  },
  {
    question: "4a9713c8-7183-486b-82a3-e5074212976c", // n° 37
    categorie: "date",
    motif: "Record du monde du 100 m papillon de Dressel (49 s 45, 2021), toujours debout au 7 octobre 2026 ; Milák à 49 s 48 en août 2026, cité dans sa note : à revérifier après chaque saison.",
  },
  {
    question: "4a9dce16-3923-4bd4-bc4b-c379b8aed760", // n° 38
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 15 du lot 13 pose le même fait dans l'autre sens (quel sociologue a théorisé le « fait social » ?). Durkheim n'est plus nommé ici. Les deux sont justes : laquelle garder ?",
  },
  {
    question: "4af71451-7b92-4ef7-92f5-ff2b55d22938", // n° 39
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 31 du lot 9 pose le même fait dans l'autre sens (qui a écrit « The Gender of the Gift » ?). Strathern n'est plus nommée ici. Les deux sont justes : laquelle garder ?",
  },
  {
    question: "4b3b5a13-d693-4a2d-a4d8-b690968edc1b", // n° 42
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 41 du lot 10 (quel dieu manie Mjöllnir ?) nomme Mjöllnir, réponse de celle-ci. Thor n'est plus nommé ici. Que garder ?",
  },
  {
    question: "4b5d935d-9066-4d72-b8cc-4ffd4b52a033", // n° 44
    categorie: "a-trancher",
    motif: "Doublon partiel avec la n° 19 du lot 31 (83cd1b91…, qui a publié les livres II et III du « Capital » ?) : toutes deux ont Engels pour réponse. Que garder ?",
  },
  {
    question: "4b8f44fe-885e-432e-a0e1-8f8b9f28fd3c", // n° 47
    categorie: "date",
    motif: "Ne Zha 2, film d'animation et film non anglophone les plus rentables au 7 octobre 2026 (Zootopie 2 deuxième, 1,87 milliard) ; l'énoncé, au passé, reste juste, l'explication serait à revoir.",
  },
  // Lot 18
  {
    question: "4c745c3b-9421-45df-8083-4ac8ca9f6bb7", // n° 5
    categorie: "a-trancher",
    motif: "L'énoncé nomme « Le Radeau de la Méduse », réponse de la n° 34 du lot 2 (question à image) : impossible à retirer d'ici sans changer la question. Garder les deux ?",
  },
  {
    question: "4d454a1b-57aa-47cd-b34d-264ae83bd4f3", // n° 9
    categorie: "a-trancher",
    motif: "Doublon partiel : une question encore à vérifier (94852123…) demande « Le Voyage dans la Lune » et nomme Méliès. Le film n'est plus nommé ici. Laquelle garder ?",
  },
  {
    question: "4d9afbf0-84cc-4cc9-a1e8-1d76302fc24f", // n° 15
    categorie: "a-trancher",
    motif: "Doublon partiel : une question encore à vérifier (7777e0d7…) demande quel héros affronta la Chimère, et la nomme. Bellérophon n'est plus nommé ici. Laquelle garder ?",
  },
  {
    question: "4e44bb79-2d98-4909-8ae1-5be2ad56017b", // n° 27
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 31 du lot 14 nomme Colomb pour faire trouver 1492 ; l'année ne figure plus ici, désignée désormais par ses trois navires. Les deux sont justes : laquelle garder ?",
  },
  {
    question: "4f78bfe7-5094-49de-97dd-bdd8bb7f7d8f", // n° 34
    categorie: "a-trancher",
    motif: "Doublon : une question encore à vérifier (6d28e13e…) pose presque mot pour mot la même, le premier Européen à atteindre l'Inde par la mer en 1498. Laquelle garder ?",
  },
  {
    question: "509facf0-c19a-4caf-aeb9-44ccef002997", // n° 45
    categorie: "date",
    motif: "Activision Blizzard, plus grosse acquisition du jeu vidéo au 7 octobre 2026 : le rachat d'Electronic Arts, finalisé en août 2026 pour 55 milliards, reste en dessous. À revérifier à chaque grosse opération.",
  },
  {
    question: "50ec6bd4-e051-44cb-9766-e35e6a40db41", // n° 50
    categorie: "a-trancher",
    motif: "Doublon : une question encore à vérifier (650f6129…) demande qui a découvert la radioactivité naturelle en 1896. Laquelle garder ?",
  },
  // Lot 19
  {
    question: "51078eb3-d03e-4fc9-a666-02311e1143fc", // n° 2
    categorie: "date",
    motif: "Record de quatre titres olympiques en volley-ball féminin (URSS), toujours valable après Paris 2024 ; Chine et Cuba en comptent trois : à revérifier après chaque olympiade.",
  },
  {
    question: "528c31cb-e6f2-49ae-a1e9-ae0bbfb74949", // n° 16
    categorie: "date",
    motif: "Record de 73 home runs sur une saison (Bonds, 2001), intact au 7 octobre 2026, saison régulière achevée ; la note du piège « 76 » le dit toujours en vigueur : à revérifier après chaque saison.",
  },
  {
    question: "52b272ab-d1b7-4531-becd-a4fad2bf4378", // n° 18
    categorie: "date",
    motif: "Glaciers du Puncak Jaya : l'agence météorologique indonésienne annonçait en 2026 leur disparition d'ici 2027. L'explication les dit encore là : à revoir alors.",
  },
  {
    question: "52fb0ddd-2155-4789-8119-6df073dc6946", // n° 25
    categorie: "date",
    motif: "Quatorze titres olympiques en taekwondo pour la Corée du Sud après Paris 2024, sept pour la Chine : l'énoncé donne ce total, à revérifier après chaque olympiade.",
  },
  {
    question: "533f53d2-3801-41b1-9eee-679a995390a1", // n° 28
    categorie: "a-trancher",
    motif: "Doublon partiel : une question encore à vérifier (9d1bd308…) nomme l'atomisme, réponse de celle-ci, pour demander qui l'a fondé avec Démocrite. Laquelle garder ?",
  },
  {
    question: "5418532e-4ec6-41ba-b946-fe6ccc934e32", // n° 37
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 50 du lot 8 demande la même nageuse, plusieurs fois recordwoman du monde du 800 m et du 1 500 m nage libre. Les deux sont justes : laquelle garder ?",
  },
  {
    question: "5418532e-4ec6-41ba-b946-fe6ccc934e32", // n° 37
    categorie: "date",
    motif: "Record du monde du 800 m de Ledecky (8 min 4 s 12, mai 2025), toujours debout au 7 octobre 2026 malgré sa défaite aux Pan-Pacifiques d'août : à revérifier après chaque saison.",
  },
  {
    question: "5462fb1f-932a-4582-842b-7994827b3540", // n° 40
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 12 du lot 13 demande le créateur de « Civilization » et nomme la série, réponse de celle-ci. Sid Meier n'est plus nommé ici. Les deux sont justes : laquelle garder ?",
  },
  {
    question: "547679d4-a1e6-47a1-b221-bb7cf0877b40", // n° 41
    categorie: "date",
    motif: "Record de 800 wickets en Test (Muralitharan, 2010), intact au 7 octobre 2026 ; Warne (708) et Anderson (704) ont pris leur retraite : à revérifier de loin en loin.",
  },
  {
    question: "54d1c983-d686-4593-bdc5-bb3cf47cd4d0", // n° 48
    categorie: "date",
    motif: "Ormuz presque fermé depuis la guerre déclenchée le 28 février 2026 : l'énoncé s'appuie sur 2024, mais l'explication dit la fermeture, à revoir à la réouverture du détroit.",
  },
  // Lot 20
  {
    question: "5520392f-5b36-4a51-813d-d0074c69cd5a", // n° 3
    categorie: "date",
    motif: "Neuf titres pour Loeb et pour Ogier au 8 octobre 2026 (saison 2026 à Evans) : la question porte sur la série consécutive de Loeb ; les notes et l'astuce sont à revoir si Ogier gagne un dixième titre.",
  },
  {
    question: "5556c7db-22b1-4a00-a91a-38f3a8a1a9c5", // n° 5
    categorie: "a-trancher",
    motif: "La n° 50 de ce lot demande la date de sortie de « Street Fighter 6 » : elle nomme la série, réponse de celle-ci. Garder les deux ?",
  },
  {
    question: "55cf61e6-4c3e-4050-8546-fdbb6dfa2c00", // n° 13
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 25 du lot 10 (le peintre espagnol qui fonda le cubisme avec Braque) nomme la réponse de celle-ci. Que garder ?",
  },
  {
    question: "57dd5252-6068-461d-825d-25783b1d66c2", // n° 40
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 24 du lot 12 demande la capitale législative de l'Afrique du Sud et nomme les deux autres : elle donne le fait et la réponse de celle-ci. Laquelle garder ?",
  },
  {
    question: "5806fe20-ea8c-4c73-9630-66765a53b96a", // n° 43
    categorie: "a-trancher",
    motif: "Doublon : une question encore à vérifier (a38cf7a5…) pose la même, le degré de la gamme qui porte l'accord de dominante. Laquelle garder ?",
  },
  {
    question: "582d42d8-1ad2-4a80-8ac4-b098c1bb35f4", // n° 44
    categorie: "a-trancher",
    motif: "Doublon : une question vérifiée (0e1ab68b…, « Quelle est la capitale de la Suisse ? ») pose la même, et 61741fed… demande le pays de Berne. Corrigée ici (Berne, « ville fédérale ») : laquelle garder ?",
  },
  {
    question: "58907e8d-4d54-4f91-9e09-c7059c5c78f6", // n° 48
    categorie: "date",
    motif: "Record de précocité de Hendry (21 ans, 1990), intact au 8 octobre 2026 (Wu Yize, champion 2026 à 22 ans) ; la note d'O'Sullivan lui donne sept titres : à revérifier après chaque championnat du monde.",
  },
  // Lot 21
  {
    question: "595a519a-d198-44f2-998c-c49af02c82ee", // n° 8
    categorie: "a-trancher",
    motif: "Doublon : la n° 5 du lot 1 demande le physicien du modèle atomique à noyau de 1911, Rutherford. Laquelle garder ?",
  },
  {
    question: "5a531890-2ba6-4f90-8dc2-fdc12f46eb08", // n° 22
    categorie: "date",
    motif: "Record de 104 pole positions (Hamilton) au 8 octobre 2026, saison en cours : l'énoncé dit « plus de cent » ; l'explication et la note de Verstappen (49) sont à revoir en fin de saison.",
  },
  {
    question: "5aa7d952-7ac2-47ae-886f-15d21a41a08c", // n° 26
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (a413e177…, le suicide « lié à l'anomie ») nomme Durkheim avec l'anomie : elle donne la réponse de celle-ci. Que garder ?",
  },
  {
    question: "5b212b6f-fed7-4bc3-bd60-1df378074a9f", // n° 34
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 20 du lot 8 demande le pays de Rovio, « créateur d'Angry Birds », et nomme la réponse de celle-ci. « Finlandais » n'est plus dit ici. Laquelle garder ?",
  },
  {
    question: "5b58125d-2c1f-471f-96c0-f5ef02fa4b2b", // n° 37
    categorie: "a-trancher",
    motif: "La n° 17 du lot 53 (df7e4167…, le plus grand satellite de Jupiter) nomme la réponse de celle-ci, sans son trait : inévitable ici.",
  },
  {
    question: "5b8d88f0-86d6-490f-8913-feb55e926bd1", // n° 39
    categorie: "date",
    motif: "Record de sept gros globes de cristal (Fourcade, 2012-2018), intact au 8 octobre 2026 (Lægreid en 2025, Perrot en 2026) : à revérifier après chaque saison.",
  },
  {
    question: "5b8e9777-5956-4ac9-8131-75dfb997e017", // n° 40
    categorie: "a-trancher",
    motif: "La n° 28 du lot 14 (les atomes de carbone du benzène, « dont Kekulé propose la structure cyclique en 1865 ») nomme la réponse de celle-ci. La reformuler ?",
  },
  // Lot 22
  {
    question: "5c873d73-2231-49d5-ad3c-415b9028a7f5", // n° 3
    categorie: "date",
    motif: "Record d'un concert dans le jeu (plus de 14 millions de joueurs, 30 novembre 2024) : aucun événement plus suivi trouvé au 8 octobre 2026, mais le compteur de Fortnite.GG n'a pas pu être consulté.",
  },
  {
    question: "5cfff49d-e2e6-4519-9929-c0a3fa8c2684", // n° 7
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (aaf397d0…, le K2) s'ouvre sur « Après l'Everest » : elle donne la réponse de celle-ci. La reformuler ?",
  },
  {
    question: "5dd84d06-34e8-415c-b856-a395c979fb59", // n° 20
    categorie: "a-trancher",
    motif: "Chez la plupart des Grecs, la barque de Charon passe l'Achéron, un des pièges, et la n° 3 du lot 9 a déjà le bain d'Achille : la question porte sur le serment des dieux, réponse inchangée. À valider.",
  },
  {
    question: "5dfc33a1-050e-48c4-a3d2-16dc2b2b9133", // n° 22
    categorie: "a-trancher",
    motif: "Doublon : la n° 41 du lot 5 (14deb24e…) a la même réponse, l'effet de halo, et presque la même définition. Laquelle garder ?",
  },
  {
    question: "5e498943-c207-4507-a5c5-7a94a6084d0e", // n° 26
    categorie: "a-trancher",
    motif: "Doublon : la n° 50 du lot 14 (3dd4c568…) demande aussi le mur de Berlin, avec deux pièges communs (rideau de fer, ligne Maginot) ; la n° 30 du lot 7 le nomme. Laquelle garder ?",
  },
  {
    question: "5f27f84a-1dde-490d-bebd-394226229e4f", // n° 37
    categorie: "a-trancher",
    motif: "Doublon : 796cba74…, encore à vérifier, demande aussi Konrad Lorenz, l'éthologue autrichien du Nobel de médecine 1973. Laquelle garder ?",
  },
  {
    question: "5fc86b77-beb2-418b-aea5-226a2aa49934", // n° 46
    categorie: "a-trancher",
    motif: "Doublon : a007d017… (« Tachkent est la capitale de quel pays ? »), déjà vérifiée, demande le même fait. En faire une variante de l'une ou de l'autre ?",
  },
  {
    question: "5ffe32c3-03b8-45b9-b3fc-e2c6c4bbf8fd", // n° 48
    categorie: "a-trancher",
    motif: "a2aa298f…, encore à vérifier, demande Richard Thaler en nommant Cass Sunstein, son coauteur de « Nudge » : elle donne la réponse de celle-ci. La reformuler ?",
  },
  // Lot 23
  {
    question: "60b1f581-f8db-41b7-89e1-5a23254dbc20", // n° 7
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (73ce51f9…) demande le nom de la saga de Miyamoto, « The Legend of Zelda », que celle-ci nomme forcément. Garder les deux ?",
  },
  {
    question: "61f64901-bd3c-4268-a4d8-6558ab3297f7", // n° 26
    categorie: "a-trancher",
    motif: "Doublon partiel : 8a5cbbff… (« Darkness in El Dorado ») nomme aussi Chagnon, réponse de celle-ci. Laquelle garder ?",
  },
  {
    question: "627eb4c9-18ab-4729-8743-5addd54b4de1", // n° 35
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (7a64b136…, la géante Angrboda) nomme « le serpent Jörmungand » : elle donne la réponse de celle-ci. La reformuler ?",
  },
  {
    question: "62b5b541-d64a-4f13-9e48-f982f7d11c3e", // n° 38
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 2 du lot 12 (3129a259…) demande la formule du méthane, « principal composant du gaz naturel » : son énoncé donne la réponse de celle-ci. Laquelle garder ?",
  },
  {
    question: "63b7ebcd-3e64-499b-843b-84006f2a5cff", // n° 48
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 21 du lot 15 (3ff11dd4…) demande l'autrice d'« Orgueil et Préjugés » : son énoncé donne la réponse de celle-ci. Laquelle garder ?",
  },
  // Lot 24
  {
    question: "6541d357-e79a-4c43-8e6f-1ce4318ee86c", // n° 19
    categorie: "a-trancher",
    motif: "Question refaite : l'ancienne se donnait dans l'énoncé, et « Le crash Atari » s'y défendait (« Atari shock » au Japon). Valider la nouvelle. Une question à vérifier (872979d4…, E.T.) nomme Atari.",
  },
  {
    question: "658b8e0b-5383-4512-9bcf-7d9e76f8a594", // n° 23
    categorie: "date",
    motif: "Record de trois titres olympiques en halfpipe, toujours seul après Milan-Cortina 2026 (or à Yūto Totsuka, argent à Chloe Kim, double championne) : à revoir après les Jeux de 2030.",
  },
  {
    question: "6794be2c-9352-4f4a-94b7-396f136445dc", // n° 44
    categorie: "date",
    motif: "Sept titres, à égalité avec Schumacher, au 12 octobre 2026 : saison 2026 en cours (fin le 6 décembre), Hamilton 3e. À revoir si un pilote atteint huit titres.",
  },
  // Lot 25
  {
    question: "6ab9acce-c744-4aa4-b053-af6e07f8356a", // n° 23
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (8de4fa44…, « Barbenheimer ») nomme « Barbie » de Greta Gerwig, et souffle donc la réponse de celle-ci. La reformuler à son tour ?",
  },
  {
    question: "6ab9acce-c744-4aa4-b053-af6e07f8356a", // n° 23
    categorie: "date",
    motif: "« Barbie » reste au 12 octobre 2026 le plus gros succès d'un film réalisé par une femme seule (1,45 milliard de dollars) : à revoir à chaque grand succès signé d'une réalisatrice.",
  },
  {
    question: "6bcc2be4-eafb-43e8-bfc0-c0423ce79f94", // n° 35
    categorie: "a-trancher",
    motif: "Doublon partiel : une question encore à vérifier (a531ee7c…, le nom fictif « Cornerville ») nomme Whyte et Street Corner Society. « Cornerville » n'est plus nommé ici. Laquelle garder ?",
  },
  {
    question: "6c50943d-b440-49bb-8949-49ab136af3a3", // n° 38
    categorie: "a-trancher",
    motif: "Fait voisin d'une question vérifiée (bd9c36fb…, « Quelle est l'île la plus vaste d'Océanie ? »), même réponse. Garder les deux ?",
  },
  {
    question: "6c7dd773-69d6-4a1e-97f8-f8f34b974b27", // n° 41
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 29 du lot 3 (la formule de l'ammoniac « via le procédé Haber-Bosch ») donne la réponse de celle-ci. La déplacer sur Fritz Haber tomberait sur la n° 6 du lot 2. Laquelle garder ?",
  },
  {
    question: "6c9c813d-70be-4315-8be7-85f9d1e712b9", // n° 42
    categorie: "a-trancher",
    motif: "Deux questions encore à vérifier (a4431dce…, Xerxès « vaincu à Salamine » ; 7d42dcb3…, les Thermopyles) portent « 480 av. J.-C. » dans leur énoncé et soufflent la réponse de celle-ci.",
  },
  {
    question: "6d7c69c8-6c09-4574-8655-8ad51c04507f", // n° 50
    categorie: "date",
    motif: "Plus haut pont du monde au 12 octobre 2026 : le pont du canyon de Huajiang (625 m, ouvert le 28 septembre 2025). D'autres ponts records se construisent au Guizhou : à revoir.",
  },
  // Lot 26
  {
    question: "6dbca250-f7f4-4e23-b72c-89560a0144c4", // n° 2
    categorie: "a-trancher",
    motif: "Doublon inverse : une question vérifiée (2e6a684e…, « Berlin est la capitale de quel pays ? ») donne la réponse de celle-ci, et inversement. Garder les deux ?",
  },
  {
    question: "6e0bed8c-594a-4b8d-be75-a185bdf3fcb6", // n° 7
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (91bd01b8…, « 1917 » de Sam Mendes, « l'illusion d'un unique plan-séquence ») contient la réponse de celle-ci. La reformuler à son tour ?",
  },
  {
    question: "6e8804ca-36ea-4a79-8fcb-e5f71f7493b4", // n° 11
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (9f39e2be…, Kartikeya, « fils de Shiva et Parvati ») nomme Parvati et souffle la réponse de celle-ci. Kartikeya n'est plus nommé ici. La reformuler à son tour ?",
  },
  {
    question: "6eca9808-0ef5-426e-bc90-3e95ac67fb63", // n° 18
    categorie: "a-trancher",
    motif: "Doublon partiel : la n° 37 du lot 1 (« Quel dieu romain… messager des dieux, est l'équivalent du grec Hermès ? ») donne la réponse de celle-ci. Laquelle garder ?",
  },
  {
    question: "700114bb-d8fd-4fa8-9b1f-c95e0d5f91c5", // n° 31
    categorie: "date",
    motif: "Plus grande agglomération du monde selon l'ONU (rapport de novembre 2025, méthode harmonisée) : Jakarta, devant Dacca et Tokyo. Classement à revoir au prochain rapport.",
  },
  {
    question: "71b126a2-b675-47f2-9c82-79f10c99256c", // n° 47
    categorie: "date",
    motif: "Environ 4,4 moutons par habitant au 30 juin 2025 (Stats NZ : 23,3 millions pour 5,32 millions) ; le ratio baisse chaque année : à revoir.",
  },
  // Lot 27
  {
    question: "74b0e7dd-87d7-40e0-a5ef-1e833ca7e0a8", // n° 24
    categorie: "date",
    motif: "Record de l'heure de Ganna (56,792 km, 2022), toujours en vigueur au 12 octobre 2026 : à revoir à la prochaine tentative homologuée.",
  },
  {
    question: "751617d4-5047-4c94-a8ba-14aa4b43ebb3", // n° 27
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (2112cbe5…, « Selon Hobbes… guerre de tous contre tous ») donne la réponse de celle-ci avec le même trait.",
  },
  {
    question: "75341591-cb77-44c6-9b9e-b6826e9aac11", // n° 31
    categorie: "a-trancher",
    motif: "Déplacée sur la condensation solide (gaz → solide) pour ne plus doubler 860abab1, encore à vérifier, qui demande la sublimation : à garder ou à rendre.",
  },
  {
    question: "755188bc-6e9a-476d-8029-79445246a10f", // n° 33
    categorie: "date",
    motif: "Palmarès de l'IPL à jour de l'édition 2026 (Mumbai Indians et Chennai Super Kings à cinq titres) : à revoir après chaque saison.",
  },
  {
    question: "764b8c9c-3d79-45dc-88a5-822ce003f742", // n° 41
    categorie: "a-trancher",
    motif: "Mise au passé, Klose ayant détenu le record de 2014 à 2026 ; une question au présent porterait sur Mbappé, 22 buts depuis juillet 2026.",
  },
  {
    question: "76c2bfb4-7f14-47a6-ac7c-3c600e4afcd5", // n° 47
    categorie: "a-trancher",
    motif: "Doublon inverse avec une question vérifiée (f234e731…, « Tokyo est la capitale de quel pays ? ») : chacune donne la réponse de l'autre.",
  },
  // Lot 28
  {
    question: "77949daa-831c-4865-93f3-d2c3d38d2e2e", // n° 13
    categorie: "date",
    motif: "Record du box-office repris par Endgame début octobre 2026, à quelques millions de dollars près. À revoir à la prochaine ressortie.",
  },
  {
    question: "77fc9609-6c67-4795-88b2-38297657834b", // n° 16
    categorie: "date",
    motif: "Justify, dernier vainqueur de la Triple Couronne (2018), toujours au 13 octobre 2026 : à revoir après chaque saison de courses.",
  },
  {
    question: "787f4a1a-08fd-4b28-a5bc-0972e8a9c843", // n° 20
    categorie: "a-trancher",
    motif: "Déplacée sur le mouvement contraire pour ne plus doubler la n° 18 du lot 2 (le mouvement oblique) : à garder ou à rendre.",
  },
  {
    question: "78b57b02-2fc8-4b1c-b863-fa6784ade334", // n° 24
    categorie: "a-trancher",
    motif: "Doublon partiel avec une question encore à vérifier (9c20f315…, le second Nobel de Marie Curie en 1911, « après celui de physique obtenu en 1903 ») : chacune donne la réponse de l'autre.",
  },
  {
    question: "796cba74-27d6-44e3-aa87-03663443ce53", // n° 32
    categorie: "a-trancher",
    motif: "Déplacée sur Niko Tinbergen pour ne plus doubler la n° 37 du lot 22 (Lorenz et l'empreinte) : à garder ou à rendre.",
  },
  {
    question: "79c7d4da-f507-4241-bf9e-3b11086933b5", // n° 35
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (88e7b2e0…, Dian Cécht et « un bras d'argent pour le roi Nuada ») donne la réponse de celle-ci avec son trait.",
  },
  // Lot 29
  {
    question: "7ba6b711-04c9-4706-85ee-51c5a0ee391b", // n° 12
    categorie: "a-trancher",
    motif: "Doublon exact : une question encore à vérifier (38038cca…) porte mot pour mot le même énoncé sur la série des Cathédrales de Rouen ; l'une des deux est à retirer.",
  },
  {
    question: "7c381cbe-e2a8-434e-9e82-8707ad92918c", // n° 18
    categorie: "a-trancher",
    motif: "Déplacée sur la fermentation acétique pour ne plus doubler la n° 46 du lot 55 (ea9e2d5f…, l'acide du vinaigre), vérifiée depuis : à garder ou à rendre.",
  },
  {
    question: "7de8256a-6b17-4369-8339-e40fbae48c9c", // n° 41
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (8e30f463…, Donkey Kong « créé par Shigeru Miyamoto ») donne la réponse de celle-ci.",
  },
  {
    question: "7def26c8-2e2a-4fe1-98b2-391eaf768693", // n° 42
    categorie: "date",
    motif: "Record du monde du 100 m de Bolt (9 s 58, Berlin 2009), toujours en vigueur au 13 octobre 2026 : à revoir s'il tombe.",
  },
  {
    question: "7e24ade3-db93-40df-b479-d3b421386c27", // n° 43
    categorie: "a-trancher",
    motif: "Déplacée sur Marie-Antoinette, guillotinée en octobre 1793, pour ne plus doubler la n° 24 du lot 8 (Louis XVI) : à garder ou à rendre.",
  },
  // Lot 30
  {
    question: "80a59838-2a11-44b1-a9b8-bf7159424929", // n° 28
    categorie: "a-trancher",
    motif: "Déplacée sur la candela (intensité lumineuse) pour ne plus doubler la n° 35 du lot 1 (la mole, quantité de matière) : à garder ou à rendre.",
  },
  {
    question: "8105b3ce-f4ef-4c03-a92d-944f20fa152d", // n° 35
    categorie: "a-trancher",
    motif: "Sa réponse et son explication désignent Le Mythe de Sisyphe, que demande une question encore à vérifier (7f376026…, l'essai qui s'ouvre sur « un problème philosophique vraiment sérieux »).",
  },
  {
    question: "81e93ed2-7253-45e1-bc13-a8430c7670bb", // n° 46
    categorie: "a-trancher",
    motif: "Cinq questions du corpus portent sur Tajfel et les groupes minimaux, dont une encore à vérifier qui en est le doublon inverse (233a94f2…, le paradigme du biais pro-endogroupe) : à différencier.",
  },
  // Lot 31
  {
    question: "82af06e4-62ed-4e5e-b1cd-873d4be367b6", // n° 5
    categorie: "a-trancher",
    motif: "Déplacée sur le fer, où s'arrête la chaîne des fusions, pour ne plus doubler la n° 1 du lot 3 (la fusion nucléaire) : à garder ou à rendre.",
  },
  {
    question: "84cb77e9-6e8a-4c69-9811-409c26097949", // n° 33
    categorie: "date",
    motif: "Quinze titres européens du Real Madrid, toujours le record après les finales 2025 et 2026 (gagnées par le PSG) : à revoir après chaque saison.",
  },
  {
    question: "85ac1734-4363-4cc7-83f1-08b6fdfe59a5", // n° 42
    categorie: "date",
    motif: "Record de quatre Oscars de la meilleure actrice (Katharine Hepburn), inégalé après la cérémonie de 2026 : à revoir chaque année.",
  },
  {
    question: "85ee515a-112d-4b9c-ab16-2599ec28436a", // n° 44
    categorie: "a-trancher",
    motif: "La n° 39 du lot 1 (vérifiée : Renzo Piano, « le Centre Pompidou à Paris, inauguré en 1977 ») nomme la réponse de celle-ci avec sa date.",
  },
  {
    question: "861d7d88-cf06-42dc-9893-dc980b417904", // n° 46
    categorie: "a-trancher",
    motif: "Déplacée sur le suicide altruiste pour ne plus doubler la n° 26 du lot 21 (Durkheim et l'anomie) : à garder ou à rendre.",
  },
  {
    question: "867077b9-7a09-48b2-9b2b-5c222b1b494a", // n° 50
    categorie: "date",
    motif: "Record de 14 médailles olympiques en équitation (Isabell Werth, après Paris 2024) : à revoir après Los Angeles 2028.",
  },
  // Lot 32
  {
    question: "86d3ca36-e3db-41b3-ab9b-c671e31042dc", // n° 4
    categorie: "a-trancher",
    motif: "Presque identique à une question encore à vérifier (9615a2c3…, « Après la vapeur d'eau, quel gaz est le principal contributeur à l'effet de serre ? ») : l'une des deux est à différencier.",
  },
  {
    question: "86f97e24-069d-4bb7-8ba2-6433b93356c9", // n° 6
    categorie: "a-trancher",
    motif: "Déplacée sur la loi des proportions multiples : elle demandait la théorie atomique en nommant Dalton, réponse de la n° 3 du lot 30. À garder ou à rendre.",
  },
  {
    question: "87920f23-ab8d-42cf-92b1-44687dca0e22", // n° 18
    categorie: "a-trancher",
    motif: "Doublon inverse avec une question encore à vérifier (a2a2c7c3…, la grandeur qui mesure l'énergie électrique par unité de temps) : l'énoncé d'ici nomme sa réponse.",
  },
  {
    question: "87d88c46-aecc-4537-bf4a-ab806ca0ff65", // n° 21
    categorie: "a-trancher",
    motif: "Déplacée sur Jurassic Park, record des recettes jusqu'en 1998, pour ne plus doubler la n° 46 du lot 8 (Titanic) ; même réponse que la n° 3 du lot 7, sur un autre fait. À garder ou à rendre ?",
  },
  {
    question: "88321eba-147f-4d2a-9465-3de3f297e6d4", // n° 26
    categorie: "a-trancher",
    motif: "Presque identique à une question encore à vérifier (9b27e318…, le chimiste russe du tableau périodique prédictif de 1869) : l'une des deux est à différencier.",
  },
  {
    question: "887b09e9-5cee-4a1a-85c0-da470cdfdcce", // n° 30
    categorie: "a-trancher",
    motif: "Doublon inverse avec une question encore à vérifier (a54f5c95…, Dionysos) : l'énoncé d'ici nomme sa réponse comme équivalent grec de Bacchus.",
  },
  {
    question: "8887ddcb-24cb-40ad-9776-fea106b22d53", // n° 32
    categorie: "a-trancher",
    motif: "Déplacée sur l'Académie royale des sciences de Suède : elle demandait le prix Nobel, nommé par près de 180 énoncés du corpus. À garder ou à rendre.",
  },
  {
    question: "88ce0b79-31e1-4abe-9cd1-06201f649f08", // n° 35
    categorie: "date",
    motif: "Record du monde du 400 m haies (50 s 37, Paris 2024), toujours debout en octobre 2026 : à revoir à chaque saison.",
  },
  {
    question: "89efb94e-f71a-485b-aad7-b74f10ef3dc1", // n° 46
    categorie: "a-trancher",
    motif: "Presque identique à une question encore à vérifier (a224639f…, la famille royale de 1589 à 1792 puis de 1814 à 1830) : l'une des deux est à retirer.",
  },
  // Lot 33
  {
    question: "8e30f463-6da2-4217-a31a-9783b5e9f285", // n° 28
    categorie: "a-trancher",
    motif: "Déplacée sur l'origine de Donkey Kong (Popeye) : elle doublait à l'envers la n° 40 du lot 8 (Mario), retouchée sans le titre. À garder ou à rendre ?",
  },
  {
    question: "8e878a51-924e-4ad2-851e-3d7b0cb55b24", // n° 30
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (a7345b8e…, la date de sortie de StarCraft II: Wings of Liberty) nomme la réponse de celle-ci.",
  },
  // Lot 34
  {
    question: "90f34058-6aa9-41e3-8e6a-45b3045a12a5", // n° 4
    categorie: "a-trancher",
    motif: "Déplacée sur le nombre de chants de La Divine Comédie : elle demandait l'œuvre de Dante, réponse à l'envers de la n° 30 du lot 6. À garder ou à rendre ?",
  },
  {
    question: "91d4c58d-ee4b-4336-b94b-a9f9a72cc488", // n° 14
    categorie: "date",
    motif: "Le tunnel de Lærdal reste le plus long tunnel routier du monde en octobre 2026 ; le tunnel de Rogfast (26,7 km), attendu vers 2033, le dépassera.",
  },
  {
    question: "92192753-7529-4fc5-a2b2-4b8fc911075c", // n° 20
    categorie: "date",
    motif: "Record de trois titres olympiques en volley-ball masculin, partagé par le Brésil, l'URSS et les États-Unis : à revoir après Los Angeles 2028.",
  },
  // Lot 35
  {
    question: "95c870c9-0259-46e6-84ff-532e805692fb", // n° 12
    categorie: "a-trancher",
    motif: "Reformulée : Austfonna n'est pas le plus grand glacier d'Europe (la calotte de Severny, en Nouvelle-Zemble, est bien plus étendue) ; la question demande la plus vaste calotte de Norvège.",
  },
  {
    question: "9615a2c3-c49c-4f50-a4d9-fb9bead1aa08", // n° 13
    categorie: "a-trancher",
    motif: "Déplacée sur le méthane pour ne plus doubler la n° 4 du lot 32 (le CO2) ; même réponse que la n° 38 du lot 23 (le gaz naturel), sur un autre fait. À garder ou à rendre ?",
  },
  {
    question: "9790a93f-bfa5-4e04-bff4-687a21003146", // n° 29
    categorie: "date",
    motif: "Record de 18 tournois majeurs (Jack Nicklaus), toujours debout en octobre 2026 face aux 15 de Tiger Woods, en activité : à revoir après chaque saison.",
  },
  {
    question: "984ca2cc-d1f4-46a3-8bc3-3c1851ef1942", // n° 35
    categorie: "date",
    motif: "Ventes de Red Dead Redemption II (environ 87 millions à l'été 2026, selon Take-Two) : chiffre à revoir à chaque rapport de l'éditeur.",
  },
  {
    question: "985cfd80-3db6-47bc-ada3-09090a8c656c", // n° 39
    categorie: "a-trancher",
    motif: "Déplacée sur l'Oscar 2024 du « Garçon et le Héron » pour ne plus doubler à l'envers la n° 8 du lot 9 (le studio Ghibli) : à garder ou à rendre.",
  },
  // Lot 36
  {
    question: "99322cb8-5b99-4e25-b8c2-f7f0784947c7", // n° 2
    categorie: "date",
    motif: "Record du monde du marathon féminin (2 h 09 min 56 s, Chicago 2024), toujours homologué en octobre 2026 malgré la suspension de Chepngetich en 2025 : à revoir à chaque saison.",
  },
  {
    question: "998e0a2e-b0df-442f-b688-203e8fe769c5", // n° 3
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (f1c2633e…, la loi du contraste simultané « du chimiste Eugène Chevreul ») nomme la réponse de celle-ci ; le nom de la loi est retiré d'ici.",
  },
  {
    question: "99a36d7a-d96a-4a8e-b114-77ba60ea9315", // n° 6
    categorie: "a-trancher",
    motif: "Déplacée sur Didier Deschamps pour ne plus doubler la n° 4 du lot 26 (le football, par la Coupe du monde) : à garder ou à rendre.",
  },
  {
    question: "99d5caf6-8425-4dc0-afc0-b4149f0bb255", // n° 7
    categorie: "a-trancher",
    motif: "Doublon exact d'une question encore à vérifier (717e166e…, les cinq étapes « selon IDEO »), qui porte la même erreur d'attribution.",
  },
  {
    question: "9b27e318-035a-4f75-a29a-0295020b7f7b", // n° 18
    categorie: "a-trancher",
    motif: "Déplacée sur Lothar Meyer pour ne plus doubler la n° 26 du lot 32 (Mendeleïev, 1869) : à garder ou à rendre.",
  },
  {
    question: "9d7952fa-277e-441d-99c6-343dc0537b7e", // n° 42
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (d59b6c21…, Matrix) nomme « l'hypothèse solipsiste », réponse de celle-ci.",
  },
  {
    question: "9d96bffe-7f7e-452f-afcc-901e737e02cf", // n° 45
    categorie: "date",
    motif: "Seule Palme d'or chinoise « à ce jour », vrai après Cannes 2026 (Palme à « Fjord ») : à revoir après chaque festival.",
  },
  {
    question: "9dfaf76d-3fdc-4d5e-90c1-0891bf78a398", // n° 50
    categorie: "a-trancher",
    motif: "Déplacée sur Thucydide pour ne plus doubler la n° 48 du lot 57 (f2d8c665…, la guerre entre Athènes et Sparte de 431 à 404), vérifiée depuis : à garder ou à rendre.",
  },
  // Lot 37
  {
    question: "9f149f83-2934-4840-9d34-339f8126eadb", // n° 10
    categorie: "a-trancher",
    motif: "Déplacée sur Assurbanipal : elle se disait à tort « la plus ancienne œuvre littéraire » et recoupait la n° 29 du lot 30 (Gilgamesh). À garder ou à rendre ?",
  },
  {
    question: "9f642002-7f13-4456-a595-e797510976bb", // n° 13
    categorie: "a-trancher",
    motif: "Déplacée sur Tristram : elle demandait Diablo, doublon inverse de la n° 25 du lot 12 (Blizzard) et nommé par deux autres vérifiées. À garder ou à rendre ?",
  },
  {
    question: "a07b1ff6-2330-4583-80ff-4a12fdcf35dd", // n° 27
    categorie: "a-trancher",
    motif: "Déplacée sur Runnymede pour ne plus doubler la n° 36 du lot 1 (Jean sans Terre et la Magna Carta) : à garder ou à rendre.",
  },
  {
    question: "a09fb0db-7568-4ebb-aaa9-255438b4a16b", // n° 29
    categorie: "date",
    motif: "Record de quatre Oscars du meilleur réalisateur (John Ford), toujours debout après la 98e cérémonie (mars 2026) : à revoir chaque année.",
  },
  {
    question: "a224639f-1ffb-4ca4-9606-dc3b0df3801a", // n° 46
    categorie: "a-trancher",
    motif: "Déplacée sur la maison d'Orléans pour ne plus doubler la n° 46 du lot 32 (les Bourbons) : à garder ou à rendre.",
  },
  {
    question: "a2763615-5e34-4466-bfd0-25956f96e024", // n° 48
    categorie: "a-trancher",
    motif: "Déplacée sur « Les Maîtres fous » pour ne plus doubler la n° 23 du lot 5 (Jean Rouch, le cinéma-vérité) : à garder ou à rendre.",
  },
  // Lot 38
  {
    question: "a2aa298f-2827-49c0-a90f-7cdfd2c086c2", // n° 3
    categorie: "a-trancher",
    motif: "Déplacée sur la comptabilité mentale pour ne plus doubler à l'envers la n° 48 du lot 22 (Cass Sunstein et « Nudge »). À garder ou à rendre ?",
  },
  {
    question: "a2d81658-6d35-4912-a43d-c3fda76d16fc", // n° 8
    categorie: "a-trancher",
    motif: "Jumelle de la n° 34 du lot 53 (e136d0b5…, lequel des trois lauréats du Nobel d'économie 1994 a étendu la théorie des jeux à l'information incomplète), vérifiée depuis.",
  },
  {
    question: "a3058b26-1f07-410f-af76-7e19c99be1ce", // n° 10
    categorie: "a-trancher",
    motif: "Déplacée sur le pseudonyme Currer Bell : la n° 18 du lot 10 (Jean Rhys) nomme « Jane Eyre » et Charlotte Brontë, la réponse d'avant. À garder ou à rendre ?",
  },
  {
    question: "a30dd37b-ab8f-453d-a6a8-943cac59b59a", // n° 12
    categorie: "a-trancher",
    motif: "Déplacée sur Thomas Jefferson : l'énoncé d'avant (« vendre le territoire de la Louisiane ») donnait sa réponse, « la vente de la Louisiane ». À garder ou à rendre ?",
  },
  {
    question: "a38cf7a5-2a13-4e0d-884e-8951f2224a2f", // n° 16
    categorie: "a-trancher",
    motif: "Déplacée sur la sensible : corrigée, elle doublait la n° 43 du lot 20 (le degré de l'accord de dominante). À garder ou à rendre ?",
  },
  {
    question: "a54f5c95-4cf8-4997-9df7-0e296b474d26", // n° 37
    categorie: "a-trancher",
    motif: "Déplacée sur les Ménades : la n° 30 du lot 32 (Bacchus, « l'équivalent du grec Dionysos ») donnait la réponse d'avant. À garder ou à rendre ?",
  },
  {
    question: "a562cf93-7a33-4b3a-97d8-438a46a41ef2", // n° 39
    categorie: "date",
    motif: "Plus long tunnel ferroviaire du monde en octobre 2026 ; le tunnel de base du Brenner (64 km), attendu vers 2032, le dépassera.",
  },
  {
    question: "a59b0923-2947-49db-bd25-86c9dc14bcee", // n° 43
    categorie: "a-trancher",
    motif: "Déplacée sur Peter Wason pour ne plus doubler la n° 9 du lot 3 (le biais de confirmation) : à garder ou à rendre.",
  },
  // Lot 39
  {
    question: "a7161432-646d-440c-b790-3243c1c2349c", // n° 6
    categorie: "date",
    motif: "Premier problème du millénaire résolu : OpenAI annonce en septembre 2026 une solution de Navier-Stokes, que l'Institut Clay n'a pas encore reconnue. À suivre.",
  },
  {
    question: "a7d0086f-8b67-48d0-947d-8fc018c55247", // n° 13
    categorie: "a-trancher",
    motif: "Déplacée sur Innocent III : la n° 36 du lot 1 (le roi contraint de signer la Magna Carta en 1215) donnait la réponse d'avant. À garder ou à rendre ?",
  },
  // Lot 40
  {
    question: "04695101-f786-45e6-a5f4-f39ef65366c9", // n° 2
    categorie: "a-trancher",
    motif: "L'énoncé nomme Malinowski, réponse de la n° 39 du lot 55 (ea40ede5…, son journal de terrain), vérifiée depuis : inévitable ici.",
  },
  {
    question: "1f90f5d7-e6c2-44e4-9583-62dad45d095c", // n° 13
    categorie: "a-trancher",
    motif: "Déplacée sur le terrain de Barth chez les Pachtounes : elle doublait à l'envers la n° 23 du lot 9, qu'elle nomme encore (Barth, sans son livre de 1969). À garder ou à rendre ?",
  },
  {
    question: "438fb3b2-aaf5-4dee-acd8-f4a8987e1dc3", // n° 30
    categorie: "a-trancher",
    motif: "La n° 11 du lot 1 (le peintre des « Nymphéas ») nomme la réponse de celle-ci, une question à image : inévitable.",
  },
  {
    question: "54c6a073-8ad2-42d4-ab8b-0f51ef2cd232", // n° 36
    categorie: "a-trancher",
    motif: "Déplacée sur la loi de Dalton : elle doublait à l'envers la n° 29 du lot 2 (la loi de Gay-Lussac) et nommait la réponse de la n° 9 de ce lot. À garder ou à rendre ?",
  },
  {
    question: "56545d56-2c5d-4e4c-bc5b-6d5f6ee90724", // n° 37
    categorie: "a-trancher",
    motif: "Déplacée sur le suicide fataliste : elle doublait une question encore à vérifier (a413e177…, le suicide anomique) et nommait Durkheim. À garder ou à rendre ?",
  },
  {
    question: "626562be-4117-4de9-a7d3-aa43c03ed48d", // n° 42
    categorie: "a-trancher",
    motif: "Déplacée sur Kapitsa : elle doublait à l'envers une question vérifiée (507f347b…, Penzias et Wilson, Nobel de physique 1978). À garder ou à rendre ?",
  },
  {
    question: "7323f983-748a-4533-ad6e-797ab8d3008a", // n° 48
    categorie: "a-trancher",
    motif: "Déplacée sur les admissions de Berkeley en 1973 : elle doublait à l'envers la n° 37 du lot 14 (le paradoxe de Simpson). À garder ou à rendre ?",
  },
  // Lot 41
  {
    question: "9b8f3bd8-255c-4605-b8f4-7fd20c35e73d", // n° 8
    categorie: "a-trancher",
    motif: "Déplacée sur Geiger et Marsden : l'énoncé d'avant doublait à l'envers une question vérifiée (005b2d30…, Rutherford et la feuille d'or). À garder ou à rendre ?",
  },
  {
    question: "a4dac37c-8f01-4886-9ec4-26621e0774ce", // n° 9
    categorie: "date",
    motif: "Record du monde du lancer du marteau de Youri Sedykh (86,74 m, 1986), toujours debout le 7 septembre 2026 selon World Athletics.",
  },
  {
    question: "bd0a98ec-03c2-4d68-aa47-46008ccc272b", // n° 21
    categorie: "a-trancher",
    motif: "Déplacée sur la piézoélectricité du quartz : la réponse d'avant, une phrase, se repérait à sa forme, et « par ultrasons » écartait les pièges. À garder ou à rendre ?",
  },
  {
    question: "ca35a0a8-02ed-4e18-9211-338dbec70170", // n° 25
    categorie: "a-trancher",
    motif: "Corrigée : le « cattle complex » est de Melville Herskovits (1926), pas d'Evans-Pritchard ; la question porte désormais sur Herskovits. À garder ou à rendre ?",
  },
  {
    question: "cf34260d-58de-4926-ba3f-772180b8cd68", // n° 28
    categorie: "a-trancher",
    motif: "Une question encore à vérifier (9c69a576…, Victor Turner, la phase « liminale ») donne la réponse de celle-ci : la « liminarité ».",
  },
  {
    question: "daacd32f-488e-4a6d-9ac0-67735aae32f8", // n° 29
    categorie: "date",
    motif: "Plus grand nombre premier connu (2^136 279 841 − 1, octobre 2024), toujours en tête le 14 octobre 2026 selon GIMPS.",
  },
  {
    question: "e9ead7c2-182b-47ca-b54a-8adc434a0113", // n° 36
    categorie: "a-trancher",
    motif: "L'énoncé nomme CRISPR, réponse de la n° 45 du lot 56 (ee7baa58…, le Nobel de chimie 2020), vérifiée depuis : inévitable ici.",
  },
  {
    question: "f503595e-db4f-4f54-8caf-474af01c97d7", // n° 39
    categorie: "a-trancher",
    motif: "Déplacée sur l'ampholyte : elle doublait mot pour mot la n° 38 de ce lot (la neutralisation). À garder ou à rendre ?",
  },
  {
    question: "faef66b2-fb97-4183-8b2d-3f272a11b79e", // n° 44
    categorie: "a-trancher",
    motif: "Déplacée sur le tampon épisodique : sa réponse contenait celle d'une question vérifiée (23132890…, la boucle phonologique). À garder ou à rendre ?",
  },
  // Lot 42
  {
    question: "ac56b36a-8fc5-4de4-a622-ccbfcafa89b2", // n° 1
    categorie: "a-trancher",
    motif: "Déplacée sur l'effet Veblen : elle doublait la n° 7 du lot 59 (f7dd1830…, Veblen et la « consommation ostentatoire »), vérifiée depuis : à garder ou à rendre.",
  },
  {
    question: "addaf92a-6e53-4481-b383-8b040dbaa6e2", // n° 16
    categorie: "date",
    motif: "Plus jeune pilote au départ d'un Grand Prix de F1 (17 ans et 166 jours) : depuis 2024, la FIA peut accorder la superlicence dès 17 ans.",
  },
  {
    question: "ae4b5441-f5a5-48b7-b327-52301784d568", // n° 22
    categorie: "a-trancher",
    motif: "Déplacée sur la constante des gaz parfaits : elle doublait à l'envers la n° 4 du lot 38 (la loi de Charles « à pression constante »). À garder ou à rendre ?",
  },
  {
    question: "aefe49b5-3843-4bd7-88cb-87e5c24e4a44", // n° 30
    categorie: "date",
    motif: "Plus âgé lauréat d'un Oscar d'interprétation (83 ans, 2021) : encore vrai après la cérémonie de 2026.",
  },
  {
    question: "b0041394-70cd-418b-a3c2-80730a6f409d", // n° 40
    categorie: "a-trancher",
    motif: "Déplacée sur l'empoisonnement de Litvinenko : elle doublait une question vérifiée (01b7f39b…, les éléments découverts par les Curie en 1898). À garder ou à rendre ?",
  },
  {
    question: "b0cad667-4b08-4e23-ade4-6dbb42a76c87", // n° 47
    categorie: "a-trancher",
    motif: "Sa réponse contient Nout, réponse de la n° 31 du lot 46 (la déesse égyptienne du ciel) : inévitable.",
  },
  {
    question: "b0cc5116-6ebb-442c-93ed-4bce30841c9a", // n° 49
    categorie: "a-trancher",
    motif: "Déplacée sur Burt Lancaster : elle doublait en partie la n° 31 du lot 31 (le roman « Le Guépard »). À garder ou à rendre ?",
  },
  // Lot 43
  {
    question: "b11cb451-fae7-4dda-9331-180323a6a4c1", // n° 2
    categorie: "a-trancher",
    motif: "Déplacée sur Moctezuma II : elle doublait la n° 8 du lot 59 (f7e14b87…, l'empire conquis par Cortés en 1521), vérifiée depuis : à garder ou à rendre.",
  },
  {
    question: "b2b89205-f735-46e7-9a0f-076c6611c561", // n° 18
    categorie: "date",
    motif: "Record du monde du lancer du disque de Mykolas Alekna (75,56 m, avril 2025), toujours debout le 25 juillet 2026 selon World Athletics.",
  },
  {
    question: "b2dfa547-81d8-4672-8a56-3c0d5b96a426", // n° 20
    categorie: "date",
    motif: "Seule actrice oscarisée pour un rôle en français : encore vrai après la cérémonie de 2026, remportée par Jessie Buckley.",
  },
  {
    question: "b3e13aed-e89f-491b-b0c5-6d2fb049f4af", // n° 36
    categorie: "a-trancher",
    motif: "Déplacée sur Rangoun : elle doublait à l'envers une question vérifiée (f5e8af91…, « Naypyidaw est la capitale de quel pays ? »). À garder ou à rendre ?",
  },
  {
    question: "b434de22-a01a-4904-9555-a3dbc39f20c2", // n° 38
    categorie: "a-trancher",
    motif: "Corrigée : le record de Warholm (45 s 94) est tombé le 27 août 2026 (Alison dos Santos, 45 s 80) ; elle porte désormais sur le premier homme sous 46 s. À garder ?",
  },
  {
    question: "b5565590-0c36-4ceb-8a54-66728453e52f", // n° 50
    categorie: "date",
    motif: "Record de 14 Thomas Cup pour l'Indonésie, toujours vrai au 14 octobre 2026 ; la Chine, titrée en 2026, en compte 12.",
  },
  // Lot 44
  {
    question: "b609d4be-8b9a-414c-80ab-83efb6389610", // n° 7
    categorie: "a-trancher",
    motif: "Déplacée sur Pachacutec : elle doublait la n° 47 du lot 47 (la civilisation qui a construit le Machu Picchu). À garder ou à rendre ?",
  },
  {
    question: "b746a069-3f1a-45df-9a04-f7c634b45871", // n° 24
    categorie: "a-trancher",
    motif: "Déplacée sur le Musée national d'Oslo : elle doublait à l'envers la n° 3 du lot 42 (le peintre du « Cri »), que le piège « musée Munch » effleure encore. À garder ou à rendre ?",
  },
  {
    question: "b90c6ed4-131f-4794-999a-658cb0c413f9", // n° 37
    categorie: "a-trancher",
    motif: "Déplacée sur Santiago Bernabéu : elle doublait à l'envers trois questions vérifiées sur le Real Madrid (84cb77e9…, 333b5524…, 21498ccd…). À garder ou à rendre ?",
  },
  {
    question: "b91e4899-c1a7-43c8-9ca8-5ca33c64dc4a", // n° 39
    categorie: "date",
    motif: "Catégorie des +109 kg disparue le 1er juin 2025 (refonte de l'IWF) : le record de Talakhadze est devenu historique, l'énoncé est passé au passé.",
  },
  // Lot 45
  {
    question: "ba1c5001-9d84-4774-ad0d-16b060a3488d", // n° 2
    categorie: "date",
    motif: "Record du monde de vol à ski (254,5 m, 30 mars 2025) : il tient après la finale de Planica 2026, selon la page du gouvernement slovène du 27 mars 2026.",
  },
  {
    question: "bae5c812-4feb-41f0-ad37-a1f2b1552af7", // n° 13
    categorie: "date",
    motif: "Record de 55 médailles paralympiques : toujours cité en mars 2026 (ESPN) ; Jessica Long, la plus proche en activité, en compte une trentaine.",
  },
  {
    question: "bb209b12-5e34-4ae7-a736-cf4a13587e4f", // n° 16
    categorie: "a-trancher",
    motif: "Déplacée sur Poudlard : elle doublait à l'envers deux questions vérifiées (7173937b…, l'autrice de la saga ; 33d4d9f8…, l'acteur du rôle-titre). À garder ou à rendre ?",
  },
  {
    question: "bbe47515-e0c6-4759-bf7b-b1d2ad2e7732", // n° 22
    categorie: "date",
    motif: "Depuis 2026, la conférence s'appelle « GDC Festival of Gaming » (site officiel des prix) : l'explication le dit, la réponse « GDC » reste juste.",
  },
  {
    question: "bc2a3a3c-b346-4ec5-9210-7db454e52157", // n° 26
    categorie: "a-trancher",
    motif: "Son énoncé nomme le polonium-210, réponse de la n° 40 du lot 42 (l'empoisonnement de Litvinenko) : inévitable ici.",
  },
  {
    question: "bddab259-b9f4-403b-ab46-4d1a640954f9", // n° 37
    categorie: "a-trancher",
    motif: "Déplacée sur Yersinia pestis : elle doublait une question vérifiée (662289b4…, n° 27 du lot 24, la peste noire). À garder ou à rendre ?",
  },
  {
    question: "bde71a43-bc03-42b8-bf65-a247b1cd6a1b", // n° 38
    categorie: "date",
    motif: "Record du monde du 4 × 100 m de la Jamaïque (36 s 84, Londres 2012) : toujours en vigueur selon World Athletics, aux Relais mondiaux de mai 2026.",
  },
  {
    question: "bde74e72-3292-4be5-a591-11d398cc32d3", // n° 39
    categorie: "date",
    motif: "Record du monde du 100 m nage libre de Pan Zhanle (46 s 40, Paris 2024) : toujours en vigueur selon Wikipédia (24 septembre 2026) et SwimSwam (août 2026).",
  },
  {
    question: "be59470e-9a5a-4118-b807-ea81897767cf", // n° 45
    categorie: "a-trancher",
    motif: "Déplacée sur le traité de Saint-Germain-en-Laye : elle doublait la n° 8 du lot 47 (le traité de Versailles). À garder ou à rendre ?",
  },
  // Lot 46
  {
    question: "bf6d6bc8-792b-481b-aba5-54d15abd3ffb", // n° 8
    categorie: "a-trancher",
    motif: "Déplacée sur la bataille du pont Milvius : elle doublait la n° 22 du lot 58 (f57a2f9c…, l'édit de Milan de 313), vérifiée depuis : à garder ou à rendre.",
  },
  {
    question: "c01d136a-496b-4483-a8be-d661ddd09a98", // n° 15
    categorie: "a-trancher",
    motif: "Déplacée sur la théorie de la comparaison sociale (1954) : elle doublait à l'envers la n° 47 du lot 7 (la dissonance cognitive, « développé par Leon Festinger »). À garder ou à rendre ?",
  },
  {
    question: "c3157d93-a5ab-4962-b6a4-1a9f3d944685", // n° 48
    categorie: "date",
    motif: "Seul triple lauréat de l'Oscar du meilleur acteur : toujours vrai après la cérémonie du 15 mars 2026, gagnée par Michael B. Jordan (dépêche AP).",
  },
  // Lot 47
  {
    question: "c43af009-6b5f-48e8-a058-dd28a063268b", // n° 9
    categorie: "a-trancher",
    motif: "Déplacée sur le « Traité élémentaire de chimie » (1789) : elle doublait la n° 7 du lot 57 (ef460040…, la conservation de la masse), vérifiée depuis : à garder ou à rendre.",
  },
  {
    question: "c446409e-1f1d-4a96-abbd-245552adfffe", // n° 10
    categorie: "date",
    motif: "Plus jeune numéro 1 mondial ATP (19 ans et 4 mois, 2022) : record que l'ATP lui reconnaît toujours le 23 août 2026.",
  },
  {
    question: "c4c3f761-ca45-40b8-bd9b-2fc6693e3aa9", // n° 16
    categorie: "a-trancher",
    motif: "Déplacée sur le pot catalytique : elle doublait exactement la n° 34 du lot 16 (le catalyseur). À garder ou à rendre ?",
  },
  {
    question: "c4e53473-535a-45e9-95ba-6e7ec12adc8f", // n° 19
    categorie: "a-trancher",
    motif: "Déplacée sur l'Oscar du second rôle 2024 (Lewis Strauss) : elle doublait à l'envers la n° 35 du lot 10 (Iron Man, « avec Robert Downey Jr. »). À garder ou à rendre ?",
  },
  {
    question: "c66d0e46-23a4-4adc-b712-a00631f6c6cd", // n° 34
    categorie: "a-trancher",
    motif: "Déplacée sur la bataille de Gettysburg : elle doublait la n° 36 du lot 32 (la guerre de Sécession). À garder ou à rendre ?",
  },
  {
    question: "c74ff23c-c6c5-452e-8543-f1b66c81e996", // n° 50
    categorie: "a-trancher",
    motif: "Déplacée sur Ken Kutaragi : elle doublait à l'envers la n° 31 du lot 52 (dcaeeb7c…, l'entreprise qui a créé la PlayStation), vérifiée depuis. À garder ou à rendre ?",
  },
  // Lot 48
  {
    question: "c7627e04-9a5b-4b70-87d2-9a84f248ba8d", // n° 1
    categorie: "a-trancher",
    motif: "Déplacée sur la carboxyhémoglobine : elle doublait exactement la n° 14 du lot 7 (le gaz incolore et inodore d'une combustion incomplète). À garder ou à rendre ?",
  },
  {
    question: "c7cbc57d-2a0c-4084-b574-b54651f40384", // n° 5
    categorie: "a-trancher",
    motif: "Déplacée sur l'année de la décision (1976) : « Abuja est la capitale de quel pays ? » (dc09625b) donnait la ville, la question sur Lagos l'année 1991. À garder ou à rendre ?",
  },
  {
    question: "c845ecc4-1f38-429f-af9f-d4b51d0f6181", // n° 8
    categorie: "a-trancher",
    motif: "Déplacée sur Heligoland et la mécanique matricielle : elle doublait à l'envers la n° 48 du lot 51 (d831b571…, le principe d'incertitude « formulé par Werner Heisenberg »), vérifiée depuis. À garder ou à rendre ?",
  },
  {
    question: "c902090c-8201-48a9-adba-0d31cb2f1727", // n° 19
    categorie: "a-trancher",
    motif: "Déplacée sur la méthode des fluxions : elle doublait à l'envers la n° 43 du lot 32 (le calcul infinitésimal développé « indépendamment de Newton »). À garder ou à rendre ?",
  },
  {
    question: "c9478126-1c7a-4c5b-b02e-fcdd718095bc", // n° 25
    categorie: "a-trancher",
    motif: "Déplacée sur l'école des relations humaines : elle doublait à l'envers la n° 36 de ce lot (l'effet Hawthorne) et voisinait la n° 40 du lot 38 (Roethlisberger). À garder ou à rendre ?",
  },
  {
    question: "c9d5a674-2004-44e0-9be1-dc612de5055f", // n° 30
    categorie: "a-trancher",
    motif: "Déplacée sur l'enquête de Nouvelle-Guinée (1935) : elle doublait à l'envers la n° 20 du lot 14 (Derek Freeman, qui contesta le livre de Margaret Mead sur Samoa). À garder ou à rendre ?",
  },
  {
    question: "ca92794a-cca3-4c41-ac1a-b48166cc1286", // n° 38
    categorie: "date",
    motif: "15 tournois majeurs : toujours son total au 15 octobre 2026 (ESPN, 31 mars 2026, quand il s'éloigne du golf pour se soigner ; Wikipédia en anglais, septembre 2026).",
  },
  {
    question: "cb728035-f2ff-4ee6-9a54-56983f36d355", // n° 45
    categorie: "date",
    motif: "Mayweather a annoncé en février 2026 son retour chez les professionnels ; la revanche contre Pacquiao vise 2027 (BBC, ESPN). L'énoncé, daté de 2017, tient quoi qu'il arrive.",
  },
  {
    question: "cb73fc0b-561c-4e51-8ee0-7c45446d6d10", // n° 47
    categorie: "a-trancher",
    motif: "Déplacée sur l'origine macédonienne de la dynastie : elle doublait la n° 10 du lot 21 (Cléopâtre, liée à César puis à Marc Antoine). À garder ou à rendre ?",
  },
  // Lot 49
  {
    question: "ccdbe117-e4fa-46b6-ab61-d5b886acd4ce", // n° 20
    categorie: "date",
    motif: "Surface à −441 m en juillet 2026 (Wikipédia, d'après les relevés israéliens ; Global Times) : elle baisse d'environ un mètre par an, le chiffre de l'explication vieillira.",
  },
  {
    question: "cd2d3618-f39c-4330-b71b-1f9d5ab4c10d", // n° 22
    categorie: "a-trancher",
    motif: "Doublon inverse d'une question encore à vérifier (a71caa6d…, le premier engin sorti de l'héliosphère) : elle nomme la réponse de celle-ci, Voyager 1.",
  },
  {
    question: "cea16791-02f9-4243-970b-6091f1bda9fa", // n° 40
    categorie: "a-trancher",
    motif: "Déplacée sur Frederick Banting : elle doublait à l'envers la n° 36 du lot 12 (le glucagon, « à l'effet opposé de l'insuline »). À garder ou à rendre ?",
  },
  {
    question: "cf29f625-dc62-452b-873e-0b83cfa08929", // n° 47
    categorie: "date",
    motif: "15 tournois majeurs, record féminin : toujours valable en 2026 selon la page de la LPGA qui lui est consacrée.",
  },
  {
    question: "cf731746-88bc-4bed-83e9-331ac3c40277", // n° 50
    categorie: "a-trancher",
    motif: "Déplacée sur le Suriname : elle doublait à l'envers la n° 49 du lot 6 (le Canada, deuxième « derrière la Russie »). À garder ou à rendre ?",
  },
  // Lot 50
  {
    question: "d04ad4df-fbf3-477d-a17b-0286df2f8330", // n° 6
    categorie: "a-trancher",
    motif: "Déplacée sur le canon : son énoncé donnait sa réponse (« En contrepoint, comment appelle-t-on… ? »), et deux questions vérifiées s'ouvrent sur « En contrepoint ». À garder ou à rendre ?",
  },
  {
    question: "d05d40aa-2438-489e-ab72-735392166e71", // n° 8
    categorie: "a-trancher",
    motif: "Déplacée sur Margaret Court : elle doublait à l'envers une question vérifiée (3b7962ca…, le record masculin de titres du Grand Chelem → Djokovic). À garder ou à rendre ?",
  },
  {
    question: "d0c860a7-d56f-45bb-ba75-c65f388a78bd", // n° 14
    categorie: "a-trancher",
    motif: "Déplacée sur l'enjambement : l'explication d'une question vérifiée (0f40a3ec…, la mitose) définissait la méiose, sa réponse, mot pour mot. À garder ou à rendre ?",
  },
  {
    question: "d107a343-c6ef-4da0-bc14-232b5e0502f3", // n° 16
    categorie: "a-trancher",
    motif: "Déplacée sur la Coupe du monde féminine : elle doublait à l'envers la n° 4 du lot 26 (le sport où le Brésil compte « cinq victoires en Coupe du monde »). À garder ou à rendre ?",
  },
  {
    question: "d107a343-c6ef-4da0-bc14-232b5e0502f3", // n° 16
    categorie: "date",
    motif: "Quatre titres, record de la Coupe du monde féminine au 15 octobre 2026 ; la prochaine édition se joue en 2027.",
  },
  {
    question: "d18e6825-1fac-46aa-b391-a30399074c0c", // n° 20
    categorie: "a-trancher",
    motif: "Déplacée sur W. H. R. Rivers : elle doublait à l'envers une question vérifiée (0c9dd5e5…, la méthode de Malinowski aux îles Trobriand). À garder ou à rendre ?",
  },
  {
    question: "d1cbf21f-1ee8-455b-999e-100649c49dee", // n° 22
    categorie: "a-trancher",
    motif: "Reprise sur l'effet de vérité illusoire, que décrit vraiment l'énoncé : l'effet de simple exposition est déjà la réponse de deux questions vérifiées. À garder ou à rendre ?",
  },
  {
    question: "d2aa8eec-0770-4a5a-a9df-70c3d1b12bec", // n° 32
    categorie: "a-trancher",
    motif: "Déplacée sur le principe de Fermat en optique : elle doublait à l'envers une question vérifiée (bc006bf4…, le dernier théorème de Fermat, démontré par Wiles). À garder ou à rendre ?",
  },
  {
    question: "d333e6e2-6368-4c1d-9832-255eae17b4b6", // n° 37
    categorie: "date",
    motif: "141 buts, record de la Ligue des champions au 13 octobre 2026 (UEFA, Wikipédia).",
  },
  // Lot 51
  {
    question: "d48cd636-814f-4a52-a183-0d4e1fa34dc0", // n° 4
    categorie: "a-trancher",
    motif: "Déplacée sur la bataille de Castillon : elle doublait exactement la n° 20 du lot 13 (la guerre qui a opposé la France et l'Angleterre de 1337 à 1453). À garder ou à rendre ?",
  },
  {
    question: "d698b4d8-f992-4a85-a92e-f9b47aca2835", // n° 24
    categorie: "a-trancher",
    motif: "Déplacée sur la liaison ionique : elle doublait la n° 21 du lot 52 (db82f854…, la liaison formée par le partage d'électrons), vérifiée depuis. À garder ou à rendre ?",
  },
  {
    question: "d7b1f7fb-d197-458a-8105-5d7112da155a", // n° 40
    categorie: "a-trancher",
    motif: "Déplacée sur la paresse sociale : elle doublait une question vérifiée (81e93ed2…, Tajfel et les groupes minimaux). À garder ou à rendre ?",
  },
  // Lot 52
  {
    question: "d8f78a8d-c7fc-4cc1-8cf8-bc1bce63bd0c", // n° 3
    categorie: "date",
    motif: "17 breaks maximaux officiels, record au 15 octobre 2026 (liste de la WST) ; John Higgins en compte 13.",
  },
  {
    question: "d928a1cf-f3e2-4d41-b114-68cce07ac3a1", // n° 5
    categorie: "date",
    motif: "28 médailles olympiques, record au 18 octobre 2026 ; les prochains Jeux d'été se tiennent en 2028.",
  },
  {
    question: "dad3cfce-db09-41f0-a927-79ca8a1154f5", // n° 15
    categorie: "date",
    motif: "16 titres de champion du monde, record au 18 octobre 2026 ; Luke Littler en compte deux (2025, 2026).",
  },
  {
    question: "dad676ac-d2fd-4609-8309-8ab47c4b4a10", // n° 16
    categorie: "date",
    motif: "Quatre victoires, record partagé au 18 octobre 2026 : la Vuelta 2026 est revenue à Enric Mas, Roglič deuxième.",
  },
  {
    question: "db01315b-ba8c-4cdd-99b1-00a690aa6244", // n° 17
    categorie: "a-trancher",
    motif: "Déplacée sur la vitamine C : l'échelle d'électronégativité est dans l'énoncé d'une question vérifiée (46f9b961…, « 3,98 sur l'échelle de Pauling »). À garder ou à rendre ?",
  },
  {
    question: "dc37498e-89ed-484e-9bcb-52b8ae8726ca", // n° 27
    categorie: "a-trancher",
    motif: "Déplacée sur la chasseresse à skis : l'énoncé donnait la réponse d'une question vérifiée (90fe7e9c…, le dieu de la mer qui épousa Skadi → Njord). À garder ou à rendre ?",
  },
  {
    question: "dd5823aa-f869-4f5c-b159-cb4fe890ad90", // n° 37
    categorie: "a-trancher",
    motif: "Reprise sur l'augmentation : « tenir la mélodie » n'est un terme nulle part, et aucune source n'était citée. À garder ou à rendre ?",
  },
  {
    question: "dd589117-8d57-4d27-a60b-b93aeefbd75d", // n° 38
    categorie: "a-trancher",
    motif: "Déplacée sur le futurisme : l'énoncé nommait Picasso et Braque, réponses de deux questions vérifiées par ce trait même (2aa293f9…, 55cf61e6…). À garder ou à rendre ?",
  },
  {
    question: "dd9b98e2-3d6c-47a2-8565-85cfa8315907", // n° 40
    categorie: "a-trancher",
    motif: "Reprise sur le savant : l'énoncé nommait Thomas Young, et la réponse, « l'expérience des fentes de Young », le répétait. À garder ou à rendre ?",
  },
  {
    question: "ddc4d526-8c82-4b32-a222-ad3be1647c80", // n° 43
    categorie: "a-trancher",
    motif: "Déplacée sur les Oscars de 2010 : l'énoncé était périmé (Endgame a repris le record en octobre 2026) et doublait une question vérifiée (77949daa…). À garder ou à rendre ?",
  },
  {
    question: "de611f48-cf09-4ccc-81d5-5f4fc9351768", // n° 47
    categorie: "a-trancher",
    motif: "Reprise sur « Quake » seul : l'énoncé donnait les réponses de deux questions vérifiées (4fe7654f…, Carmack ; 89f4b53d…, Doom). À garder ou à rendre ?",
  },
  // Lot 53
  {
    question: "deab7705-70f4-4899-bd4e-c5dbe00222e1", // n° 4
    categorie: "a-trancher",
    motif: "Déplacée sur Austerlitz : elle doublait exactement une question vérifiée (ccac99c6…, la bataille de 1815 qui marque la défaite finale de Napoléon Ier). À garder ou à rendre ?",
  },
  {
    question: "df176284-5e27-4d59-9212-c726ab1479a8", // n° 9
    categorie: "a-trancher",
    motif: "Déplacée sur les Quinquatries : l'énoncé reprenait le trait d'une question vérifiée (924a0863…, la déesse grecque de la sagesse et de la guerre stratégique). À garder ou à rendre ?",
  },
  {
    question: "df991bd1-62a6-4790-8d34-e328b1beb6dc", // n° 18
    categorie: "a-trancher",
    motif: "L'énoncé nomme GTA V, réponse de la n° 43 du lot 56 (ee573d7d…, le jeu vendu à plus de 200 millions d'exemplaires), vérifiée depuis : inévitable ici.",
  },
  {
    question: "e01bac20-7260-4748-8765-3498468f3425", // n° 24
    categorie: "a-trancher",
    motif: "Déplacée sur « Les Héritiers » : l'énoncé donnait la réponse d'une question vérifiée (6a559923…, l'habitus). À garder ou à rendre ?",
  },
  {
    question: "e05ea090-81b3-43aa-936c-85628da336db", // n° 25
    categorie: "a-trancher",
    motif: "Déplacée sur l'effet de cadrage : elle doublait exactement une question vérifiée (948aa858…, le biais de disponibilité). À garder ou à rendre ?",
  },
  {
    question: "e15045a4-4d18-443e-bf53-02f37b0ec853", // n° 38
    categorie: "a-trancher",
    motif: "Déplacée sur la Cité interdite : elle doublait exactement une question vérifiée (39acafb0…, la dynastie qui a bâti l'essentiel de la Grande Muraille). À garder ou à rendre ?",
  },
  // Lot 54
  {
    question: "e29b2355-b2bf-4eca-af3d-fc80bdd039ee", // n° 4
    categorie: "date",
    motif: "1985 reste la dernière victoire d'un coureur français au Tour au 18 octobre 2026 (Tour 2026 gagné par Pogačar, site officiel) : à revérifier après chaque Tour.",
  },
  {
    question: "e30b3e52-8900-4e9d-9b3f-17d757a85ea0", // n° 7
    categorie: "a-trancher",
    motif: "Déplacée sur la constante de Faraday : elle doublait exactement une question vérifiée (c8db0127…, la valeur exacte du nombre d'Avogadro). À garder ou à rendre ?",
  },
  {
    question: "e48b34db-7c11-4d79-b6ab-19728e3c79b3", // n° 25
    categorie: "a-trancher",
    motif: "Déplacée sur l'année 1905 : elle doublait en partie une question vérifiée (66224cbf…, qui a formulé la relativité générale → Einstein). À garder ou à rendre ?",
  },
  {
    question: "e4979886-e9cd-468a-b044-7c8dc8f8ef1e", // n° 26
    categorie: "a-trancher",
    motif: "Déplacée sur le Moïse : elle était le doublon inverse d'une question vérifiée (4a947a9f…, qui a sculpté le David → Michel-Ange). À garder ou à rendre ?",
  },
  {
    question: "e4a68c33-6cd0-408d-9a8e-3006f9814526", // n° 27
    categorie: "a-trancher",
    motif: "Déplacée sur Davi Kopenawa : elle était le doublon inverse d'une question vérifiée (61f64901…, l'auteur de l'ethnographie des Yanomami de 1968 → Chagnon). À garder ou à rendre ?",
  },
  {
    question: "e4d59745-091a-42c6-881c-9e58b8ad651e", // n° 29
    categorie: "a-trancher",
    motif: "Déplacée sur le trophée Vince-Lombardi : deux questions vérifiées donnaient le Super Bowl pour finale de la NFL (68b28d50…, 454e7108…). À garder ou à rendre ?",
  },
  {
    question: "e4f82473-57cd-4e7f-944d-c50993f78f35", // n° 31
    categorie: "a-trancher",
    motif: "Déplacée sur les huit titres de Pékin 2008 : l'énoncé nommait Phelps par son record, réponse d'une question vérifiée (d928a1cf…, 28 médailles). À garder ou à rendre ?",
  },
  {
    question: "e4f82473-57cd-4e7f-944d-c50993f78f35", // n° 31
    categorie: "date",
    motif: "Huit titres aux mêmes Jeux, record au 18 octobre 2026 ; les prochains Jeux d'été se tiennent en 2028.",
  },
  {
    question: "e5699f9b-630d-411c-8074-b7411d9ecf50", // n° 34
    categorie: "a-trancher",
    motif: "L'énoncé nomme la Nouvelle Vague, réponse de la n° 25 du lot 58 (f5a5ef11…), vérifiée depuis : inévitable ici.",
  },
  {
    question: "e6fa09b1-a425-423e-ab42-148b396c94ec", // n° 50
    categorie: "a-trancher",
    motif: "Déplacée sur Hernani : elle doublait presque une question vérifiée (82c7c01a…, le mouvement des sentiments et de l'imagination → le romantisme). À garder ou à rendre ?",
  },
  // Lot 55
  {
    question: "e7ecbe36-52b6-406f-83c9-d426e2f765df", // n° 11
    categorie: "a-trancher",
    motif: "Déplacée sur Chopard : une quinzaine de questions vérifiées nommaient la Palme d'or avec son trait (c869609d…, 383fa8cb…, 66e57de8…). À garder ou à rendre ?",
  },
  {
    question: "e8536306-001e-4325-93a7-bc383d74f22b", // n° 14
    categorie: "a-trancher",
    motif: "L'énoncé nomme Silent Hill, réponse d'une question vérifiée (3a134e82…, la saga d'horreur japonaise débutée en 1999) : inévitable ici.",
  },
  {
    question: "e8d4d927-7484-4486-8201-9dfb964e395f", // n° 20
    categorie: "a-trancher",
    motif: "Déplacée sur l'expérience du petit monde : elle était le doublon inverse d'une question vérifiée (d6fc8ef9…, le psychologue de l'expérience d'obéissance → Milgram). À garder ou à rendre ?",
  },
  {
    question: "e8f10bbd-e201-4068-8a0b-2235d7b71799", // n° 21
    categorie: "a-trancher",
    motif: "Déplacée sur « Les techniques du corps » : elle était le doublon inverse d'une question vérifiée (02c2ab1a…, l'anthropologue du don et du contre-don → Mauss). À garder ou à rendre ?",
  },
  {
    question: "e931942b-5066-4512-b5fd-b3c1e48a1ea9", // n° 26
    categorie: "a-trancher",
    motif: "Déplacée sur Crick et le dogme central : une question vérifiée (10086f9e…, la double hélice « décrite par Watson et Crick ») donnait la réponse, dite britannique à tort. À garder ou à rendre ?",
  },
  {
    question: "e9ad8f88-47f8-48d3-b611-30ef6168e93b", // n° 30
    categorie: "a-trancher",
    motif: "Déplacée sur la Troisième Vague : elle était le doublon inverse d'une question vérifiée (7197e070…, l'expérience carcérale de Stanford → Zimbardo). À garder ou à rendre ?",
  },
  {
    question: "e9cfd025-777b-4e5e-ad19-d4fe971d6edf", // n° 32
    categorie: "date",
    motif: "15 médailles, record des Jeux d'hiver au 18 octobre 2026 : Klæbo en compte 13 après Milan-Cortina 2026 (NBC, 23 février 2026). À revérifier après 2030.",
  },
  {
    question: "e9fd4740-a9fe-44bb-9b45-0791c44f87ce", // n° 35
    categorie: "a-trancher",
    motif: "« Ragnarök » figure dans les énoncés de deux questions vérifiées (2135a557…, Fenrir ; n° 37 du lot 59, fa57ad84…, Surtr) : inévitable ici.",
  },
  {
    question: "ea40ede5-5f87-4e46-8386-94cd2ee467c0", // n° 39
    categorie: "a-trancher",
    motif: "Déplacée sur le journal de terrain de Malinowski : l'énoncé donnait la réponse d'une question vérifiée avec son trait (a79a85c4…, l'observation participante). À garder ou à rendre ?",
  },
  {
    question: "eac3c78e-40de-4347-84b8-1e6fb32bc87c", // n° 48
    categorie: "a-trancher",
    motif: "L'énoncé nomme la série Grand Theft Auto, réponse de la n° 43 du lot 56 (ee573d7d…, GTA V), vérifiée depuis : inévitable ici.",
  },
  // Lot 56
  {
    question: "ebc2e21e-9fb0-4de5-b3ca-8cc52e0f2844", // n° 6
    categorie: "date",
    motif: "Record de victoires en Grand Prix au 19 octobre 2026 : 106 pour Hamilton, la dernière en juin 2026 ; saison en cours, total à revérifier.",
  },
  {
    question: "ec5db5c3-04ab-405c-9f30-e4b449afd5ee", // n° 13
    categorie: "a-trancher",
    motif: "Déplacée sur Tristes Tropiques : l'énoncé reprenait les traits de trois questions vérifiées sur Lévi-Strauss (11e33ad0…, 849fdd6b…, 4121a643…). À garder ou à rendre ?",
  },
  {
    question: "ec8684d9-456e-425e-a096-452ea0b3e325", // n° 17
    categorie: "a-trancher",
    motif: "Déplacée sur le muon : elle doublait une question vérifiée (a7aad8de…, la particule sans charge du noyau → le neutron). Sa fiche reste typée cg-chimie. À garder ou à rendre ?",
  },
  {
    question: "ecf21f6d-5cea-442a-a71d-8281b8875b15", // n° 26
    categorie: "date",
    motif: "Murakami toujours sans le Nobel au 19 octobre 2026 (prix 2026 à Anne Carson) : « favori » à revérifier chaque octobre.",
  },
  {
    question: "ecf87aeb-a396-4293-91f3-07646b8cb6ea", // n° 27
    categorie: "a-trancher",
    motif: "Reformulée sur le chercheur : la question sur le « double ingrédient » du parcours de vie était confuse, et sa réponse inexacte. À garder ou à rendre ?",
  },
  {
    question: "ecfb353a-1ead-449f-a089-765fb4b5cb07", // n° 28
    categorie: "a-trancher",
    motif: "Déplacée sur le New Deal : elle était le doublon inverse d'une question vérifiée (df067910…, le krach du « jeudi noir »). À garder ou à rendre ?",
  },
  {
    question: "ee573d7d-cd68-4986-a81c-1f37b7efbb57", // n° 43
    categorie: "date",
    motif: "Plus de 200 millions d'exemplaires : 230 millions fin juin 2026 selon Take-Two (rapport du 7 août 2026). À revérifier.",
  },
  {
    question: "ee9ca0b2-0834-4989-913c-d75b193a600d", // n° 46
    categorie: "date",
    motif: "Gretzky garde les records de points et de passes au 19 octobre 2026 ; Ovetchkine lui a pris celui des buts le 6 avril 2025.",
  },
  {
    question: "eebfaa85-6c89-418e-9668-24284832bc11", // n° 47
    categorie: "date",
    motif: "Le Danyang-Kunshan reste le plus long pont du monde au 19 octobre 2026 (Guinness). À revérifier.",
  },
  // Lot 57
  {
    question: "eeda8c33-3afa-4df9-a1fb-f32965783282", // n° 2
    categorie: "a-trancher",
    motif: "Déplacée sur le Stromboli : elle et une question vérifiée (dcbbe0a8…, l'île de l'Etna) se nommaient l'une l'autre. À garder ou à rendre ?",
  },
  {
    question: "ef06e3a5-c07b-4778-ad06-add0607cccc0", // n° 5
    categorie: "date",
    motif: "Record du monde du javelot (98,48 m, 1996) toujours debout au 19 octobre 2026, selon la liste de World Athletics. À revérifier.",
  },
  {
    question: "f022bf4c-7cf5-418c-bd44-a3938b6591d6", // n° 17
    categorie: "a-trancher",
    motif: "Déplacée sur Sekiro : deux questions vérifiées nommaient déjà FromSoftware (2d2e60b2…, 37adabd3…), et l'énoncé nommait Dark Souls et Elden Ring, réponses vérifiées. À garder ou à rendre ?",
  },
  {
    question: "f228371e-8413-419d-a607-edb07559371c", // n° 35
    categorie: "a-trancher",
    motif: "Déplacée sur Sagittarius A* : elle doublait presque une question vérifiée (4028deab…, le trou noir supermassif de M87). À garder ou à rendre ?",
  },
  {
    question: "f23ae72c-23c1-4bcb-ab10-dd44711d4eab", // n° 37
    categorie: "date",
    motif: "428 semaines au 19 octobre 2026 ; Djokovic n'est plus n° 1 depuis juin 2024. À revérifier s'il le redevient.",
  },
  {
    question: "f27fe6f0-cc8e-4380-83d7-142412723cc0", // n° 43
    categorie: "date",
    motif: "Tao reste le plus jeune médaillé d'or des Olympiades internationales au 19 octobre 2026. À revérifier.",
  },
  {
    question: "f28be0a5-8d11-4784-9851-af45f466c1bc", // n° 44
    categorie: "date",
    motif: "Environ 30 millions au 30 juin 2026, Iceborne Master Edition comprise (Capcom) ; le chiffre monte à chaque trimestre. À revérifier.",
  },
  // Lot 58
  {
    question: "f31f095b-aaba-49f0-8946-89f71fb02e82", // n° 1
    categorie: "a-trancher",
    motif: "La réponse d'une question vérifiée (dce0c034…, l'équation de la photosynthèse) affiche la formule du glucose : qui l'a lue la retrouve ici. Garder les deux ?",
  },
  {
    question: "f485af39-31ab-4c9d-94ed-362712b70d65", // n° 14
    categorie: "a-trancher",
    motif: "Déplacée sur le surnom « Gaben » : l'énoncé nommait Valve, Steam et Half-Life, réponses de questions vérifiées (b2675bfe…, c2dbc5da…). À garder ou à rendre ?",
  },
  {
    question: "f495f66c-5541-4131-8074-ea55738ae67f", // n° 15
    categorie: "a-trancher",
    motif: "Déplacée sur l'effet Pigou : elle doublait une question vérifiée (16859dfc…, Pigou et la taxe sur les externalités). À garder ou à rendre ?",
  },
  {
    question: "f54a47f3-7dbb-4b61-b51f-5f272584303b", // n° 19
    categorie: "a-trancher",
    motif: "Déplacée sur le portrait d'Innocent X : l'énoncé nommait « Les Ménines », réponse de la question image vérifiée 8dba156d…. À garder ou à rendre ?",
  },
  {
    question: "f5a6be21-d9e1-49ea-92e1-70be86a28e17", // n° 26
    categorie: "date",
    motif: "Environ 34 millions sur Switch au 30 juin 2026 (34,06 selon Nintendo) ; le chiffre monte à chaque trimestre. À revérifier.",
  },
  {
    question: "f6758c05-511c-4f1b-8201-b5baf5156472", // n° 38
    categorie: "a-trancher",
    motif: "Redevenu mont McKinley au niveau fédéral en janvier 2025, l'Alaska gardant Denali ; « McKinley » est accepté en saisie libre. Garder « Le Denali » comme réponse ?",
  },
  // Lot 59
  {
    question: "f8c29ad7-bc27-4a07-bfb1-eddbb2d72978", // n° 15
    categorie: "date",
    motif: "Le 10 s 49 de 1988 reste le record du monde au 19 octobre 2026 (liste de World Athletics de septembre 2026). À revérifier.",
  },
  {
    question: "f948aca3-fda4-4a4e-ab4b-ab40cc385aff", // n° 23
    categorie: "a-trancher",
    motif: "Déplacée sur le Nobel 1904 de Pavlov : elle doublait une question vérifiée (5ed8f272…, les chiens qui salivent au signal). À garder ou à rendre ?",
  },
  {
    question: "f94a0944-3c15-4e4d-bd14-a1aca830eef0", // n° 24
    categorie: "a-trancher",
    motif: "Déplacée sur la tonique : elle était le doublon inverse d'une question vérifiée (cb73348e…, l'analyse harmonique). À garder ou à rendre ?",
  },
  {
    question: "f99b48bd-831d-435b-8326-5260893ea9e0", // n° 27
    categorie: "a-trancher",
    motif: "Déplacée sur la radiographie de la main d'Anna Bertha Röntgen : elle doublait une question vérifiée (20846f67…, Röntgen et les rayons X). À garder ou à rendre ?",
  },
  {
    question: "fa18164a-9ee6-40a2-847e-851a9daa71e5", // n° 34
    categorie: "a-trancher",
    motif: "Déplacée sur l'« atome primitif » de Lemaître (1931) : l'énoncé nommait et décrivait la loi de Hubble, réponse d'une question vérifiée (2d3df025…). À garder ou à rendre ?",
  },
  {
    question: "fbcb304e-8302-4cfb-a3d3-924caab71b92", // n° 43
    categorie: "a-trancher",
    motif: "Déplacée sur Pie VII, pape du sacre : elle doublait une question vérifiée (daa88793…, le premier empereur des Français). À garder ou à rendre ?",
  },
  {
    question: "fc35d4ac-da84-4c8f-9b43-8e39237bfaee", // n° 46
    categorie: "a-trancher",
    motif: "Déplacée sur les isobares : elle était le doublon inverse de deux questions vérifiées sur les isotopes (11e755c0…, 208a8a78…). À garder ou à rendre ?",
  },
  {
    question: "fc415d53-0d5c-4efa-b6f0-6f94bfb2f8fa", // n° 47
    categorie: "a-trancher",
    motif: "Reformulée sur « Bilbo le Hobbit » : l'énoncé nommait « Le Seigneur des Anneaux », réponse d'une question vérifiée (c69c3b9e…). À garder ou à rendre ?",
  },
  // Lot 60
  {
    question: "fd292562-73e7-4714-8163-f2102ccc11c6", // n° 11
    categorie: "a-trancher",
    motif: "Déplacée sur la Grande Oxydation : son trait (produit par la photosynthèse) était celui d'une question vérifiée (1cd32395…). À garder ou à rendre ?",
  },
  {
    question: "fda12bfe-c38b-4bb9-bfa3-ac7d7afe6ed5", // n° 17
    categorie: "a-trancher",
    motif: "Déplacée sur Bucéphale : elle doublait une question vérifiée (efb09e14…, le roi de Macédoine qui conquit un empire jusqu'à l'Inde). À garder ou à rendre ?",
  },
  {
    question: "fdadf248-25cb-4cbe-93d6-2ffc05ed2167", // n° 18
    categorie: "a-trancher",
    motif: "Déplacée sur le traité des Pyrénées : elle doublait une question vérifiée (244e4dee…, la paix de Westphalie). À garder ou à rendre ?",
  },
  {
    question: "fdb276ea-2c45-4929-81e4-e7ff14052e78", // n° 19
    categorie: "date",
    motif: "Environ 50 millions sur Switch au 30 juin 2026 (50,29 selon Nintendo) ; le chiffre monte à chaque trimestre. À revérifier.",
  },
  {
    question: "fe9ff3c7-90be-4c69-a6cf-b7e3c140b52f", // n° 23
    categorie: "a-trancher",
    motif: "Déplacée sur le pays enclavé le plus peuplé : son trait était celui d'une question vérifiée (1e95ff20…, Ménélik II à Adoua), et le Liberia la rendait discutable. À garder ou à rendre ?",
  },
  {
    question: "ff0ee031-1def-4df8-9d01-ec001acd9a8c", // n° 28
    categorie: "a-trancher",
    motif: "Déplacée sur le condensat de Bose-Einstein : elle doublait une question vérifiée (5eced887…). Le nom contient « Bose », réponse de b4cfd42f…. À garder ou à rendre ?",
  },
  {
    question: "ff1b23b4-0749-4b19-a12a-ec62428f6590", // n° 29
    categorie: "a-trancher",
    motif: "Déplacée sur la vitamine K : elle doublait une question vérifiée (18ee891f…, la vitamine D produite au soleil). À garder ou à rendre ?",
  },
  {
    question: "ffad7b9e-3fc7-4b25-bb42-e96520c4541b", // n° 38
    categorie: "a-trancher",
    motif: "Déplacée sur la captivité de Cervantès à Alger : elle était le doublon inverse d'une question vérifiée (eb1b5a6f…, Don Quichotte). À garder ou à rendre ?",
  },
];

/** Le filtre du Corpus : toutes les questions pas sûres, ou une seule catégorie. */
export const FILTRES_DE_DOUTE = ["pas-sures", ...CATEGORIES_DE_DOUTE] as const;
export type FiltreDeDoute = (typeof FILTRES_DE_DOUTE)[number];

export const FILTRE_DE_DOUTE_LABELS: Record<FiltreDeDoute, string> = {
  "pas-sures": "pas sûres",
  "a-trancher": "à trancher",
  date: "datées",
};

/** Un filtre inconnu ne filtre rien, plutôt que de vider la liste. */
export function filtreDeDouteDemande(valeur: string | null | undefined): FiltreDeDoute | null {
  return FILTRES_DE_DOUTE.includes(valeur as FiltreDeDoute) ? (valeur as FiltreDeDoute) : null;
}

/** Les questions que vise le filtre, chacune une fois, même avec deux doutes. */
export function questionsEnDoute(filtre: FiltreDeDoute, doutes: readonly Doute[] = DOUTES): string[] {
  return [...new Set(doutes.filter((d) => filtre === "pas-sures" || d.categorie === filtre).map((d) => d.question))];
}

/** Les doutes d'une question, dans l'ordre de la liste. */
export function doutesDe(id: string, doutes: readonly Doute[] = DOUTES): Doute[] {
  return doutes.filter((d) => d.question === id);
}

/**
 * Où relire une question dans les rapports : son lot, et son numéro dans le
 * rapport — l'ordre de la liste du lot, celui de l'onglet « Les 50 questions ».
 */
export function placeDansSonLot(id: string): { lot: string; n: number } | null {
  for (const lot of LOTS) {
    const i = lot.questions.indexOf(id);
    if (i >= 0) return { lot: lot.label, n: i + 1 };
  }
  return null;
}
