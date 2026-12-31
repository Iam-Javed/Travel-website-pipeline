-- Roles: one platform owner, and administrators who hold only the permissions they were given.
ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('customer', 'admin', 'super_admin'));
ALTER TABLE users
  ADD COLUMN permissions text[] NOT NULL DEFAULT '{}',
  ADD COLUMN email_verified_at timestamptz,
  ADD COLUMN mfa_secret text,
  ADD COLUMN mfa_on boolean NOT NULL DEFAULT false,
  ADD COLUMN mfa_last_step bigint NOT NULL DEFAULT 0,
  ADD COLUMN voice jsonb NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX one_owner ON users ((true)) WHERE role = 'super_admin';

-- Even a bug in the site, or another administrator, cannot remove or demote the owner.
-- Only the recovery command sets this switch, for one transaction.
CREATE FUNCTION protect_owner() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.role = 'super_admin' AND current_setting('app.owner_recovery', true) IS DISTINCT FROM 'on' THEN
    IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'the platform owner is protected'; END IF;
    IF NEW.role <> OLD.role OR NEW.email <> OLD.email THEN RAISE EXCEPTION 'the platform owner is protected'; END IF;
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
CREATE TRIGGER protect_owner BEFORE UPDATE OR DELETE ON users FOR EACH ROW EXECUTE FUNCTION protect_owner();

CREATE TABLE mfa_recovery_codes (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  PRIMARY KEY (user_id, code_hash)
);

ALTER TABLE sessions ADD COLUMN mfa_at timestamptz;

-- One row at most: the invitation to become the owner.
CREATE TABLE owner_claim (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  email text NOT NULL,
  token_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);

CREATE TABLE jaskai_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  config jsonb NOT NULL DEFAULT '{}'
);
INSERT INTO jaskai_settings DEFAULT VALUES;

-- What JaskAi did, without what was said. The words are kept only if the owner turns retention on.
CREATE TABLE jaskai_calls (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  page text NOT NULL,
  tools text[] NOT NULL DEFAULT '{}',
  outcome text NOT NULL CHECK (outcome IN ('answered', 'search_only', 'failed')),
  error text,
  ms int NOT NULL,
  question text,
  answer text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jaskai_calls_user ON jaskai_calls(user_id, created_at DESC);
CREATE INDEX jaskai_calls_time ON jaskai_calls(created_at DESC);

-- Speed as real visitors' devices measure it. No person or address is stored with it.
CREATE TABLE web_vitals (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  metric text NOT NULL,
  value real NOT NULL,
  page text NOT NULL,
  device text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX web_vitals_time ON web_vitals(created_at DESC);
