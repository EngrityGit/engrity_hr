-- ============================================================
-- HRM Pro v4 — Supabase Database Schema
-- Paste into: Supabase Dashboard → SQL Editor → New Query → Run
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── candidates (all fields including expiry dates & documents) ──────────────
CREATE TABLE IF NOT EXISTS public.candidates (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name              text, last_name text, phone text, email text,
  location                text, position text,
  technical_screening     text, last_updated text,
  available_yes_no        text, contractor_employee text,
  simple_text             text, date_available text, permanent_position text,
  priority                text, current_position text, notice_period text,
  candidate_to_call_back  text, name_of_recruiter text, source text,
  prescreening            text, lead text, comments_notes text,
  qc boolean DEFAULT false, qa text, e_and_i boolean DEFAULT false,
  turnover text, coordinator text, supervising_or_pm text,
  inspector_type text, engineer_exp text,
  ndt_nde boolean DEFAULT false, coating boolean DEFAULT false,
  pump_station boolean DEFAULT false, compressor_station boolean DEFAULT false,
  plant boolean DEFAULT false, pipeline boolean DEFAULT false,
  shop boolean DEFAULT false, field boolean DEFAULT false,
  mod_yard boolean DEFAULT false, shutdown_turnaround boolean DEFAULT false,
  ticket_expired boolean DEFAULT false,
  -- Certifications with expiry dates
  cwb1 boolean DEFAULT false, cwb1_expiry date,
  cwb2 boolean DEFAULT false, cwb2_expiry date,
  cwb3 boolean DEFAULT false, cwb3_expiry date,
  api510 boolean DEFAULT false, api510_expiry date,
  api570 boolean DEFAULT false, api570_expiry date,
  api571 boolean DEFAULT false, api571_expiry date,
  api577 boolean DEFAULT false, api577_expiry date,
  api580 boolean DEFAULT false, api580_expiry date,
  api650 boolean DEFAULT false, api650_expiry date,
  api653 boolean DEFAULT false, api653_expiry date,
  api936 boolean DEFAULT false, api936_expiry date,
  api1104 boolean DEFAULT false, api1104_expiry date,
  api1169 boolean DEFAULT false, api1169_expiry date,
  api1570 boolean DEFAULT false, api1570_expiry date,
  api1650 boolean DEFAULT false, api1650_expiry date,
  api_other text,
  nace1 boolean DEFAULT false, nace1_expiry date,
  nace2 boolean DEFAULT false, nace2_expiry date,
  nace3 boolean DEFAULT false, nace3_expiry date,
  other_certification text,
  asme_b311 boolean DEFAULT false, asme_b311_expiry date,
  asme_b313 boolean DEFAULT false, asme_b313_expiry date,
  csa4759 boolean DEFAULT false, csa4759_expiry date,
  csa_z662 boolean DEFAULT false, csa_z662_expiry date,
  asme89 boolean DEFAULT false, asme89_expiry date,
  -- Safety Tickets with expiry dates
  csts boolean DEFAULT false, csts_expiry date,
  w    boolean DEFAULT false,
  h    boolean DEFAULT false, h_expiry date,
  f    boolean DEFAULT false, f_expiry date,
  c    boolean DEFAULT false, c_expiry date,
  sfa  boolean DEFAULT false, sfa_expiry date,
  cso  boolean DEFAULT false,
  -- Experience & Rates
  experience text, limitations text,
  contractor_rates text, employee_rates text, salary text,
  -- Trade Ratings
  piping numeric, pressure_vessels numeric, boiler numeric, pipeline_trade numeric,
  structural numeric, piles numeric, furnace numeric, tank numeric, computer numeric,
  -- Ratings
  skill_rating numeric, attitude numeric, technical_abilities numeric, soft_skills_ability numeric,
  -- Sectors
  bridge numeric, dam numeric, infra_struc numeric, oil_gas numeric, util_pipe numeric, foundation numeric,
  -- Assessment
  training_interest text, reference_check text,
  -- Documents
  resume_url text, incorporation_doc text, direct_deposit_doc text,
  wcb_clearance boolean DEFAULT false, wcb_clearance_expiry date,
  email_notification boolean DEFAULT false,
  -- Client Sites
  kearl_lake boolean DEFAULT false, suncor boolean DEFAULT false,
  albian boolean DEFAULT false, cnrl_horizon boolean DEFAULT false,
  tc_energy boolean DEFAULT false, aptim boolean DEFAULT false,
  pcl boolean DEFAULT false, cord boolean DEFAULT false,
  -- Soft delete support
  deleted boolean DEFAULT false,
  deleted_at timestamptz, deleted_by text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cand_name     ON public.candidates(last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_cand_avail    ON public.candidates(available_yes_no) WHERE NOT deleted;
CREATE INDEX IF NOT EXISTS idx_cand_screen   ON public.candidates(technical_screening) WHERE NOT deleted;
CREATE INDEX IF NOT EXISTS idx_cand_priority ON public.candidates(priority) WHERE NOT deleted;
CREATE INDEX IF NOT EXISTS idx_cand_location ON public.candidates(location) WHERE NOT deleted;
CREATE INDEX IF NOT EXISTS idx_cand_updated  ON public.candidates(last_updated DESC) WHERE NOT deleted;
CREATE INDEX IF NOT EXISTS idx_cand_deleted  ON public.candidates(deleted);

-- ─── screenings ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.screenings (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id      uuid,
  overall_score     text, screened_by text, screened_by_name text,
  recommendation    text, fit_for_role text, notes text, next_steps text,
  data              jsonb,
  created_at        timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_screen_cand ON public.screenings(candidate_id);

-- ─── candidate_history ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.candidate_history (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid, action text NOT NULL,
  old_data     text, new_data text, user_id text,
  created_at   timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_hist_cand    ON public.candidate_history(candidate_id);
CREATE INDEX IF NOT EXISTS idx_hist_created ON public.candidate_history(created_at DESC);

-- ─── audit_logs ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action     text NOT NULL, details text,
  user_id    text, user_name text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action  ON public.audit_logs(action);

-- ─── user_profiles ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id         text PRIMARY KEY, name text NOT NULL,
  email      text UNIQUE NOT NULL, password text,
  role       text DEFAULT 'recruiter', avatar text,
  active     boolean DEFAULT true, created_at timestamptz DEFAULT now()
);

INSERT INTO public.user_profiles (id, name, email, password, role, avatar) VALUES
  ('u1','Admin User','admin@hrm.com','Admin@123','admin','AU'),
  ('u2','Sarah Manager','manager@hrm.com','Manager@123','manager','SM'),
  ('u3','Tom Recruiter','recruiter@hrm.com','Recruit@123','recruiter','TR'),
  ('u4','Jane Viewer','viewer@hrm.com','Viewer@123','viewer','JV')
ON CONFLICT (id) DO NOTHING;

-- ─── RLS (allow anon key for app-managed auth) ────────────────────────────────
ALTER TABLE public.candidates         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.screenings         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_history  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles      ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE tablename='candidates' AND policyname='allow_anon') THEN
    CREATE POLICY allow_anon ON public.candidates FOR ALL USING (true) WITH CHECK (true); END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE tablename='screenings' AND policyname='allow_anon') THEN
    CREATE POLICY allow_anon ON public.screenings FOR ALL USING (true) WITH CHECK (true); END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE tablename='candidate_history' AND policyname='allow_anon') THEN
    CREATE POLICY allow_anon ON public.candidate_history FOR ALL USING (true) WITH CHECK (true); END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE tablename='audit_logs' AND policyname='allow_anon') THEN
    CREATE POLICY allow_anon ON public.audit_logs FOR ALL USING (true) WITH CHECK (true); END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE tablename='user_profiles' AND policyname='allow_anon') THEN
    CREATE POLICY allow_anon ON public.user_profiles FOR ALL USING (true) WITH CHECK (true); END IF;
END $$;

-- ─── Auto-update updated_at ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN new.updated_at = now(); RETURN new; END;
$$;

DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgname='set_candidates_updated_at') THEN
    CREATE TRIGGER set_candidates_updated_at BEFORE UPDATE ON public.candidates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at(); END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgname='set_screenings_updated_at') THEN
    CREATE TRIGGER set_screenings_updated_at BEFORE UPDATE ON public.screenings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at(); END IF;
END $$;
