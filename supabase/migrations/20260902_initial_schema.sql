-- =====================================================================
-- GOVSYNC HIGH-INTEGRITY GROUP MEETING PLATFORM
-- Schema Migration: 20260902_initial_schema.sql
-- =====================================================================

-- 1. Drop obsolete legacy starter tables if they exist (Database Safety)
DROP TABLE IF EXISTS public.signature_history CASCADE;
DROP TABLE IF EXISTS public.meeting_reports CASCADE;
DROP TABLE IF EXISTS public.reports CASCADE;
DROP TABLE IF EXISTS public.attendance CASCADE;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================================
-- 2. CORE IDENTITY & ORGANIZATIONAL TABLES
-- =====================================================================

-- 2.1 Profiles (links to auth.users for authenticated app operators)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  unique_member_id text UNIQUE,
  phone_number text,
  role text NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'LEADER', 'MEMBER')),
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'REMOVED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.2 Members (Decoupled Person Record - Smartphone or Non-Smartphone)
CREATE TABLE IF NOT EXISTS public.members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  unique_member_id text NOT NULL UNIQUE,
  phone_number text,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'REMOVED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.3 Groups
CREATE TABLE IF NOT EXISTS public.groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'ARCHIVED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.4 Member Group Assignment History (One active group per member at any time)
CREATE TABLE IF NOT EXISTS public.member_group_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  assignment_type text NOT NULL DEFAULT 'PERMANENT' CHECK (assignment_type IN ('PERMANENT', 'TEMPORARY')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  previous_group_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Unique index enforcing: One Member = Exactly One Active Group (ends_at is null)
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_group_per_member 
ON public.member_group_assignments (member_id) 
WHERE ends_at IS NULL;

-- 2.5 Leadership Assignment History
CREATE TABLE IF NOT EXISTS public.group_leadership_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Unique index enforcing: One Active Leader per Group (ends_at is null)
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_leader_per_group
ON public.group_leadership_assignments (group_id)
WHERE ends_at IS NULL;

-- =====================================================================
-- 3. SCHEDULING & OCCURRENCES ENGINE
-- =====================================================================

-- 3.1 Meeting Schedules
CREATE TABLE IF NOT EXISTS public.meeting_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  title text,
  schedule_type text NOT NULL DEFAULT 'RECURRING' CHECK (schedule_type IN ('ONE_TIME', 'RECURRING')),
  timezone text NOT NULL DEFAULT 'Africa/Addis_Ababa',
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  recurrence_rule jsonb NOT NULL DEFAULT '{"frequency":"WEEKLY","interval":1,"days":["TUESDAY"],"time":"17:00"}'::jsonb,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED', 'ARCHIVED')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3.2 Expected Meeting Occurrences (Idempotent schedule realizations)
CREATE TABLE IF NOT EXISTS public.meeting_occurrences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id uuid REFERENCES public.meeting_schedules(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  expected_start_at timestamptz NOT NULL,
  expected_end_at timestamptz,
  status text NOT NULL DEFAULT 'UPCOMING' CHECK (status IN ('UPCOMING', 'DUE', 'ACTIVE', 'OVERDUE', 'UNRECORDED', 'COMPLETED', 'MISSED', 'CANCELLED', 'FLAGGED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_schedule_expected_start UNIQUE (schedule_id, expected_start_at)
);

-- =====================================================================
-- 4. ACTUAL MEETINGS & PARTICIPANT SNAPSHOTS
-- =====================================================================

-- 4.1 Actual Meetings
CREATE TABLE IF NOT EXISTS public.meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurrence_id uuid REFERENCES public.meeting_occurrences(id) ON DELETE SET NULL,
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  leader_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  meeting_type text NOT NULL DEFAULT 'SCHEDULED' CHECK (meeting_type IN ('SCHEDULED', 'EXTRA')),
  title text NOT NULL,
  agenda text,
  latitude numeric,
  longitude numeric,
  location_radius_meters integer NOT NULL DEFAULT 50,
  scheduled_start_at timestamptz,
  actual_start_at timestamptz,
  actual_end_at timestamptz,
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'ACTIVE', 'CHECKOUT_PENDING', 'COMPLETED', 'CANCELLED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.2 Meeting Participant Snapshot (CRITICAL: Preserves historical roster at meeting time)
CREATE TABLE IF NOT EXISTS public.meeting_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  group_assignment_id uuid REFERENCES public.member_group_assignments(id) ON DELETE SET NULL,
  expected_at timestamptz NOT NULL DEFAULT now(),
  attendance_required boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_meeting_participant UNIQUE (meeting_id, member_id)
);

-- 4.3 Attendance Records
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  check_in_at timestamptz,
  check_out_at timestamptz,
  check_in_method text CHECK (check_in_method IN ('QR_GPS', 'FACE_LIVENESS', 'MANUAL_EXCEPTION')),
  check_out_method text CHECK (check_out_method IN ('QR_GPS', 'FACE_LIVENESS', 'MANUAL_EXCEPTION')),
  status text NOT NULL DEFAULT 'INVITED' CHECK (status IN ('INVITED', 'ABSENT', 'CHECKED_IN', 'COMPLETED', 'INCOMPLETE', 'FLAGGED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_meeting_member_attendance UNIQUE (meeting_id, member_id)
);

-- 4.4 Verification Events (Append-only audit trail of verification attempts)
CREATE TABLE IF NOT EXISTS public.verification_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id uuid REFERENCES public.attendance_records(id) ON DELETE SET NULL,
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  verification_type text NOT NULL CHECK (verification_type IN ('QR_SCAN', 'GPS_VALIDATION', 'FACE_MATCH', 'LIVENESS_CHECK', 'MANUAL_OVERRIDE')),
  success boolean NOT NULL,
  latitude numeric,
  longitude numeric,
  gps_accuracy numeric,
  device_identifier text,
  risk_flags jsonb,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4.5 Dynamic Attendance Tokens (Server-Authoritative Short-Lived QR Tokens)
CREATE TABLE IF NOT EXISTS public.attendance_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  phase text NOT NULL DEFAULT 'CHECK_IN' CHECK (phase IN ('CHECK_IN', 'CHECK_OUT')),
  nonce text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4.6 Identity Enrollments (Abstracted Biometric Reference Data)
CREATE TABLE IF NOT EXISTS public.identity_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  enrollment_type text NOT NULL DEFAULT 'FACE' CHECK (enrollment_type IN ('FACE', 'SIGNATURE')),
  reference_data jsonb,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  enrolled_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REVOKED'))
);

-- =====================================================================
-- 5. MEETING DOCUMENTATION (MINUTES, DECISIONS, ACTION ITEMS)
-- =====================================================================

-- 5.1 Meeting Summaries
CREATE TABLE IF NOT EXISTS public.meeting_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL UNIQUE REFERENCES public.meetings(id) ON DELETE CASCADE,
  summary text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5.2 Meeting Decisions
CREATE TABLE IF NOT EXISTS public.meeting_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5.3 Meeting Action Items
CREATE TABLE IF NOT EXISTS public.meeting_action_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  description text NOT NULL,
  assigned_member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  due_date date,
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================================
-- 6. AUDIT & NOTIFICATIONS (IMMUTABLE LOGS)
-- =====================================================================

-- 6.1 Audit Events (Append-only)
CREATE TABLE IF NOT EXISTS public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  previous_data jsonb,
  new_data jsonb,
  reason text,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6.2 Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED')),
  related_entity_type text,
  related_entity_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  read_at timestamptz
);

-- =====================================================================
-- 7. SQL HELPER FUNCTIONS & GEOLOCATION
-- =====================================================================

-- Haversine formula calculation (distance in meters between two lat/lon pairs)
CREATE OR REPLACE FUNCTION public.calculate_distance_meters(
  lat1 double precision,
  lon1 double precision,
  lat2 double precision,
  lon2 double precision
)
RETURNS double precision
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  r double precision := 6371000; -- Earth radius in meters
  dlat double precision;
  dlon double precision;
  a double precision;
  c double precision;
BEGIN
  IF lat1 IS NULL OR lon1 IS NULL OR lat2 IS NULL OR lon2 IS NULL THEN
    RETURN NULL;
  END IF;
  
  dlat := radians(lat2 - lat1);
  dlon := radians(lon2 - lon1);
  a := sin(dlat / 2)^2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2)^2;
  c := 2 * atan2(sqrt(a), sqrt(1 - a));
  RETURN r * c;
