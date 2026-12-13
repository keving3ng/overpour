// The counter's only table (POUR-47). One row per UTC day, method and built-in recipe id (or "custom"), holding a count.
// It has no column for a user, device, cookie, IP or time of day, so no request can be traced back to anyone.
export const POURS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS pours (
  day       TEXT    NOT NULL,
  method    TEXT    NOT NULL,
  recipe_id TEXT    NOT NULL,
  count     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, method, recipe_id)
)`;

export const UPSERT_POUR_SQL = `INSERT INTO pours (day, method, recipe_id, count) VALUES (?1, ?2, ?3, 1)
  ON CONFLICT (day, method, recipe_id) DO UPDATE SET count = count + 1`;

export const TODAY_SQL = 'SELECT method, SUM(count) AS count FROM pours WHERE day = ?1 GROUP BY method';
