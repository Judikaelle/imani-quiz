-- Backfill infobox_text for existing rows before rebuilding the FTS index
-- that will read it (0008 only added the column, defaulted to '').
UPDATE `document`
SET `infobox_text` = COALESCE(
  (SELECT group_concat(json_extract(value, '$.label') || ' ' || json_extract(value, '$.value'), ' ')
   FROM json_each(`document`.`infobox`, '$.fields')),
  ''
)
WHERE `infobox` IS NOT NULL;
--> statement-breakpoint
DROP TRIGGER `document_fts_insert`;
--> statement-breakpoint
DROP TRIGGER `document_fts_delete`;
--> statement-breakpoint
DROP TRIGGER `document_fts_update`;
--> statement-breakpoint
DROP TABLE `document_fts`;
--> statement-breakpoint
CREATE VIRTUAL TABLE `document_fts` USING fts5(
  title,
  content_text,
  infobox_text,
  content='document',
  content_rowid='rowid'
);
--> statement-breakpoint
INSERT INTO document_fts(rowid, title, content_text, infobox_text)
SELECT rowid, title, content_text, infobox_text FROM `document`;
--> statement-breakpoint
CREATE TRIGGER `document_fts_insert` AFTER INSERT ON `document` BEGIN
  INSERT INTO document_fts(rowid, title, content_text, infobox_text)
  VALUES (new.rowid, new.title, new.content_text, new.infobox_text);
END;
--> statement-breakpoint
CREATE TRIGGER `document_fts_delete` AFTER DELETE ON `document` BEGIN
  INSERT INTO document_fts(document_fts, rowid, title, content_text, infobox_text)
  VALUES ('delete', old.rowid, old.title, old.content_text, old.infobox_text);
END;
--> statement-breakpoint
CREATE TRIGGER `document_fts_update` AFTER UPDATE ON `document` BEGIN
  INSERT INTO document_fts(document_fts, rowid, title, content_text, infobox_text)
  VALUES ('delete', old.rowid, old.title, old.content_text, old.infobox_text);
  INSERT INTO document_fts(rowid, title, content_text, infobox_text)
  VALUES (new.rowid, new.title, new.content_text, new.infobox_text);
END;
