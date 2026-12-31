-- A person can ask for a flight or a stay. Nothing is searched or booked: staff answer with a written quote.
ALTER TABLE enquiries
  ADD COLUMN kind text NOT NULL DEFAULT 'trip' CHECK (kind IN ('trip', 'flight', 'stay')),
  ADD COLUMN details jsonb NOT NULL DEFAULT '{}';
