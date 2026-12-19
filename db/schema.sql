CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS sla_cases (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_code       TEXT NOT NULL UNIQUE,
    title           TEXT NOT NULL,
    description     TEXT,
    priority        TEXT NOT NULL CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    status          TEXT NOT NULL CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
    assigned_to     TEXT NOT NULL DEFAULT 'Unassigned',
    sla_due_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sla_audit_trail (
    id              BIGSERIAL PRIMARY KEY,
    case_id         UUID NOT NULL REFERENCES sla_cases(id) ON DELETE CASCADE,
    action          TEXT NOT NULL,
    old_status      TEXT,
    new_status      TEXT,
    actor           TEXT NOT NULL DEFAULT 'system',
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sla_cases_status ON sla_cases(status);
CREATE INDEX IF NOT EXISTS idx_sla_cases_due_at ON sla_cases(sla_due_at);
CREATE INDEX IF NOT EXISTS idx_sla_audit_case_id ON sla_audit_trail(case_id);

CREATE TABLE IF NOT EXISTS sla_comments (
    id              BIGSERIAL PRIMARY KEY,
    case_id         UUID NOT NULL REFERENCES sla_cases(id) ON DELETE CASCADE,
    author_name     TEXT NOT NULL,
    author_role     TEXT NOT NULL CHECK (author_role IN ('STAFF', 'CLIENT')),
    message         TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sla_comments_case_id ON sla_comments(case_id);

CREATE TABLE IF NOT EXISTS sla_staff_directory (
    id              BIGSERIAL PRIMARY KEY,
    full_name       TEXT NOT NULL,
    role_title      TEXT NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO sla_staff_directory (full_name, role_title) VALUES
  ('Luis Alejandro Piedrahita', 'Desarrollador Full-Stack'),
  ('Carlos Mendoza', 'Atención al Cliente'),
  ('Sofía Ramírez', 'Desarrollador Backend'),
  ('Laura Gómez', 'Soporte y Atención'),
  ('Marta Lucía', 'Contabilidad'),
  ('Jorge Pérez', 'Recursos Humanos'),
  ('Camila Díaz', 'Marketing');
