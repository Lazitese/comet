-- Harden check-in and check-out functions to mandate token validation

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
SET search_path = public, pg_temp
AS $$
DECLARE
  v_meeting RECORD;
  v_token_rec RECORD;
  v_dist double precision;
  v_success boolean := false;
  v_flags jsonb := '[]'::jsonb;
  v_att_id uuid;
  v_authenticated_member_id uuid;
BEGIN
  -- IDENTITY PROTECTION: Verify the caller is the exact member they claim to be
  SELECT id INTO v_authenticated_member_id 
  FROM public.members 
  WHERE auth_user_id = auth.uid() 
  LIMIT 1;

  IF v_authenticated_member_id IS NULL THEN
    RAISE EXCEPTION 'Authenticated user is not a valid member.';
  END IF;

  IF v_authenticated_member_id <> p_member_id THEN
    RAISE EXCEPTION 'Identity mismatch: You cannot check in another member.';
  END IF;

  -- 1. Validate meeting
  SELECT * INTO v_meeting FROM public.meetings WHERE id = p_meeting_id;
  IF NOT FOUND OR v_meeting.status != 'ACTIVE' THEN
    RAISE EXCEPTION 'Meeting is not active';
  END IF;

  -- 2. Validate token
  IF p_method = 'QR_GPS' AND p_token IS NULL THEN
    RAISE EXCEPTION 'Security error: QR token is required';
  END IF;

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

  RETURN jsonb_build_object(
    'success', v_success,
    'attendance_id', v_att_id,
    'flags', v_flags
  );
END;
$$;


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
SET search_path = public, pg_temp
AS $$
DECLARE
  v_meeting RECORD;
  v_token_rec RECORD;
  v_dist double precision;
  v_att_id uuid;
  v_authenticated_member_id uuid;
BEGIN
  -- IDENTITY PROTECTION: Verify the caller is the exact member they claim to be
  SELECT id INTO v_authenticated_member_id 
  FROM public.members 
  WHERE auth_user_id = auth.uid() 
  LIMIT 1;

  IF v_authenticated_member_id IS NULL THEN
    RAISE EXCEPTION 'Authenticated user is not a valid member.';
  END IF;

  IF v_authenticated_member_id <> p_member_id THEN
    RAISE EXCEPTION 'Identity mismatch: You cannot check out another member.';
  END IF;

  -- 1. Validate meeting
  SELECT * INTO v_meeting FROM public.meetings WHERE id = p_meeting_id;
  IF NOT FOUND OR v_meeting.status NOT IN ('ACTIVE', 'CHECKOUT_PENDING') THEN
    RAISE EXCEPTION 'Meeting is not active for check-out';
  END IF;

  -- 2. Validate token
  IF p_method = 'QR_GPS' AND p_token IS NULL THEN
    RAISE EXCEPTION 'Security error: QR token is required';
  END IF;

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
     IF v_dist > v_meeting.location_radius_meters THEN
       -- Warn/log logic or fail here depending on checkout rules
       -- For now, keep existing behavior (just captures distance silently or warns later)
     END IF;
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
    RAISE EXCEPTION 'Check-in record not found. Please check in first.';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'attendance_id', v_att_id
  );
END;
$$;
