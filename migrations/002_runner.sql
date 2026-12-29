CREATE TABLE IF NOT EXISTS runner_runs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  note_id TEXT NOT NULL,
  flow_name TEXT NOT NULL,
  flow_key TEXT NOT NULL,
  goal TEXT NOT NULL,
  context TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  state JSONB NOT NULL,
  report_note_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS runner_runs_user_idx ON runner_runs (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS runner_runs_flow_idx ON runner_runs (user_id, flow_key);

CREATE TABLE IF NOT EXISTS runner_lessons (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  flow_key TEXT NOT NULL,
  run_id TEXT,
  kind TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS runner_lessons_scope_idx ON runner_lessons (user_id, flow_key, created_at DESC);

CREATE TABLE IF NOT EXISTS runner_usage (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  runs INTEGER NOT NULL DEFAULT 0,
  steps INTEGER NOT NULL DEFAULT 0,
  tokens INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO server_settings (key, value) VALUES
  ('runner', '{"provider":"mock","baseUrl":"https://api.openai.com/v1","model":"gpt-4o-mini","budgets":{"maxSteps":800,"maxTokens":120000,"maxMs":180000},"allowedTools":["vault_search","vault_read","consult_manual","write_staging_note","ask_human"]}'::jsonb)
ON CONFLICT (key) DO NOTHING;
