CREATE TABLE IF NOT EXISTS field_reports (
  receipt TEXT PRIMARY KEY, site TEXT NOT NULL, entity TEXT NOT NULL, variant TEXT NOT NULL,
  amount INTEGER NOT NULL, event_month TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS field_index ON field_reports(site,entity,variant,created);
CREATE INDEX IF NOT EXISTS field_age ON field_reports(created);
CREATE TABLE IF NOT EXISTS prices (
  name TEXT NOT NULL, hour INTEGER NOT NULL, payload TEXT NOT NULL,
  PRIMARY KEY(name,hour)
);
CREATE INDEX IF NOT EXISTS prices_time ON prices(hour);
