-- Admin password stored in the database so the admin can change it from the panel.
-- When no row exists the ADMIN_PASSWORD_HASH secret is used.
CREATE TABLE IF NOT EXISTS admin_auth (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  password_hash TEXT NOT NULL,
  updated_at INTEGER
);
