CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Only a hash of the session token is stored, so a leaked table cannot be used to sign in.
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

CREATE TABLE destinations (
  slug text PRIMARY KEY,
  name text NOT NULL,
  hindi text NOT NULL,
  local_name text,
  local_lang text,
  region text NOT NULL CHECK (region IN ('india', 'international')),
  place text NOT NULL,
  elevation_m int NOT NULL,
  summary text NOT NULL,
  themes text[] NOT NULL,
  best_months int[] NOT NULL,
  ideal_days int NOT NULL,
  budget_low int NOT NULL,
  budget_high int NOT NULL CHECK (budget_high >= budget_low),
  getting_there text NOT NULL,
  getting_around text NOT NULL,
  note text,
  sights jsonb NOT NULL,
  outline jsonb NOT NULL,
  photo text
);

CREATE TABLE packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  destination_slug text NOT NULL REFERENCES destinations(slug),
  title text NOT NULL,
  category text NOT NULL,
  days int NOT NULL CHECK (days > 0),
  nights int NOT NULL CHECK (nights >= 0),
  price_inr int NOT NULL CHECK (price_inr > 0),
  summary text NOT NULL,
  inclusions text[] NOT NULL DEFAULT '{}',
  exclusions text[] NOT NULL DEFAULT '{}',
  itinerary text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text NOT NULL UNIQUE,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  package_id uuid REFERENCES packages(id) ON DELETE SET NULL,
  destination_slug text REFERENCES destinations(slug),
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  travellers int NOT NULL CHECK (travellers BETWEEN 1 AND 50),
  travel_month text,
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'quoted', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enquiries_user ON enquiries(user_id);
CREATE INDEX enquiries_status ON enquiries(status, created_at DESC);

CREATE TABLE saved_destinations (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  destination_slug text NOT NULL REFERENCES destinations(slug) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, destination_slug)
);

CREATE TABLE rate_limits (
  key text PRIMARY KEY,
  hits int NOT NULL,
  resets_at timestamptz NOT NULL
);

CREATE TABLE audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
