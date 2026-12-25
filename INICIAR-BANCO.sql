-- Execute o arquivo inteiro no editor SQL de um PostgreSQL novo e exclusivo da loja.
-- É uma alternativa ao comando npm run migrate para a primeira instalação.
BEGIN;
SELECT pg_advisory_xact_lock(174320311);
CREATE TABLE IF NOT EXISTS store_migrations (
  name text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);
DO $mestrexit$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM store_migrations WHERE name = '001_store.sql') THEN
    CREATE TABLE orders (
      id uuid PRIMARY KEY,
      reference text NOT NULL UNIQUE CHECK (reference ~ '^MX-[A-F0-9]{12}$'),
      checkout_id uuid NOT NULL UNIQUE,
      owner_hash text NOT NULL,
      buyer_email text NOT NULL,
      items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items)>0),
      total_cents integer NOT NULL CHECK (total_cents > 0),
      currency text NOT NULL DEFAULT 'BRL' CHECK (currency='BRL'),
      terms_accepted_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now(),
      payment_id text UNIQUE,
      collector_id text NOT NULL,
      verification_hold boolean NOT NULL DEFAULT false,
      is_test boolean NOT NULL DEFAULT false,
      payment_status text NOT NULL DEFAULT 'creating'
        CHECK (payment_status IN ('creating','pending','approved','expired','cancelled','rejected','refunded','review')),
      delivery_status text NOT NULL DEFAULT 'blocked'
        CHECK (delivery_status IN ('blocked','waiting','sent')),
      paid_cents integer,
      approved_at timestamptz,
      delivery_claimed_at timestamptz,
      delivery_operator text,
      delivered_at timestamptz,
      expires_at timestamptz,
      pix_code text,
      pix_image text,
      provider_updated_at timestamptz,
      next_check_at timestamptz,
      create_lock_until timestamptz,
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK (payment_status <> 'approved' OR
        (paid_cents IS NOT NULL AND paid_cents=total_cents AND payment_id IS NOT NULL AND approved_at IS NOT NULL)),
      CHECK (delivery_status <> 'waiting' OR (payment_status='approved' AND NOT is_test)),
      CHECK ((delivery_status='sent') = (delivered_at IS NOT NULL))
    );
    CREATE INDEX orders_waiting ON orders(approved_at) WHERE delivery_status='waiting';
    CREATE TABLE payment_events (
      event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      order_id uuid NOT NULL REFERENCES orders(id),
      payment_id text NOT NULL,
      provider_updated_at timestamptz NOT NULL,
      status text NOT NULL,
      source text NOT NULL CHECK(source IN ('create','webhook','poll')),
      received_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(payment_id,provider_updated_at,status)
    );
    CREATE INDEX payment_events_by_order ON payment_events(order_id,received_at);
    CREATE TABLE request_windows (
      bucket text PRIMARY KEY,
      hits integer NOT NULL,
      resets_at timestamptz NOT NULL
    );
    CREATE INDEX request_windows_expiry ON request_windows(resets_at);
    INSERT INTO store_migrations(name) VALUES ('001_store.sql');
  END IF;
END;
$mestrexit$;
COMMIT;
