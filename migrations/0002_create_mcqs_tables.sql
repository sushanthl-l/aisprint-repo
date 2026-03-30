CREATE TABLE mcqs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  question TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_mcqs_created_by ON mcqs(created_by);

CREATE TABLE choices (
  id TEXT PRIMARY KEY,
  mcq_id TEXT NOT NULL,
  choice_text TEXT NOT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0,
  order_index INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (mcq_id) REFERENCES mcqs(id) ON DELETE CASCADE
);

CREATE INDEX idx_choices_mcq_id ON choices(mcq_id);

CREATE TABLE attempts (
  id TEXT PRIMARY KEY,
  mcq_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  selected_choice_id TEXT NOT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0,
  attempted_at INTEGER NOT NULL,
  FOREIGN KEY (mcq_id) REFERENCES mcqs(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (selected_choice_id) REFERENCES choices(id) ON DELETE CASCADE
);

CREATE INDEX idx_attempts_mcq_id ON attempts(mcq_id);
CREATE INDEX idx_attempts_user_id ON attempts(user_id);
