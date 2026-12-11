-- Skema awal chatbot. Waktu disimpan sebagai ISO 8601 UTC.

CREATE TABLE documents (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('docx', 'txt', 'md')),
  content TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  token_estimate INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE chat_sessions (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('profiling', 'active', 'locked')),
  profile_step INTEGER NOT NULL DEFAULT 0,
  name TEXT,
  company TEXT,
  city TEXT,
  pending_question TEXT,
  strikes INTEGER NOT NULL DEFAULT 0,
  ip TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX chat_sessions_created ON chat_sessions (created_at);

CREATE TABLE messages (
  id INTEGER PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES chat_sessions (id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'bot')),
  kind TEXT NOT NULL CHECK (kind IN ('question', 'profile_a', 'profile_q', 'info', 'answer', 'unknown', 'closing')),
  content TEXT NOT NULL,
  out_of_scope INTEGER NOT NULL DEFAULT 0,
  tokens_in INTEGER NOT NULL DEFAULT 0,
  tokens_out INTEGER NOT NULL DEFAULT 0,
  model TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX messages_session ON messages (session_id, id);
CREATE INDEX messages_created ON messages (created_at);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
