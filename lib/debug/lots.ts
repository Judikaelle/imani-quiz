/**
 * Les lots de vérification : les questions reprises ensemble, sur pièces.
 *
 * Un lot est une passe faite hors du jeu — chaque question confrontée à
 * Wikipédia, et à une seconde source pour tout fait daté ou chiffré, puis
 * dotée d'une astuce et d'un niveau — et écrite dans la base de Hyphe par un
 * script. La base ne dit pas de quel lot vient une question : la note de
 * vérification dit ce que la source affirme, pas quand ni avec quoi on l'a
 * relue. La liste vit donc ici, pour que Debug › Corpus retrouve un lot
 * entier et qu'on le relise.
 *
 * Un lot ne se modifie plus une fois écrit : le suivant s'ajoute à la liste.
 */
export interface LotDeVerification {
  id: string;
  /** Ce que le filtre affiche. */
  label: string;
  /** Le jour où le lot a été écrit dans la base. */
  date: string;
  questions: readonly string[];
}

export const LOTS: readonly LotDeVerification[] = [
  {
    // Le 5 octobre 2026 : la question de Canberra, sa voisine sur Sydney, puis
    // les 48 premières questions de culture générale « à vérifier », dans
    // l'ordre de la file de Hyphe (identifiant croissant). Le lot 2 reprend
    // après la dernière.
    id: "lot-1",
    label: "Lot 1",
    date: "2026-10-05",
    questions: [
      "149f856a-5d40-461a-a73c-3f74e45c38bf",
      "e738beb6-bd2f-4770-8079-24ebd749dc2e",
      "00180561-bf38-48d7-9405-55a135dbb6db",
      "0028d695-6238-48ab-937d-1cfe2db106cc",
      "005b2d30-4da0-432f-9eb4-6fe7a22947de",
      "0089abf1-2116-4381-a648-ad71c5b3c951",
      "01213add-5469-4ada-9668-7c0f7c8892c4",
      "01352413-c38c-4c43-a062-11fa782d0add",
      "01609fd2-f260-4919-836f-62e4daaf1727",
      "016641f9-f640-4f95-85c5-97683c215ff9",
      "016eced8-c472-4cc4-9fad-0ad6f61b767a",
      "018716f8-1d45-40e0-8fa4-ec286f54f410",
      "01b46c01-3b79-4934-824c-0fe5b7026355",
      "01b7f39b-4e4a-4702-9a0f-1b8834901fb0",
      "01bd2159-6061-4ffa-b1d4-4ba6c770d95c",
      "020074a1-5dea-4b80-84b9-0511d7ce943b",
      "020685be-bb40-4fa3-81d4-de893978f9e6",
      "02209ef7-ebcc-4a74-b158-58c0c570e724",
      "0235edf3-5624-453f-ac5b-92236ac3117c",
      "0266379f-be3b-4dc6-9844-1c7e9cd38528",
      "0276061b-6c43-4f96-a6ae-18c75a358d1f",
      "0287d7b9-cd73-4140-ad0f-a3e578057ad7",
      "02983e4e-9927-42ff-a459-375b84da9ef0",
      "029bf5c2-4a6e-4c8a-82ee-fda2d589b109",
      "029cb000-f3f3-4bfd-872f-2f39edc1787e",
      "02afa7fb-21b7-4220-9171-ad08d5280dc4",
      "02c0abb2-f824-4c9b-a002-64e6ee3d5951",
      "02c2ab1a-22d6-41bd-9483-66fff059f32d",
      "02c64c44-c6c6-4db3-b95b-16a969664011",
      "02c7fb77-fe73-4a45-8ea2-b18f4434a290",
      "02d767af-29e9-4e09-bc25-de75922d41a2",
      "02e7773a-2d0f-4915-927e-cc26123fd0f3",
      "02f206c2-7028-46b0-b3e6-3231d2e25c77",
      "0308ab3f-4e1b-45ff-b602-b03dfd4a6de9",
      "031018b7-7dec-4c72-85e0-b5cdc3a3e399",
      "03215096-c93e-4f4d-8e9b-bd58180d0f3f",
      "0321db49-dcce-4589-9972-c06c8afcdfab",
      "0323d09e-6fe3-4864-b83e-f66832edf863",
      "03289d99-caad-4f81-ba67-ed27f30d6e4f",
      "0335d567-043f-49c0-91bf-a0029cd385be",
      "03993bf4-33e7-4a69-9252-c2bb5494ac46",
      "03afad28-e54a-44de-ab18-232409fcb3f9",
      "03b5da06-9adf-47c6-839c-79e0f8dd2b73",
      "03c78e53-55fd-4bce-bc39-e8d510f58179",
      "03e66206-e23f-4845-b49c-94ad67f0260a",
      "03f280aa-3d3a-40e6-917a-978a590415f9",
      "03f53d2c-96ab-48c0-af86-13ebba43ea17",
      "0441cf8b-3597-4ee2-b054-a3f2ed3b6234",
      "044d1cdc-adf5-47b8-9984-1932ae11e13a",
      "045b0c7e-54a8-41b4-a508-39ccfd8378a8",
    ],
  },
  {
    // Le 5 octobre 2026 aussi : les 50 questions de culture générale « à
    // vérifier » qui suivaient le lot 1 dans la file de Hyphe, toujours par
    // identifiant croissant.
    id: "lot-2",
    label: "Lot 2",
    date: "2026-10-05",
    questions: [
      "0466dbcc-23c4-4401-b8f3-1311846daaf0",
      "046999d7-8d3e-4ec7-a61c-c1762e73b917",
      "046acda3-83d4-4b15-b965-8faa5ae0c481",
      "04a24f8c-3eb0-4063-95d9-c923170a6ee6",
      "05107207-1ebc-4717-8d83-68499ab1115d",
      "05770092-4e40-49af-8d95-a4372571be9d",
      "05a3195c-4a81-46fd-88e9-2c734bf88bef",
      "05a4d3bb-da87-4887-b45d-14349a14da64",
      "05ab3756-2966-4171-8738-4b6ecd348079",
      "05c2ea15-aec3-4f4c-80ff-f5c1224762e1",
      "05ee184d-a5c6-4774-bb67-670b445db8d4",
      "05f3b7c1-fb1a-4420-a6a6-6ba0b9b23334",
      "0611625b-a1bc-4089-975b-9adb293f98ac",
      "061c7fc6-bd2a-4931-b238-036f40d7cc11",
      "062e656e-e6a2-4bf6-a829-e31f23f9526f",
      "06589c19-3022-4f1d-837b-284ba936d8ef",
      "065f13f6-1492-4f5c-9506-98c63e462ea5",
      "06655f77-c624-4a80-a740-b6c0703c2138",
      "066735cc-cc85-484a-9ec8-fe5971ba3f1f",
      "0688f1cd-f14a-430c-a474-b4a0d8015a2f",
      "068f51df-c18e-43ba-b84e-de94bc79df3d",
      "06915977-8fca-417d-a4f5-9afe60bc584c",
      "06b2d698-11da-4cf3-984f-4eb021d539cc",
      "06dcb256-c816-49b6-b2d6-5cf3ebe7c594",
      "07170d62-5662-41fb-8758-f0d757027ace",
      "074c58fa-275d-4aaf-b9f9-cb55fa867536",
      "0783095e-b96f-4d4e-8122-f8df68dd58fb",
      "0790f8e6-8b1a-4a95-817d-ff1c149fe3da",
      "07949343-883e-4a1e-9d94-69cc8eeb935c",
      "07b0adaa-c82a-4fae-8d67-d0de08cce833",
      "07c2ab2c-d16b-46ec-974e-ea3489e29fa1",
      "07dcd366-ead9-4ba1-870a-514ef525203e",
      "07ef5cd3-1f9f-44a1-b891-cc0c120562b5",
      "0802d130-aca3-4759-bfff-b7d17fe38c36",
      "0827a0a8-7e89-4848-a65b-b63abb01531e",
      "082b1cc6-7ab3-4e6b-ac8d-35fc7c9a9ae7",
      "0844eb13-b7d9-4936-b05a-60f5baa66303",
      "08c2c7d0-a42b-4bad-b6cb-46a96f9626e2",
      "08e3c491-793d-4edb-9db7-e5496e4f4ca1",
      "08f1b405-3ec9-40e7-8de0-2db1ad6b612c",
      "0907f383-8435-4161-a0e7-244dfad7ba3a",
      "090cb023-714a-48e9-b787-32e4724412c9",
      "0925e8a7-ebba-44f4-a73c-d3b6f10e3dcb",
      "09572de7-0c9b-4073-b3eb-5878b8ebd762",
      "09661e3e-4472-4955-af32-027f125077a0",
      "096aecd4-7476-4081-ae0e-66f73b7c46f4",
      "096e4df3-b467-4993-97be-b1358d9bc55b",
      "0980035d-ff98-4e1d-a9ad-f710e3347765",
      "098824a0-4fa9-46aa-9f6f-b8db6db664ba",
      "09899647-7b3b-43c5-9029-30f4a405d7a6",
    ],
  },
];

/** Le lot que demande l'adresse, s'il existe. */
export function lotDemande(id: string | null | undefined): LotDeVerification | null {
  return LOTS.find((l) => l.id === id) ?? null;
}
