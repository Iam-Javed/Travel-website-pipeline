CREATE TABLE trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  destination_slug text REFERENCES destinations(slug),
  title text NOT NULL,
  start_date date,
  travellers int NOT NULL CHECK (travellers BETWEEN 1 AND 50),
  budget_inr int CHECK (budget_inr > 0),
  days jsonb NOT NULL,
  notes text NOT NULL DEFAULT '',
  -- Goes up on each save, so a second open tab can't silently overwrite newer work.
  version int NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX trips_user ON trips(user_id, updated_at DESC);

CREATE TABLE travellers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  age_group text NOT NULL CHECK (age_group IN ('adult', 'child', 'senior')),
  needs text NOT NULL DEFAULT ''
);
CREATE INDEX travellers_user ON travellers(user_id);

CREATE TABLE email_links (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('verify', 'reset')),
  expires_at timestamptz NOT NULL
);
CREATE INDEX email_links_user ON email_links(user_id);

CREATE TABLE quotes (
  enquiry_id uuid PRIMARY KEY REFERENCES enquiries(id) ON DELETE CASCADE,
  total_inr int NOT NULL CHECK (total_inr > 0),
  details text NOT NULL,
  valid_until date NOT NULL,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'accepted', 'declined')),
  sent_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz
);
