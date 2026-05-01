-- ============================================================
-- Hiraf Marketplace - Initial Database Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis"; -- for GPS coordinates (optional, falls back gracefully)

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  nom           VARCHAR(100) NOT NULL,
  prenom        VARCHAR(100) NOT NULL,
  role          VARCHAR(20) NOT NULL CHECK (role IN ('client', 'artisan', 'admin')),
  phone         VARCHAR(20),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role  ON users(role);

-- ============================================================
-- ARTISANS
-- ============================================================
CREATE TABLE IF NOT EXISTS artisans (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cin_verified  BOOLEAN NOT NULL DEFAULT FALSE,
  cin_document  TEXT,                          -- S3 key of uploaded CIN image
  metier        VARCHAR(100) NOT NULL,
  ville         VARCHAR(100) NOT NULL,
  note_moyenne  NUMERIC(3,2) NOT NULL DEFAULT 0,
  nb_missions   INT NOT NULL DEFAULT 0,
  tarif         NUMERIC(10,2),                 -- hourly or fixed rate in MAD/DZD
  disponibilite BOOLEAN NOT NULL DEFAULT TRUE,
  bio_ia        TEXT,                          -- AI-generated bio
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_artisans_user_id ON artisans(user_id);
CREATE INDEX IF NOT EXISTS idx_artisans_metier ON artisans(metier);
CREATE INDEX IF NOT EXISTS idx_artisans_ville  ON artisans(ville);

-- ============================================================
-- CLIENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS clients (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ville                   VARCHAR(100),
  fiche_confidentielle_ia TEXT,                -- AI-generated profile summary
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id);

-- ============================================================
-- REQUESTS  (demandes de service)
-- ============================================================
CREATE TABLE IF NOT EXISTS requests (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id        UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  metier           VARCHAR(100) NOT NULL,
  description      TEXT NOT NULL,
  localisation_gps JSONB,                      -- { lat, lng, adresse }
  budget           NUMERIC(10,2),
  urgence          BOOLEAN NOT NULL DEFAULT FALSE,
  photos           TEXT[],                     -- array of S3 keys
  statut           VARCHAR(20) NOT NULL DEFAULT 'open'
                     CHECK (statut IN ('open', 'quoted', 'assigned', 'completed')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_requests_client_id ON requests(client_id);
CREATE INDEX IF NOT EXISTS idx_requests_metier    ON requests(metier);
CREATE INDEX IF NOT EXISTS idx_requests_statut    ON requests(statut);
CREATE INDEX IF NOT EXISTS idx_requests_created   ON requests(created_at DESC);

-- ============================================================
-- QUOTES  (devis)
-- ============================================================
CREATE TABLE IF NOT EXISTS quotes (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  artisan_id UUID NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
  montant    NUMERIC(10,2) NOT NULL,
  delai      INT NOT NULL,                     -- number of days
  message    TEXT,
  statut     VARCHAR(20) NOT NULL DEFAULT 'pending'
               CHECK (statut IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (request_id, artisan_id)              -- one quote per artisan per request
);

CREATE INDEX IF NOT EXISTS idx_quotes_request_id ON quotes(request_id);
CREATE INDEX IF NOT EXISTS idx_quotes_artisan_id ON quotes(artisan_id);

-- ============================================================
-- MISSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS missions (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quote_id       UUID NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  statut         VARCHAR(20) NOT NULL DEFAULT 'pending'
                   CHECK (statut IN ('pending', 'in_progress', 'completed', 'disputed')),
  date_debut     TIMESTAMPTZ,
  date_fin       TIMESTAMPTZ,
  montant_final  NUMERIC(10,2),
  photos_chantier TEXT[],                      -- array of S3 keys
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_missions_quote_id ON missions(quote_id);
CREATE INDEX IF NOT EXISTS idx_missions_statut   ON missions(statut);

-- ============================================================
-- ESCROWS  (paiements bloqués)
-- ============================================================
CREATE TABLE IF NOT EXISTS escrows (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mission_id       UUID NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
  montant_bloque   NUMERIC(10,2) NOT NULL,
  date_blocage     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  date_liberation  TIMESTAMPTZ,
  statut           VARCHAR(20) NOT NULL DEFAULT 'held'
                     CHECK (statut IN ('held', 'released', 'refunded'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_escrows_mission_id ON escrows(mission_id);

-- ============================================================
-- REVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mission_id      UUID NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
  auteur_id       UUID NOT NULL REFERENCES users(id),
  destinataire_id UUID NOT NULL REFERENCES users(id),
  note            SMALLINT NOT NULL CHECK (note BETWEEN 1 AND 5),
  texte           TEXT,
  valide          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (mission_id, auteur_id)               -- one review per author per mission
);

CREATE INDEX IF NOT EXISTS idx_reviews_mission_id      ON reviews(mission_id);
CREATE INDEX IF NOT EXISTS idx_reviews_destinataire_id ON reviews(destinataire_id);

-- ============================================================
-- ANOMALIES  (fraud / quality detection)
-- ============================================================
CREATE TABLE IF NOT EXISTS anomalies (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type           VARCHAR(100) NOT NULL,
  niveau         VARCHAR(10) NOT NULL CHECK (niveau IN ('high', 'medium', 'low')),
  mission_id     UUID REFERENCES missions(id),
  detail         TEXT,
  action         TEXT,
  date_detection TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved       BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_anomalies_niveau   ON anomalies(niveau);
CREATE INDEX IF NOT EXISTS idx_anomalies_resolved ON anomalies(resolved);

-- ============================================================
-- ALERTS
-- ============================================================
CREATE TABLE IF NOT EXISTS alerts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  destinataire_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type            VARCHAR(100) NOT NULL,
  message         TEXT NOT NULL,
  statut          VARCHAR(10) NOT NULL DEFAULT 'unread'
                    CHECK (statut IN ('unread', 'read')),
  canal           VARCHAR(10) NOT NULL DEFAULT 'app'
                    CHECK (canal IN ('app', 'sms')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_alerts_destinataire_id ON alerts(destinataire_id);
CREATE INDEX IF NOT EXISTS idx_alerts_statut          ON alerts(statut);