END;
$$;

-- =====================================================================
-- 8. ATOMIC RPC PROCEDURES
-- =====================================================================

-- 8.1 Idempotent Schedule Occurrence Generator
CREATE OR REPLACE FUNCTION public.generate_schedule_occurrences(
  p_schedule_id uuid,
  p_horizon_days integer DEFAULT 60
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_schedule RECORD;
  v_curr_date date;
  v_end_date date;
  v_start_time time;
  v_day_of_week text;
  v_target_days jsonb;
  v_ts timestamptz;
  v_count integer := 0;
BEGIN
  SELECT * INTO v_schedule FROM public.meeting_schedules WHERE id = p_schedule_id;
  IF NOT FOUND OR v_schedule.status != 'ACTIVE' THEN
    RETURN 0;
  END IF;

  v_curr_date := GREATEST(v_schedule.start_date, CURRENT_DATE);
  v_end_date := LEAST(COALESCE(v_schedule.end_date, v_curr_date + p_horizon_days), CURRENT_DATE + p_horizon_days);
  v_target_days := v_schedule.recurrence_rule->'days';
  v_start_time := COALESCE((v_schedule.recurrence_rule->>'time')::time, '17:00:00'::time);

  WHILE v_curr_date <= v_end_date LOOP
    v_day_of_week := UPPER(TO_CHAR(v_curr_date, 'FMDay'));
    
    -- Check if current day of week matches recurrence rule
    IF v_schedule.schedule_type = 'ONE_TIME' OR (v_target_days ? v_day_of_week) THEN
      v_ts := (v_curr_date || ' ' || v_start_time)::timestamp AT TIME ZONE v_schedule.timezone;
      
      INSERT INTO public.meeting_occurrences (schedule_id, group_id, expected_start_at, expected_end_at, status)
      VALUES (v_schedule.id, v_schedule.group_id, v_ts, v_ts + interval '2 hours', 'UPCOMING')
      ON CONFLICT (schedule_id, expected_start_at) DO NOTHING;
      
      IF FOUND THEN
        v_count := v_count + 1;
      END IF;
    END IF;
    
    v_curr_date := v_curr_date + interval '1 day';
  END LOOP;

  RETURN v_count;
END;
$$;

-- 8.2 Atomic Meeting Starter with Participant Snapshotting
CREATE OR REPLACE FUNCTION public.rpc_start_meeting(
  p_occurrence_id uuid,
  p_group_id uuid,
  p_leader_id uuid,
  p_meeting_type text,
  p_title text,
  p_agenda text,
  p_lat numeric,
  p_lon numeric,
  p_radius integer,
  p_actor_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_meeting_id uuid;
  v_assign RECORD;
BEGIN
  -- 1. Create meeting record
  INSERT INTO public.meetings (
    occurrence_id,
    group_id,
    leader_id,
    meeting_type,
    title,
    agenda,
    latitude,
    longitude,
    location_radius_meters,
    scheduled_start_at,
    actual_start_at,
    status
  )
  VALUES (
    p_occurrence_id,
    p_group_id,
    p_leader_id,
    COALESCE(p_meeting_type, 'SCHEDULED'),
    p_title,
    p_agenda,
    p_lat,
    p_lon,
    COALESCE(p_radius, 50),
    now(),
    now(),
    'ACTIVE'
  )
  RETURNING id INTO v_meeting_id;

  -- 2. Update occurrence if linked
  IF p_occurrence_id IS NOT NULL THEN
    UPDATE public.meeting_occurrences
    SET status = 'ACTIVE', updated_at = now()
    WHERE id = p_occurrence_id;
  END IF;

  -- 3. CRITICAL HISTORICAL TRUTH: Snapshot all active group members at this exact moment
  FOR v_assign IN
    SELECT mga.id AS assignment_id, mga.member_id
    FROM public.member_group_assignments mga
    JOIN public.members m ON m.id = mga.member_id
    WHERE mga.group_id = p_group_id 
      AND mga.ends_at IS NULL
      AND m.status = 'ACTIVE'
  LOOP
    -- Insert participant snapshot
    INSERT INTO public.meeting_participants (meeting_id, member_id, group_assignment_id, expected_at, attendance_required)
    VALUES (v_meeting_id, v_assign.member_id, v_assign.assignment_id, now(), true)
    ON CONFLICT (meeting_id, member_id) DO NOTHING;

    -- Pre-populate attendance roster with status 'INVITED'
    INSERT INTO public.attendance_records (meeting_id, member_id, status)
    VALUES (v_meeting_id, v_assign.member_id, 'INVITED')
    ON CONFLICT (meeting_id, member_id) DO NOTHING;
  END LOOP;

  -- 4. Record Audit Event
  INSERT INTO public.audit_events (actor_id, event_type, entity_type, entity_id, new_data, reason)
  VALUES (
    p_actor_id,
    'MEETING_STARTED',
    'meetings',
    v_meeting_id,
    jsonb_build_object('group_id', p_group_id, 'leader_id', p_leader_id, 'title', p_title, 'lat', p_lat, 'lon', p_lon),
    'Leader initiated group meeting and captured participant roster snapshot'
  );

  RETURN v_meeting_id;
END;
$$;

-- 8.3 Server-Authoritative QR Token Generator
CREATE OR REPLACE FUNCTION public.rpc_generate_attendance_token(
  p_meeting_id uuid,
  p_phase text DEFAULT 'CHECK_IN',
  p_validity_seconds integer DEFAULT 25
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_meeting RECORD;
  v_nonce text;
  v_token text;
  v_expires_at timestamptz;
BEGIN
  -- Validate meeting is active
  SELECT * INTO v_meeting FROM public.meetings WHERE id = p_meeting_id;
  IF NOT FOUND OR v_meeting.status NOT IN ('ACTIVE', 'CHECKOUT_PENDING') THEN
    RAISE EXCEPTION 'Meeting is not currently active for attendance';
  END IF;

  v_nonce := encode(gen_random_bytes(12), 'hex');
  v_expires_at := now() + (p_validity_seconds || ' seconds')::interval;
  v_token := encode(digest(p_meeting_id::text || ':' || p_phase || ':' || v_nonce || ':' || v_expires_at::text, 'sha256'), 'hex');

  INSERT INTO public.attendance_tokens (meeting_id, token, phase, nonce, expires_at)
  VALUES (p_meeting_id, v_token, p_phase, v_nonce, v_expires_at);

  RETURN jsonb_build_object(
    'token', v_token,
    'phase', p_phase,
    'meeting_id', p_meeting_id,
    'expires_at', v_expires_at
  );
END;
$$;

-- 8.4 Atomic Member Check-In with Server Validation
CREATE OR REPLACE FUNCTION public.rpc_check_in_member(
  p_meeting_id uuid,
  p_member_id uuid,
  p_token text,
  p_lat numeric,
  p_lon numeric,
  p_accuracy numeric,
  p_method text,
  p_device_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_meeting RECORD;
  v_token_rec RECORD;
  v_dist double precision;
  v_success boolean := false;
  v_flags jsonb := '[]'::jsonb;
  v_att_id uuid;
BEGIN
  -- 1. Validate meeting
  SELECT * INTO v_meeting FROM public.meetings WHERE id = p_meeting_id;
  IF NOT FOUND OR v_meeting.status != 'ACTIVE' THEN
    RAISE EXCEPTION 'Meeting is not active';
  END IF;

  -- 2. If token provided, validate token
  IF p_token IS NOT NULL THEN
    SELECT * INTO v_token_rec FROM public.attendance_tokens 
    WHERE token = p_token AND meeting_id = p_meeting_id AND phase = 'CHECK_IN';
    
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid attendance QR token';
    END IF;
    
    IF v_token_rec.expires_at < now() THEN
      RAISE EXCEPTION 'Attendance QR token has expired';
    END IF;
  END IF;

  -- 3. Calculate GPS distance if coordinates provided
  IF v_meeting.latitude IS NOT NULL AND p_lat IS NOT NULL THEN
    v_dist := public.calculate_distance_meters(
      v_meeting.latitude::double precision,
      v_meeting.longitude::double precision,
      p_lat::double precision,
      p_lon::double precision
    );
    
    IF v_dist > v_meeting.location_radius_meters THEN
      v_flags := v_flags || jsonb_build_object('warning', 'Outside radius', 'distance_meters', v_dist);
      IF p_method = 'QR_GPS' THEN
        RAISE EXCEPTION 'Location verification failed: You are %m away (Max allowed %m)', round(v_dist::numeric, 1), v_meeting.location_radius_meters;
      END IF;
    END IF;
  END IF;

  v_success := true;

  -- 4. Upsert Attendance Record
  INSERT INTO public.attendance_records (
    meeting_id,
    member_id,
    check_in_at,
    check_in_method,
    status,
    updated_at
  )
  VALUES (
    p_meeting_id,
    p_member_id,
    now(),
    p_method,
    'CHECKED_IN',
    now()
  )
  ON CONFLICT (meeting_id, member_id) DO UPDATE
  SET 
    check_in_at = COALESCE(public.attendance_records.check_in_at, now()),
    check_in_method = p_method,
    status = CASE 
      WHEN public.attendance_records.status = 'COMPLETED' THEN 'COMPLETED'
      ELSE 'CHECKED_IN'
    END,
    updated_at = now()
  RETURNING id INTO v_att_id;

  -- 5. Record Verification Event
  INSERT INTO public.verification_events (
    attendance_id,
    meeting_id,
    member_id,
    verification_type,
    success,
    latitude,
    longitude,
    gps_accuracy,
    device_identifier,
    risk_flags,
    metadata
  )
  VALUES (
    v_att_id,
    p_meeting_id,
    p_member_id,
    CASE WHEN p_method = 'QR_GPS' THEN 'QR_SCAN' ELSE 'FACE_MATCH' END,
    v_success,
    p_lat,
    p_lon,
    p_accuracy,
    p_device_id,
    v_flags,
    jsonb_build_object('method', p_method, 'distance_meters', v_dist)
  );

  RETURN jsonb_build_object('success', true, 'status', 'CHECKED_IN', 'attendance_id', v_att_id);
END;
$$;

-- 8.5 Atomic Member Check-Out with Server Validation
CREATE OR REPLACE FUNCTION public.rpc_check_out_member(
  p_meeting_id uuid,
  p_member_id uuid,
  p_token text,
  p_lat numeric,
  p_lon numeric,
  p_accuracy numeric,
  p_method text,
  p_device_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_meeting RECORD;
  v_token_rec RECORD;
  v_dist double precision;
  v_att_id uuid;
BEGIN
  -- 1. Validate meeting
  SELECT * INTO v_meeting FROM public.meetings WHERE id = p_meeting_id;
  IF NOT FOUND OR v_meeting.status NOT IN ('ACTIVE', 'CHECKOUT_PENDING') THEN
    RAISE EXCEPTION 'Meeting is not active for check-out';
  END IF;

  -- 2. Validate token if provided
  IF p_token IS NOT NULL THEN
    SELECT * INTO v_token_rec FROM public.attendance_tokens 
    WHERE token = p_token AND meeting_id = p_meeting_id AND phase = 'CHECK_OUT';
    
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid check-out QR token';
    END IF;
    
    IF v_token_rec.expires_at < now() THEN
      RAISE EXCEPTION 'Check-out token has expired';
    END IF;
  END IF;

  -- 3. Calculate distance
  IF v_meeting.latitude IS NOT NULL AND p_lat IS NOT NULL THEN
    v_dist := public.calculate_distance_meters(
      v_meeting.latitude::double precision,
      v_meeting.longitude::double precision,
      p_lat::double precision,
      p_lon::double precision
    );
  END IF;

  -- 4. Update Attendance Record
  UPDATE public.attendance_records
  SET 
    check_out_at = now(),
    check_out_method = p_method,
    status = 'COMPLETED',
    updated_at = now()
  WHERE meeting_id = p_meeting_id AND member_id = p_member_id
  RETURNING id INTO v_att_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attendance record not found for member in this meeting';
  END IF;

  -- 5. Verification Event
  INSERT INTO public.verification_events (
    attendance_id,
    meeting_id,
    member_id,
    verification_type,
    success,
    latitude,
    longitude,
    gps_accuracy,
    device_identifier,
    metadata
  )
  VALUES (
    v_att_id,
    p_meeting_id,
    p_member_id,
    CASE WHEN p_method = 'QR_GPS' THEN 'QR_SCAN' ELSE 'FACE_MATCH' END,
    true,
    p_lat,
    p_lon,
    p_accuracy,
    p_device_id,
    jsonb_build_object('phase', 'CHECK_OUT', 'distance_meters', v_dist)
  );

  RETURN jsonb_build_object('success', true, 'status', 'COMPLETED', 'attendance_id', v_att_id);
END;
$$;

-- 8.6 Atomic Meeting Completion (Summary, Decisions, Action Items, Finalize Roster)
CREATE OR REPLACE FUNCTION public.rpc_complete_meeting(
  p_meeting_id uuid,
  p_summary text,
  p_decisions jsonb DEFAULT '[]'::jsonb,
  p_action_items jsonb DEFAULT '[]'::jsonb,
  p_actor_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_meeting RECORD;
  v_item jsonb;
BEGIN
  SELECT * INTO v_meeting FROM public.meetings WHERE id = p_meeting_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Meeting not found';
  END IF;
  IF v_meeting.status = 'COMPLETED' THEN
    RETURN jsonb_build_object('success', true, 'message', 'Meeting is already completed');
  END IF;

  -- 1. Upsert Summary
  IF p_summary IS NOT NULL AND length(trim(p_summary)) > 0 THEN
    INSERT INTO public.meeting_summaries (meeting_id, summary, created_by, updated_at)
    VALUES (p_meeting_id, p_summary, p_actor_id, now())
    ON CONFLICT (meeting_id) DO UPDATE
    SET summary = EXCLUDED.summary, updated_at = now();
  END IF;

  -- 2. Insert Decisions
  IF p_decisions IS NOT NULL AND jsonb_array_length(p_decisions) > 0 THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_decisions) LOOP
      IF v_item->>'content' IS NOT NULL THEN
        INSERT INTO public.meeting_decisions (meeting_id, content, created_by)
        VALUES (p_meeting_id, v_item->>'content', p_actor_id);
      END IF;
    END LOOP;
  END IF;

  -- 3. Insert Action Items
  IF p_action_items IS NOT NULL AND jsonb_array_length(p_action_items) > 0 THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_action_items) LOOP
      IF v_item->>'description' IS NOT NULL THEN
        INSERT INTO public.meeting_action_items (meeting_id, description, assigned_member_id, due_date, status)
        VALUES (
          p_meeting_id,
          v_item->>'description',
          (v_item->>'assigned_member_id')::uuid,
          (v_item->>'due_date')::date,
          COALESCE(v_item->>'status', 'OPEN')
        );
      END IF;
    END LOOP;
  END IF;

  -- 4. Finalize all un-checked-out attendance records
  -- Checked-in but didn't checkout -> INCOMPLETE
  UPDATE public.attendance_records
  SET status = 'INCOMPLETE', updated_at = now()
  WHERE meeting_id = p_meeting_id AND status = 'CHECKED_IN';

  -- Invited but never checked in -> ABSENT
  UPDATE public.attendance_records
  SET status = 'ABSENT', updated_at = now()
  WHERE meeting_id = p_meeting_id AND status = 'INVITED';

  -- 5. Mark Meeting as COMPLETED
  UPDATE public.meetings
  SET status = 'COMPLETED', actual_end_at = now(), updated_at = now()
  WHERE id = p_meeting_id;

  -- 6. Mark Occurrence as COMPLETED if realization exists
  IF v_meeting.occurrence_id IS NOT NULL THEN
    UPDATE public.meeting_occurrences
    SET status = 'COMPLETED', updated_at = now()
    WHERE id = v_meeting.occurrence_id;
  END IF;

  -- 7. Audit Event
  INSERT INTO public.audit_events (actor_id, event_type, entity_type, entity_id, new_data, reason)
  VALUES (
    p_actor_id,
    'MEETING_COMPLETED',
    'meetings',
    p_meeting_id,
    jsonb_build_object('summary_length', length(p_summary), 'completed_at', now()),
    'Leader finalized meeting minutes, decisions, action items and locked attendance roster'
  );

  RETURN jsonb_build_object('success', true, 'status', 'COMPLETED');
END;
$$;

-- =====================================================================
-- 9. ANALYTICAL SQL VIEWS
-- =====================================================================

-- 9.1 Group Compliance Summary
CREATE OR REPLACE VIEW public.v_group_compliance_summary AS
SELECT 
  g.id AS group_id,
  g.name AS group_name,
  g.status AS group_status,
  COUNT(mo.id) FILTER (WHERE mo.status IN ('COMPLETED', 'UPCOMING', 'DUE', 'ACTIVE', 'OVERDUE', 'UNRECORDED', 'MISSED')) AS total_expected_meetings,
  COUNT(mo.id) FILTER (WHERE mo.status = 'COMPLETED') AS completed_meetings,
  COUNT(mo.id) FILTER (WHERE mo.status IN ('OVERDUE', 'UNRECORDED', 'MISSED')) AS unrecorded_meetings,
  COUNT(m.id) FILTER (WHERE m.meeting_type = 'EXTRA' AND m.status = 'COMPLETED') AS extra_meetings,
  CASE 
    WHEN COUNT(mo.id) = 0 THEN 100.0
    ELSE ROUND((COUNT(mo.id) FILTER (WHERE mo.status = 'COMPLETED')::numeric / NULLIF(COUNT(mo.id) FILTER (WHERE mo.status NOT IN ('CANCELLED', 'UPCOMING')), 0)::numeric) * 100.0, 1)
  END AS compliance_percentage
FROM public.groups g
LEFT JOIN public.meeting_occurrences mo ON mo.group_id = g.id
LEFT JOIN public.meetings m ON m.group_id = g.id
GROUP BY g.id, g.name, g.status;

-- 9.2 Member Attendance Summary
CREATE OR REPLACE VIEW public.v_member_attendance_summary AS
SELECT 
  m.id AS member_id,
  m.full_name,
  m.unique_member_id,
  m.status AS member_status,
  g.id AS current_group_id,
  g.name AS current_group_name,
  COUNT(mp.id) AS total_expected_meetings,
  COUNT(ar.id) FILTER (WHERE ar.status = 'COMPLETED') AS completed_attendances,
  COUNT(ar.id) FILTER (WHERE ar.status = 'INCOMPLETE') AS incomplete_attendances,
  COUNT(ar.id) FILTER (WHERE ar.status = 'ABSENT') AS absences,
  CASE 
    WHEN COUNT(mp.id) = 0 THEN 100.0
    ELSE ROUND((COUNT(ar.id) FILTER (WHERE ar.status = 'COMPLETED')::numeric / NULLIF(COUNT(mp.id), 0)::numeric) * 100.0, 1)
  END AS attendance_percentage
FROM public.members m
LEFT JOIN public.member_group_assignments mga ON mga.member_id = m.id AND mga.ends_at IS NULL
LEFT JOIN public.groups g ON g.id = mga.group_id
LEFT JOIN public.meeting_participants mp ON mp.member_id = m.id
LEFT JOIN public.attendance_records ar ON ar.meeting_id = mp.meeting_id AND ar.member_id = m.id
GROUP BY m.id, m.full_name, m.unique_member_id, m.status, g.id, g.name;

-- 9.3 Active Meetings Realtime Monitor
CREATE OR REPLACE VIEW public.v_active_meetings_monitor AS
SELECT 
  m.id AS meeting_id,
  m.title,
  m.meeting_type,
  m.actual_start_at,
  m.status,
  m.latitude,
  m.longitude,
  m.location_radius_meters,
  g.id AS group_id,
  g.name AS group_name,
  mem.full_name AS leader_name,
  COUNT(mp.id) AS total_expected,
  COUNT(ar.id) FILTER (WHERE ar.status IN ('CHECKED_IN', 'COMPLETED')) AS present_count,
  COUNT(ar.id) FILTER (WHERE ar.status = 'COMPLETED') AS completed_count
FROM public.meetings m
JOIN public.groups g ON g.id = m.group_id
JOIN public.members mem ON mem.id = m.leader_id
LEFT JOIN public.meeting_participants mp ON mp.meeting_id = m.id
LEFT JOIN public.attendance_records ar ON ar.meeting_id = m.id
WHERE m.status IN ('ACTIVE', 'CHECKOUT_PENDING')
GROUP BY m.id, m.title, m.meeting_type, m.actual_start_at, m.status, m.latitude, m.longitude, m.location_radius_meters, g.id, g.name, mem.full_name;

-- =====================================================================
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_group_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_leadership_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_occurrences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.identity_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_action_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'MEMBER');
$$;

-- Global Read Access for authenticated establishment members
CREATE POLICY "Profiles read policy" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Profiles update own" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());

CREATE POLICY "Members read policy" ON public.members FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members admin manage" ON public.members FOR ALL TO authenticated USING (public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN'));

CREATE POLICY "Groups read policy" ON public.groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "Groups admin manage" ON public.groups FOR ALL TO authenticated USING (public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN'));

CREATE POLICY "Assignments read policy" ON public.member_group_assignments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Assignments admin manage" ON public.member_group_assignments FOR ALL TO authenticated USING (public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN'));

CREATE POLICY "Leadership read policy" ON public.group_leadership_assignments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Leadership admin manage" ON public.group_leadership_assignments FOR ALL TO authenticated USING (public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN'));

CREATE POLICY "Schedules read policy" ON public.meeting_schedules FOR SELECT TO authenticated USING (true);
CREATE POLICY "Schedules admin manage" ON public.meeting_schedules FOR ALL TO authenticated USING (public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN'));

CREATE POLICY "Occurrences read policy" ON public.meeting_occurrences FOR SELECT TO authenticated USING (true);
CREATE POLICY "Occurrences admin manage" ON public.meeting_occurrences FOR ALL TO authenticated USING (public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN'));

CREATE POLICY "Meetings read policy" ON public.meetings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Meetings leader & admin manage" ON public.meetings FOR ALL TO authenticated 
USING (public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN', 'LEADER'));

CREATE POLICY "Participants read policy" ON public.meeting_participants FOR SELECT TO authenticated USING (true);
CREATE POLICY "Attendance read policy" ON public.attendance_records FOR SELECT TO authenticated USING (true);
CREATE POLICY "Attendance modify" ON public.attendance_records FOR ALL TO authenticated USING (true);

CREATE POLICY "Verification events read policy" ON public.verification_events FOR SELECT TO authenticated USING (true);
CREATE POLICY "Verification events insert" ON public.verification_events FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Tokens read policy" ON public.attendance_tokens FOR SELECT TO authenticated USING (true);
CREATE POLICY "Summaries read policy" ON public.meeting_summaries FOR SELECT TO authenticated USING (true);
CREATE POLICY "Summaries modify" ON public.meeting_summaries FOR ALL TO authenticated USING (true);

CREATE POLICY "Decisions read policy" ON public.meeting_decisions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Decisions modify" ON public.meeting_decisions FOR ALL TO authenticated USING (true);

CREATE POLICY "Action items read policy" ON public.meeting_action_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Action items modify" ON public.meeting_action_items FOR ALL TO authenticated USING (true);

CREATE POLICY "Audit events read policy" ON public.audit_events FOR SELECT TO authenticated USING (public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN'));
CREATE POLICY "Audit events append" ON public.audit_events FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Notifications read own" ON public.notifications FOR SELECT TO authenticated USING (recipient_id = auth.uid());
