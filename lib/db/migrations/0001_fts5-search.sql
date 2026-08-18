-- Full text search over documents, kept in sync with triggers.
-- Not expressible in the Drizzle schema, hence a hand-written migration.
CREATE VIRTUAL TABLE `document_fts` USING fts5(
  title,
  content_text,
  content='document',
  content_rowid='rowid'
);
--> statement-breakpoint
CREATE TRIGGER `document_fts_insert` AFTER INSERT ON `document` BEGIN
  INSERT INTO document_fts(rowid, title, content_text)
  VALUES (new.rowid, new.title, new.content_text);
END;
--> statement-breakpoint
CREATE TRIGGER `document_fts_delete` AFTER DELETE ON `document` BEGIN
  INSERT INTO document_fts(document_fts, rowid, title, content_text)
  VALUES ('delete', old.rowid, old.title, old.content_text);
END;
--> statement-breakpoint
CREATE TRIGGER `document_fts_update` AFTER UPDATE ON `document` BEGIN
  INSERT INTO document_fts(document_fts, rowid, title, content_text)
  VALUES ('delete', old.rowid, old.title, old.content_text);
  INSERT INTO document_fts(rowid, title, content_text)
  VALUES (new.rowid, new.title, new.content_text);
END;