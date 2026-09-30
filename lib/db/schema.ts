import { sql } from "drizzle-orm";
import { CHRONO_ACTUEL } from "@/lib/duel/chrono";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const document = sqliteTable("document", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  title: text("title").notNull().default(""),
  slug: text("slug").notNull().unique(),
  // ProseMirror JSON document — the editing authority.
  contentJson: text("content_json", { mode: "json" }).notNull(),
  // Denormalized plain text, kept in sync on save, feeds document_fts.
  contentText: text("content_text").notNull().default(""),
  // Wikipedia-style summary box (portrait + label/value rows) shown beside
  // the article — optional, populated mainly for personne/ouvrage fiches.
  infobox: text("infobox", { mode: "json" }).$type<{
    image?: string;
    fields: { label: string; value: string }[];
  } | null>(),
  // Denormalized "label value" pairs from `infobox.fields`, kept in sync on
  // save, feeds document_fts — lets search match "Nolan" against a film
  // whose infobox has Réalisateur: Christopher Nolan even though that name
  // never appears in the body prose.
  infoboxText: text("infobox_text").notNull().default(""),
  // "Essentiel" reading mode — a handful of 2-3 line points (one per
  // theme/section), authored by hand alongside the full content (no
  // runtime AI in this app, same reasoning as quiz_question.mnemonic).
  // Optional: older fiches simply have none yet, and the "Essentiel/Complet"
  // toggle only appears when this is non-empty.
  essentials: text("essentials", { mode: "json" }).$type<{ label: string; text: string }[] | null>(),
  status: text("status", { enum: ["active", "archived", "trashed"] })
    .notNull()
    .default("active"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const entityType = sqliteTable("entity_type", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  slug: text("slug").notNull().unique(), // 'concept', 'mot-anglais', 'projet'
  name: text("name").notNull(),
  color: text("color"),
});

export const documentType = sqliteTable(
  "document_type",
  {
    documentId: text("document_id")
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    typeId: text("type_id")
      .notNull()
      .references(() => entityType.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("document_type_pk").on(t.documentId, t.typeId),
    // The composite PK index above only serves lookups by documentId (or
    // documentId+typeId) — typeId alone, the far more common direction
    // ("every document with type X", used by nearly every tag/theme filter
    // in the app), fell back to a full scan of `document` for each request.
    // Measured directly against production: this took a "select documents
    // with type X" query from 344-880ms down to ~20ms.
    index("document_type_type_id").on(t.typeId),
  ],
);

export const block = sqliteTable(
  "block",
  {
    id: text("id").primaryKey(), // stable id generated in the editor
    documentId: text("document_id")
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull().default(""),
    checksum: text("checksum").notNull(),
  },
  (t) => [index("block_doc_position").on(t.documentId, t.position)],
);

export const link = sqliteTable(
  "link",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    sourceDocId: text("source_doc_id")
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    sourceBlockId: text("source_block_id").references(() => block.id, {
      onDelete: "set null",
    }),
    targetDocId: text("target_doc_id")
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    kind: text("kind", {
      enum: [
        "reference",
        "defines",
        "example_of",
        "contradicts",
        "supports",
        "prerequisite_of",
        "traduction",
      ],
    })
      .notNull()
      .default("reference"),
    origin: text("origin", { enum: ["human", "ai"] })
      .notNull()
      .default("human"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("link_target").on(t.targetDocId),
    index("link_source").on(t.sourceDocId),
  ],
);

export const card = sqliteTable("card", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  documentId: text("document_id")
    .notNull()
    .references(() => document.id, { onDelete: "cascade" }),
  blockId: text("block_id").references(() => block.id, {
    onDelete: "set null",
  }),
  // Set only for a card born from promoteQuestionToCard (lib/quiz/queries.ts)
  // — distinguishes a chronically-missed quiz question's card from an
  // ordinary Apprentissage word/rule card, which otherwise share this same
  // table and have no other reliable way to tell them apart.
  sourceQuestionId: text("source_question_id").references(() => quizQuestion.id, {
    onDelete: "set null",
  }),
  front: text("front").notNull(),
  back: text("back").notNull(),
  state: text("state", {
    enum: ["new", "learning", "review", "relearning"],
  })
    .notNull()
    .default("new"),
  due: integer("due", { mode: "timestamp" }),
  stability: real("stability"),
  difficulty: real("difficulty"),
  reps: integer("reps").notNull().default(0),
  lapses: integer("lapses").notNull().default(0),
  // ts-fsrs's Card.learning_steps/scheduled_days — needed to resume
  // scheduling correctly for cards mid-(re)learning, not just cosmetic.
  learningSteps: integer("learning_steps").notNull().default(0),
  scheduledDays: real("scheduled_days").notNull().default(0),
  lastReview: integer("last_review", { mode: "timestamp" }),
});

export const reviewLog = sqliteTable("review_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  cardId: text("card_id")
    .notNull()
    .references(() => card.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  state: text("state").notNull(),
  stability: real("stability"),
  difficulty: real("difficulty"),
  reviewedAt: integer("reviewed_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const quizQuestion = sqliteTable(
  "quiz_question",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    documentId: text("document_id")
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    mode: text("mode", { enum: ["qcm", "libre"] }).notNull(),
    question: text("question").notNull(),
    // Optional illustration shown above the question (a country flag, a
    // painting...) — a local /uploads/ path, same convention as infobox.image.
    image: text("image"),
    // qcm: 4 options (including the correct one, order fixed at creation); libre: null.
    choices: text("choices", { mode: "json" }).$type<string[] | null>(),
    answer: text("answer").notNull(),
    // qcm only — maps each WRONG choice's exact text to a short note on why
    // it's wrong specifically (not just "the answer is X"). Optional and
    // sparse: only authored for newer questions, nullable so older ones
    // degrade gracefully to the plain `explanation` on a wrong answer.
    choiceNotes: text("choice_notes", { mode: "json" }).$type<Record<string, string> | null>(),
    // libre only — alternate valid forms of the answer ("3" for "trois"),
    // authored deliberately rather than guessed via numeral/word conversion.
    acceptedAnswers: text("accepted_answers", { mode: "json" }).$type<string[] | null>(),
    // Shown after every reveal, right or wrong — a sentence or two of
    // context, not just pass/fail.
    explanation: text("explanation"),
    // Optional memory aid (wordplay, image, acronym...) — authored ahead of
    // time like everything else here, never generated at request time (no
    // AI embedded in the running app). Surfaced especially when replaying
    // mistakes, where the goal is retention, not just re-testing.
    mnemonic: text("mnemonic"),
    // Whether the claim in question+answer has been re-checked against its
    // cited source (not just that the source link resolves — that only
    // proves the URL is alive, not that the fact is accurate). "flagged"
    // means the check found a discrepancy — see factCheckNote.
    factCheck: text("fact_check", { enum: ["unverified", "verified", "flagged"] })
      .notNull()
      .default("unverified"),
    // Only meaningful when factCheck = "flagged" — what the source actually
    // says, for human review on the Vérification page.
    factCheckNote: text("fact_check_note"),
    // A question missed often enough (see CHRONIC_MISS_THRESHOLD in
    // lib/quiz/queries.ts) can be turned into its own FSRS card for
    // individualized spaced repetition, on top of staying in the normal
    // quiz rotation — this just guards against re-offering that promotion
    // once it's been done.
    promotedToCard: integer("promoted_to_card", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("quiz_question_document").on(t.documentId),
    // listFlaggedQuestions() filters on this directly — was a full scan of
    // all ~2800 questions (~400-950ms), same class of issue as
    // document_type_type_id above.
    index("quiz_question_fact_check").on(t.factCheck),
  ],
);

// A completed round (10 questions) — `theme` is the entity_type slug filter
// used, or null for "Tout". Written once at the end of the round so an
// abandoned mid-session never shows up as a phantom low score.
export const quizSession = sqliteTable("quiz_session", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  theme: text("theme"),
  score: integer("score").notNull(),
  total: integer("total").notNull(),
  completedAt: integer("completed_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const quizAttempt = sqliteTable(
  "quiz_attempt",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sessionId: text("session_id")
      .notNull()
      .references(() => quizSession.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => quizQuestion.id, { onDelete: "cascade" }),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    // Certainty-Based Marking (optional — many answers predate this field,
    // and a player can still skip picking one on any given question): lets
    // mastery stats eventually distinguish a confidently-correct answer from
    // a lucky guess, and a confidently-wrong one (worth flagging harder than
    // a hesitant miss) from ordinary uncertainty.
    confidence: text("confidence", { enum: ["low", "unsure", "medium", "high", "certain"] }),
    answeredAt: integer("answered_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("quiz_attempt_question").on(t.questionId), index("quiz_attempt_session").on(t.sessionId)],
);

// Live state for a 1v1 quiz duel — deliberately separate from
// quizSession/quizAttempt, which stay untouched: each player's own personal
// history is written normally (via the existing submitSession) once the
// duel ends, using their own DB. These two tables only ever live in one
// arbiter database (Pierre's, hardcoded in lib/duel/queries.ts) regardless
// of which of the two accounts is host or guest — there is no shared
// database between the two users, so a duel needs a single source of truth
// for its live-synced state, and the shared question data (culture-générale
// only, see matchesTheme in lib/quiz/queries.ts) already lives there too.
export const duelSession = sqliteTable(
  "duel_session",
  {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  code: text("code").notNull().unique(),
  hostUsername: text("host_username").notNull(),
  guestUsername: text("guest_username"),
  // Set when this session is one round of a Best of X match rather than a
  // standalone "partie rapide" — both null for every duel created before
  // this column existed, and for every duel the legacy code in
  // knowledge-base still creates. See lib/duel/match.ts.
  matchId: text("match_id").references(() => duelMatch.id, { onDelete: "cascade" }),
  matchRound: integer("match_round"),
  // Fixed at creation, same for both players — never the per-user weighted
  // selection getSessionQuestions does, which would make the duel unfair.
  questionIds: text("question_ids", { mode: "json" }).notNull().$type<string[]>(),
  // Chosen by the host at creation — see lib/duel/queries.ts's createDuel.
  mode: text("mode", { enum: ["qcm", "libre"] }).notNull().default("qcm"),
  timerSeconds: integer("timer_seconds").notNull().default(15),
  /**
   * La version du chrono de cette partie — voir `questionTimerSeconds`.
   * Nulle sur toutes celles d'avant le 30 septembre 2026, qui se sont jouées —
   * et se relisent — au chrono étiré. Posée par drizzle sur chaque nouvelle
   * partie, et PAS par la base : un DEFAULT SQL l'aurait écrite aussi sur les
   * anciennes, dont les scores auraient changé du jour au lendemain.
   */
  chronoVersion: integer("chrono_version").$defaultFn(() => CHRONO_ACTUEL),
  // null = every cg-* subject mixed ("culture-generale" aggregate, see
  // matchesTheme in lib/quiz/queries.ts) — same convention as quizSession.theme.
  theme: text("theme"),
  status: text("status", { enum: ["waiting", "playing", "finished", "abandoned"] })
    .notNull()
    .default("waiting"),
  currentIndex: integer("current_index").notNull().default(0),
  // Server-authoritative clock for the current question's countdown — both
  // clients compute remaining time from this via polling instead of running
  // their own independent timers, which would drift apart.
  questionStartedAt: integer("question_started_at", { mode: "timestamp" }),
  hostReady: integer("host_ready", { mode: "boolean" }).notNull().default(false),
  guestReady: integer("guest_ready", { mode: "boolean" }).notNull().default(false),
  // La figure choisie dans le salon (voir lib/duel/avatars.ts), par partie et
  // non par compte : il n'existe pas de table d'utilisateurs ici, et c'est de
  // toute façon dans le salon qu'on veut la choisir. Nullable, donc sans
  // effet sur les duels déjà joués ni sur le code hérité de knowledge-base,
  // qui écrit dans cette même table sans connaître ces colonnes.
  hostAvatar: text("host_avatar"),
  guestAvatar: text("guest_avatar"),
  // Which question the end-of-duel reveal is currently showing. Shared, not
  // per-client: the reveal is watched together, and either player advances it
  // for both — same reason questionStartedAt is server-side during play.
  revealIndex: integer("reveal_index").notNull().default(0),
  // When that question's reveal started. The beats inside a question used to
  // be timed from each client's own arrival on it, which put the two screens
  // up to a poll apart for the whole sequence; timed from here they play
  // together.
  revealStartedAt: integer("reveal_started_at", { mode: "timestamp" }),
  // Ce que chaque joueur demande pour la suite du projecteur : passer à la
  // question suivante, ou filer au récapitulatif. Rien ne bouge tant que les
  // deux ne se sont pas prononcés — un projecteur qu'un seul fait avancer
  // coupe la parole à l'autre au moment où il lisait son décompte.
  //
  // Remises à null à chaque avancée, pour qu'un vote ne vaille jamais que
  // pour la carte affichée. Nullables, donc sans effet sur les duels déjà
  // joués ni sur le code hérité de knowledge-base, qui écrit dans cette même
  // table sans connaître ces colonnes.
  hostRevealVote: text("host_reveal_vote", { enum: ["suite", "recap"] }),
  guestRevealVote: text("guest_reveal_vote", { enum: ["suite", "recap"] }),
  // À quelle vitesse ce projecteur-ci déroule ses temps.
  //
  // C'était un réglage d'appareil, et il pilotait une horloge partagée : deux
  // joueurs aux rythmes différents n'étaient jamais sur le même temps du
  // scénario, et celui qui donne la cadence coupait l'autre en plein milieu de
  // chaque carte — jusqu'à 56 % de la carte perdue entre « Rapide » et
  // « Posé ». Le rythme est donc celui de la partie, posé par qui lance le
  // projecteur.
  //
  // Nullable, comme les votes juste au-dessus : les duels déjà joués n'en ont
  // pas, et le code hérité de knowledge-base écrit dans cette table sans la
  // connaître. Absente, on retombe sur le réglage de l'appareil.
  revealTempo: text("reveal_tempo"),
  // Fabriqué par le mode debug (une partie finie d'avance, une question
  // jouée seule contre le bot) plutôt que joué. Ces parties sont de vraies
  // lignes — c'est ce qui rend leur projecteur fidèle —, mais elles n'ont rien
  // à faire dans l'historique, le bilan, les erreurs à rejouer, la fenêtre de
  // non-répétition ni les statistiques de Hyphe : elles y figuraient toutes.
  // Défaut à faux : le code hérité qui écrit ici sans la connaître reste juste.
  debug: integer("debug", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  },
  // NULLs never collide under a unique index (SQLite, like standard SQL,
  // treats each NULL as distinct) — so this only constrains actual match
  // rounds, never the matchId=null "partie rapide" sessions, and is what
  // makes creating "the next round" from a concurrent poll race-safe (see
  // getDuelMatchState in lib/duel/match.ts).
  (t) => [uniqueIndex("duel_session_match_round").on(t.matchId, t.matchRound)],
);

export const duelAnswer = sqliteTable(
  "duel_answer",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    duelSessionId: text("duel_session_id")
      .notNull()
      .references(() => duelSession.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    questionId: text("question_id").notNull(),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    // What was actually picked (the choice's own text, or the typed answer in
    // libre mode). `correct` alone can say a player was wrong but not what
    // they said, which is the interesting half during the end-of-duel reveal.
    // Nullable: answers recorded before this column existed have none.
    choice: text("choice"),
    // Same Certainty-Based Marking as quizAttempt.confidence, optional for
    // the same reason (answers before this field existed, and a player can
    // skip it under time pressure) — feeds getDuelCalibration.
    confidence: text("confidence", { enum: ["low", "unsure", "medium", "high", "certain"] }),
    // Response time in ms since questionStartedAt, measured server-side in
    // submitDuelAnswer — it feeds the speed bonus (lib/duel/scoring.ts), so
    // it can't be taken from the caller. Resolution is bounded by
    // questionStartedAt being stored to the second, which shifts both
    // players by the same amount on a given question rather than favouring
    // either.
    answeredAtMs: integer("answered_at_ms").notNull(),
    // Quand le tour a été *engagé* : la certitude, qui est ce qui verrouille
    // la réponse. Le chrono court jusque-là, et le retard passé le temps
    // imparti se paie en points (voir saigneePour dans lib/duel/scoring.ts).
    //
    // Séparé de answeredAtMs, qui reste le moment de la proposition : c'est
    // elle que le point de vitesse départage, pas le temps qu'on a mis à
    // s'évaluer ensuite. Nullable — les réponses d'avant cette colonne n'en
    // ont pas, et une réponse jamais notée non plus tant que le chrono ne
    // l'a pas fermée.
    stakedAtMs: integer("staked_at_ms"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("duel_answer_session").on(t.duelSessionId),
    uniqueIndex("duel_answer_unique").on(t.duelSessionId, t.username, t.questionId),
  ],
);

// Best of 3/5/7 — a match is a sequence of ordinary duel_session rounds
// (see the matchId/matchRound columns above) rather than a game engine of
// its own; this table only holds what's above a single round: the format,
// one theme per round, and who's playing. See lib/duel/match.ts.
export const duelMatch = sqliteTable("duel_match", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  code: text("code").notNull().unique(),
  hostUsername: text("host_username").notNull(),
  guestUsername: text("guest_username"),
  // Legacy: the original "bo3"/"bo5"/"bo7" preset, before round count and
  // round length became independently configurable (maxRounds/roundQuestions
  // below). Kept nullable purely so old rows keep their value — no longer
  // read by application code.
  format: text("format"),
  maxRounds: integer("max_rounds").notNull().default(3),
  roundQuestions: integer("round_questions").notNull().default(5),
  // One slug per round, length fixed to maxRounds — null entries mean that
  // round is culture générale mixte, same convention as duel_session.theme.
  // Assigned server-side at random and deliberately never sent to the
  // client for a round that hasn't started yet — see getDuelMatchState in
  // lib/duel/match.ts — so this column existing doesn't mean a future
  // round's theme is visible anywhere the players can see it.
  themes: text("themes", { mode: "json" }).notNull().$type<(string | null)[]>(),
  mode: text("mode", { enum: ["qcm", "libre"] }).notNull().default("qcm"),
  timerSeconds: integer("timer_seconds").notNull().default(15),
  status: text("status", { enum: ["waiting", "playing", "finished", "abandoned"] })
    .notNull()
    .default("waiting"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// "Steelman" prompt (Home page) — surfaces a fiche you're presumably
// confident about and asks for the strongest counter-argument, purely as a
// writing exercise (nothing here changes the fiche's own content). History
// kept rather than one-per-document, since revisiting the same fiche later
// with a different counter-argument is exactly the kind of thing worth
// being able to compare.
export const steelmanEntry = sqliteTable("steelman_entry", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  documentId: text("document_id")
    .notNull()
    .references(() => document.id, { onDelete: "cascade" }),
  counterArgument: text("counter_argument").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Tracking state for a film/série/livre/jeu vidéo — one row per document,
// separate from `infobox` (descriptive facts: réalisateur, genre...)
// because status/rating/completedAt need to be filterable and sortable
// (the wishlist view is just `status = 'a-voir'`), which a free-form
// label/value list can't support.
export const oeuvre = sqliteTable("oeuvre", {
  documentId: text("document_id")
    .primaryKey()
    .references(() => document.id, { onDelete: "cascade" }),
  medium: text("medium", { enum: ["film", "serie", "livre", "jeu-video"] }).notNull(),
  status: text("status", { enum: ["a-voir", "en-cours", "termine", "arrete"] }).notNull(),
  rating: integer("rating"), // 0-10, null = pas noté
  completedAt: integer("completed_at", { mode: "timestamp" }),
});

// A named, persisted filter combo on top of `listOeuvres` (medium/status/
// rating/sort) — the "vue sauvegardée" idea (Anytype Sets, Vikunja saved
// filters): revisit "jeux vidéo terminés notés ≥8" without re-picking
// filters every time. Null fields mean "tous" for that dimension.
export const oeuvreCollection = sqliteTable("oeuvre_collection", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  medium: text("medium", { enum: ["film", "serie", "livre", "jeu-video"] }),
  status: text("status", { enum: ["a-voir", "en-cours", "termine", "arrete"] }),
  ratingMin: integer("rating_min"),
  sort: text("sort", { enum: ["completed", "added", "rating", "title"] })
    .notNull()
    .default("completed"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Human-readable log of shipped features/fixes, written by whoever (me, in a
// Claude Code session) makes a user-visible change — so "what did that last
// change actually do" has an answer inside the app itself, not just buried
// in chat history. Plain insert-only log, ordered by id (insertion order).
export const changelogEntry = sqliteTable("changelog_entry", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Snapshot of a document's content right before it gets overwritten —
// written by updateDocument, throttled (see SNAPSHOT_THROTTLE_MS) so a
// single editing session or script run collapses into one entry instead of
// one per 500ms autosave tick. Read-only after insertion, insert-only log
// like changelogEntry.
export const documentVersion = sqliteTable(
  "document_version",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    documentId: text("document_id")
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    contentJson: text("content_json", { mode: "json" }).notNull(),
    contentText: text("content_text").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("document_version_document").on(t.documentId, t.createdAt)],
);

/**
 * Les erreurs remontées par les navigateurs.
 *
 * Elles partaient dans le journal de l'hébergeur, ce qui suppose d'aller le
 * consulter — donc de savoir qu'il s'est passé quelque chose. Ici, elles sont
 * sous les yeux dans l'onglet Système du mode debug, à côté du reste.
 *
 * Table à écriture seule, comme changelogEntry : rien ne la met à jour, on y
 * ajoute et on élague. L'élagage est fait à l'insertion (voir enregistrerErreur
 * dans lib/erreurs/journal.ts) — sans lui, une boucle de rendu chez un joueur
 * remplirait la base en une soirée.
 */
export const appError = sqliteTable(
  "app_error",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    /** Qui l'a rencontrée. Pas de clé étrangère : les comptes vivent dans AUTH_USERS, pas en base. */
    username: text("username").notNull(),
    /** Où, en clair : « salle de duel », « limite de rendu », « promesse non gérée ». */
    ou: text("ou").notNull(),
    message: text("message").notNull(),
    /** L'empreinte que Next donne aux erreurs serveur, pour recouper avec son propre journal. */
    digest: text("digest"),
    pile: text("pile"),
    agent: text("agent"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("app_error_recent").on(t.createdAt)],
);

/**
 * Une séance d'entraînement, jouée seul.
 *
 * Tables à part et non une colonne de plus sur duel_session : une séance n'a
 * pas d'adversaire, pas de projecteur, pas de votes — les deux tiers des
 * vingt-deux colonnes du duel n'auraient aucun sens ici. Et surtout, mêler les
 * deux obligerait chaque lecture de duel à se garder du solo pour toujours ;
 * une seule garde oubliée et les séances comptent comme des parties. C'est
 * déjà arrivé avec les manches de Playoffs (voir listDuelHistory).
 *
 * Le déroulé, lui, est le même qu'en duel : le serveur tire les questions,
 * corrige, et date les réponses. Rien n'oblige à se défier de soi-même, mais
 * un navigateur qui corrige lui-même est un navigateur qui connaît la réponse,
 * et l'énoncé partirait avec elle.
 */
export const soloSession = sqliteTable(
  "solo_session",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    username: text("username").notNull(),
    questionIds: text("question_ids", { mode: "json" }).notNull().$type<string[]>(),
    /** Même convention que duelSession.theme : null pour tout le corpus, plusieurs matières séparées par des virgules. */
    theme: text("theme"),
    timerSeconds: integer("timer_seconds").notNull().default(15),
    /**
     * La version du chrono de cette partie — voir `questionTimerSeconds`.
     * Nulle sur toutes celles d'avant le 30 septembre 2026, qui se sont jouées —
     * et se relisent — au chrono étiré. Posée par drizzle sur chaque nouvelle
     * partie, et PAS par la base : un DEFAULT SQL l'aurait écrite aussi sur les
     * anciennes, dont les scores auraient changé du jour au lendemain.
     */
    chronoVersion: integer("chrono_version").$defaultFn(() => CHRONO_ACTUEL),
    currentIndex: integer("current_index").notNull().default(0),
    /** Le départ de la question en cours, daté par le serveur — voir DUEL_LECTURE_MS. */
    questionStartedAt: integer("question_started_at", { mode: "timestamp" }),
    finishedAt: integer("finished_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("solo_session_recent").on(t.username, t.createdAt)],
);

export const soloAnswer = sqliteTable(
  "solo_answer",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    soloSessionId: text("solo_session_id")
      .notNull()
      .references(() => soloSession.id, { onDelete: "cascade" }),
    questionId: text("question_id").notNull(),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    choice: text("choice"),
    confidence: text("confidence", { enum: ["low", "unsure", "medium", "high", "certain"] }),
    /** Le clic sur la proposition, et celui qui engage — mêmes rôles qu'en duel. */
    answeredAtMs: integer("answered_at_ms").notNull(),
    stakedAtMs: integer("staked_at_ms"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  // Une réponse par question et par séance : on change d'avis, on ne
  // s'additionne pas. Sans cette contrainte, chaque clic sur une proposition
  // insérait une ligne de plus — et `onConflictDoNothing` n'avait aucun
  // conflit à ignorer.
  (t) => [uniqueIndex("solo_answer_question").on(t.soloSessionId, t.questionId)],
);

/**
 * Le mode Multijoueur : une partie de deux à huit joueurs, à côté du duel.
 *
 * Trois tables neuves plutôt qu'un élargissement de duel_session, câblée à deux
 * jusque dans ses colonnes (hostReady/guestReady, hostAvatar/guestAvatar, les
 * votes du projecteur). La rendre plurielle aurait voulu réécrire des colonnes
 * qui portent l'historique des parties — et le reveal, qui en dépend le plus,
 * se retravaille à part. Ici, ni projecteur ni votes : la partie se finit sur
 * un classement.
 *
 * Le déroulé est celui du duel, colonne pour colonne : départ daté par le
 * serveur, correction côté serveur, arbitre gardé par currentIndex.
 */
export const partie = sqliteTable(
  "partie",
  {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  code: text("code").notNull().unique(),
  /** Qui a créé la salle : c'est lui qui lance, et qui arbitre en priorité. */
  hostUsername: text("host_username").notNull(),
  questionIds: text("question_ids", { mode: "json" }).notNull().$type<string[]>(),
  mode: text("mode", { enum: ["qcm", "libre"] }).notNull().default("qcm"),
  timerSeconds: integer("timer_seconds").notNull().default(15),
  /**
   * La version du chrono de cette partie — voir `questionTimerSeconds`.
   * Nulle sur toutes celles d'avant le 30 septembre 2026, qui se sont jouées —
   * et se relisent — au chrono étiré. Posée par drizzle sur chaque nouvelle
   * partie, et PAS par la base : un DEFAULT SQL l'aurait écrite aussi sur les
   * anciennes, dont les scores auraient changé du jour au lendemain.
   */
  chronoVersion: integer("chrono_version").$defaultFn(() => CHRONO_ACTUEL),
  theme: text("theme"),
  /**
   * Le mode de jeu. `classique` couvre la partie rapide et les Playoffs, qui
   * partagent tout le déroulé ; `royale` ajoute les vies et l'élimination.
   * Par défaut sur toutes les parties déjà en base, qui sont classiques.
   */
  modeDeJeu: text("mode_de_jeu").notNull().default("classique"),
  /** Le nombre de vies distribuées au départ. Nul hors royale. */
  viesInitiales: integer("vies_initiales"),
  status: text("status", { enum: ["waiting", "playing", "finished", "abandoned"] })
    .notNull()
    .default("waiting"),
  currentIndex: integer("current_index").notNull().default(0),
  questionStartedAt: integer("question_started_at", { mode: "timestamp" }),
  /**
   * La question que le projecteur montre, pour tout le monde à la fois — même
   * raison qu'en duel : on le regarde ensemble, et c'est le meneur qui le
   * fait avancer (voir peutMenerLeReveal).
   */
  revealIndex: integer("reveal_index").notNull().default(0),
  /** Le départ de cette question au projecteur : les temps se comptent de là, sur tous les écrans. */
  revealStartedAt: integer("reveal_started_at", { mode: "timestamp" }),
  // Posée quand cette partie est une manche de Playoffs à plusieurs plutôt
  // qu'une partie rapide — même convention que duel_session.matchId/matchRound.
  // Voir lib/multi/match.ts.
  matchId: text("match_id").references(() => partieMatch.id, { onDelete: "cascade" }),
  matchRound: integer("match_round"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  },
  // Même garantie que duel_session_match_round : NULL ne collisionne jamais
  // (chaque partie rapide a matchId NULL), donc seules les vraies manches
  // sont contraintes — et c'est ce qui rend sûre la création concurrente
  // de « la manche suivante » par l'arbitre du match.
  (t) => [uniqueIndex("partie_match_round").on(t.matchId, t.matchRound)],
);

export const partieJoueur = sqliteTable(
  "partie_joueur",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    partieId: text("partie_id")
      .notNull()
      .references(() => partie.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    avatar: text("avatar"),
    /**
     * Parti en cours de route. La ligne reste — ses réponses comptent au
     * classement — mais on ne l'attend plus pour fermer une question.
     */
    abandonne: integer("abandonne", { mode: "boolean" }).notNull().default(false),
    /** Les vies qu'il reste. Trois au départ d'une royale ; sans effet ailleurs. */
    vies: integer("vies").notNull().default(3),
    /**
     * L'index de la question qui l'a éliminé, ou nul s'il tient encore.
     *
     * Retenu plutôt que déduit : c'est lui qui départage l'ex aequo quand les
     * derniers survivants tombent tous sur la même question.
     */
    elimineAuTour: integer("elimine_au_tour"),
    /**
     * Le dernier tour où cette ligne a déjà perdu une vie.
     *
     * C'est ce qui rend le décompte idempotent. `arbitrerPartie` écrit AVANT
     * sa garde de concurrence, et plusieurs arbitres se croisent à chaque
     * question expirée — ce qui est le cas normal en royale. Les autres
     * écritures d'avant-garde se protègent déjà toutes seules
     * (`onConflictDoNothing`, `where staked_at_ms is null`) ; celle-ci se
     * protège par ce numéro, comparé dans le même ordre SQL que la mise à jour.
     */
    dernierTourPerdu: integer("dernier_tour_perdu"),
    /** En millisecondes : l'ordre d'arrivée départage deux entrées dans la même seconde. */
    joinedAtMs: integer("joined_at_ms").notNull(),
  },
  (t) => [uniqueIndex("partie_joueur_unique").on(t.partieId, t.username)],
);

/** Même forme que duel_answer — voir ses commentaires, colonne par colonne. */
export const partieReponse = sqliteTable(
  "partie_reponse",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    partieId: text("partie_id")
      .notNull()
      .references(() => partie.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    questionId: text("question_id").notNull(),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    choice: text("choice"),
    confidence: text("confidence", { enum: ["low", "unsure", "medium", "high", "certain"] }),
    answeredAtMs: integer("answered_at_ms").notNull(),
    stakedAtMs: integer("staked_at_ms"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("partie_reponse_partie").on(t.partieId),
    uniqueIndex("partie_reponse_unique").on(t.partieId, t.username, t.questionId),
  ],
);

/**
 * Les Playoffs à plusieurs : un match n'est pas un moteur de jeu à part,
 * c'est une suite de `partie` ordinaires reliées par ce qui dépasse une
 * seule manche — même découpage que duel_match pour le duel.
 *
 * Un écart de fond, cependant : une duel_session sert de salon à elle-même
 * (la manche 1 est créée avec l'adversaire encore absent, et se remplit
 * quand il rejoint), ce qui marche parce qu'il n'y a qu'une place à remplir.
 * Une partie à plusieurs ne peut pas faire ça — voir partieMatchJoueur,
 * juste en dessous, qui est le salon du MATCH, avant toute manche.
 */
export const partieMatch = sqliteTable("partie_match", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  code: text("code").notNull().unique(),
  hostUsername: text("host_username").notNull(),
  maxRounds: integer("max_rounds").notNull().default(3),
  roundQuestions: integer("round_questions").notNull().default(5),
  // Un slug par manche, longueur fixée à maxRounds — null pour une manche
  // culture générale mixte, même convention que duel_match.themes. Tiré
  // côté serveur et jamais envoyé pour une manche qui n'a pas commencé.
  themes: text("themes", { mode: "json" }).notNull().$type<(string | null)[]>(),
  mode: text("mode", { enum: ["qcm", "libre"] }).notNull().default("qcm"),
  timerSeconds: integer("timer_seconds").notNull().default(15),
  status: text("status", { enum: ["waiting", "playing", "finished", "abandoned"] })
    .notNull()
    .default("waiting"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

/**
 * Le salon du match — le pendant de partie_joueur, mais qui vit au niveau du
 * match et pas d'une manche : c'est ici qu'on rejoint par code, choisit sa
 * figure et règle les bots, avant que l'hôte ne lance la manche 1.
 *
 * `abandonne` : qui quitte en cours de match n'est pas réinscrit aux manches
 * suivantes — creerMancheDuMatch (lib/multi/match.ts) ne sème que les lignes
 * qui n'ont pas ce drapeau.
 */
export const partieMatchJoueur = sqliteTable(
  "partie_match_joueur",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    matchId: text("match_id")
      .notNull()
      .references(() => partieMatch.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    avatar: text("avatar"),
    abandonne: integer("abandonne", { mode: "boolean" }).notNull().default(false),
    joinedAtMs: integer("joined_at_ms").notNull(),
  },
  (t) => [uniqueIndex("partie_match_joueur_unique").on(t.matchId, t.username)],
);

/**
 * Les statistiques de Hyphe déjà envoyées : une ligne par joueur et par
 * partie finie.
 *
 * Le navigateur les envoyait à l'écran de fin, gardé par un simple drapeau de
 * composant : chaque réouverture d'une partie finie — depuis l'historique, ou
 * en rechargeant la page — les renvoyait, et Hyphe comptait la même partie
 * autant de fois. L'index unique fait de l'envoi un geste qui ne réussit
 * qu'une fois, où qu'il parte. Voir lib/stats/envoi.ts.
 */
export const statsEnvoyees = sqliteTable(
  "stats_envoyees",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    /** Le moteur de la partie : duel_session ou partie. */
    genre: text("genre", { enum: ["duel", "partie"] }).notNull(),
    partieId: text("partie_id").notNull(),
    username: text("username").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("stats_envoyees_unique").on(t.genre, t.partieId, t.username)],
);

/**
 * Les questions signalées par les joueurs : une réponse fausse, un énoncé
 * ambigu, une faute.
 *
 * Le contenu appartient à Hyphe et Tricky Quiz ne l'écrit jamais (voir
 * lib/db/duel-schema.ts) : le signalement ne peut donc pas poser le
 * `fact_check = 'flagged'` de la question elle-même. Il vit ici, dans la base
 * de jeu, et se lit dans le mode debug, onglet Signalements — d'où l'on
 * corrige dans Hyphe.
 *
 * Une ligne par joueur, question et partie : signaler deux fois la même
 * question dans la même partie ne fait qu'une ligne, que la raison vient
 * compléter en fin de partie. Pas de clé étrangère vers la partie : elle peut
 * être un duel, une partie à plusieurs ou une séance d'entraînement, et
 * aucune de leurs purges ne doit emporter un signalement.
 */
export const questionSignalement = sqliteTable(
  "question_signalement",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    username: text("username").notNull(),
    questionId: text("question_id").notNull(),
    /** Le mode où elle a été vue — voir MODES_DE_SIGNALEMENT dans lib/signalements/regles.ts. */
    mode: text("mode").notNull(),
    partieId: text("partie_id").notNull(),
    /** Ce que le joueur en dit, écrit en fin de partie. Vide tant qu'il n'a rien dit. */
    raison: text("raison"),
    /** Quand l'équipe l'a réglé ; vide tant qu'il reste à lire. */
    traiteLe: integer("traite_le", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("question_signalement_unique").on(t.username, t.questionId, t.partieId),
    index("question_signalement_recent").on(t.createdAt),
  ],
);
