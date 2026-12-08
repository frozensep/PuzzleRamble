CREATE TABLE game_metrics (
  game TEXT NOT NULL,
  event TEXT NOT NULL,
  puzzle TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT '',
  seconds INTEGER NOT NULL DEFAULT 0,
  recorded_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX game_metrics_recorded_at ON game_metrics (recorded_at);

CREATE VIEW game_metrics_report AS
WITH periods(days) AS (VALUES (7), (30)),
recent AS (
  SELECT days, game, event, theme, seconds
  FROM periods JOIN game_metrics ON recorded_at >= unixepoch() - days * 86400
),
report_rows AS (
  SELECT days, game, '' AS theme, event, seconds FROM recent
  UNION ALL
  SELECT days, game, theme, event, seconds FROM recent WHERE theme <> ''
),
solve_times AS (
  SELECT days, game, theme, seconds,
    ROW_NUMBER() OVER (PARTITION BY days, game, theme ORDER BY seconds) AS row_number,
    COUNT(*) OVER (PARTITION BY days, game, theme) AS total
  FROM report_rows WHERE event = 'solve'
),
medians AS (
  SELECT days, game, theme, AVG(seconds) AS median_solve_seconds
  FROM solve_times WHERE row_number IN ((total + 1) / 2, (total + 2) / 2)
  GROUP BY days, game, theme
),
totals AS (
  SELECT days, game, theme,
    SUM(event = 'start') AS plays_started,
    SUM(event = 'solve') AS solved,
    SUM(event = 'loss') AS lost,
    SUM(event = 'restart') AS restarts,
    SUM(event = 'reveal') AS reveals,
    SUM(event = 'next') AS next_rounds,
    SUM(event = 'download') AS pdf_clicks
  FROM report_rows GROUP BY days, game, theme
)
SELECT totals.*, ROUND(100.0 * solved / NULLIF(plays_started, 0), 1) AS solve_rate_pct,
  CASE WHEN game IN ('hangman', 'stop-the-press')
    THEN ROUND(100.0 * solved / NULLIF(solved + lost, 0), 1)
  END AS win_rate_pct,
  median_solve_seconds
FROM totals LEFT JOIN medians USING (days, game, theme);
