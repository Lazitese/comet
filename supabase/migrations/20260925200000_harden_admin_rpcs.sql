-- Phase 5 Fix: Secure Leader Auth Management RPCs against privilege escalation

CREATE OR REPLACE FUNCTION public.create_or_update_leader_credentials(
  p_phone TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_group_id UUID DEFAULT NULL,
  p_woreda TEXT DEFAULT 'ወረዳ 04'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  clean_phone TEXT;
  auth_email TEXT;
  target_user_id UUID;
  hashed_pwd TEXT;
  new_member_id UUID;
  now_ts TIMESTAMPTZ := now();
BEGIN
  -- IDENTITY AND AUTHORIZATION CHECK
  -- Only Super Admins and Admins can create leader credentials directly
  IF public.get_auth_role() NOT IN ('SUPER_ADMIN', 'ADMIN') THEN
      RAISE EXCEPTION 'Unauthorized: Only administrators can create leader accounts.';
  END IF;

  -- Normalize phone
  clean_phone := regexp_replace(p_phone, '[^0-9]', '', 'g');
  IF clean_phone LIKE '0%' THEN
    clean_phone := '+251' || substring(clean_phone from 2);
  ELSIF clean_phone LIKE '251%' THEN
    clean_phone := '+' || clean_phone;
  ELSIF NOT clean_phone LIKE '+%' THEN
    clean_phone := '+251' || clean_phone;
  END IF;

  auth_email := clean_phone || '@govsync.local';
  hashed_pwd := crypt(p_password, gen_salt('bf'));

  -- Find existing auth user
  SELECT id INTO target_user_id FROM auth.users WHERE email = auth_email;

  IF target_user_id IS NULL THEN
    target_user_id := gen_random_uuid();
    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    )
    VALUES (
      target_user_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', auth_email, hashed_pwd,
      now_ts, '{"provider":"email","providers":["email"]}',
      jsonb_build_object('full_name', p_full_name, 'phone', clean_phone, 'role', 'LEADER'),
      now_ts, now_ts, '', '', '', ''
    );
  ELSE
    UPDATE auth.users
    SET encrypted_password = hashed_pwd,
        raw_user_meta_data = json_build_object('full_name', p_full_name, 'phone', clean_phone, 'role', 'LEADER'),
        updated_at = now_ts
    WHERE id = target_user_id;
  END IF;

  -- Ensure identity exists
  INSERT INTO auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  )
  VALUES (
    target_user_id::text, target_user_id, jsonb_build_object('sub', target_user_id::text, 'email', auth_email),
    'email', now_ts, now_ts, now_ts
  )
  ON CONFLICT (provider_id, provider) DO NOTHING;

  -- Establish public.members record
  SELECT id INTO new_member_id FROM public.members WHERE auth_user_id = target_user_id;
  IF new_member_id IS NULL THEN
    INSERT INTO public.members (auth_user_id, full_name, unique_member_id, phone_number, status)
    VALUES (
      target_user_id, p_full_name, 'LEADER-' || substring(target_user_id::text, 1, 8), clean_phone, 'ACTIVE'
    )
    RETURNING id INTO new_member_id;
  ELSE
    UPDATE public.members SET full_name = p_full_name, phone_number = clean_phone WHERE id = new_member_id;
  END IF;

  -- Create leadership assignment if group is provided
  IF p_group_id IS NOT NULL THEN
    INSERT INTO public.group_leadership_assignments (group_id, leader_id, status)
    VALUES (p_group_id, new_member_id, 'ACTIVE')
    ON CONFLICT (group_id, leader_id) DO UPDATE SET status = 'ACTIVE';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', target_user_id,
    'member_id', new_member_id,
    'message', 'Leader credentials managed successfully'
  );

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', sqlerrm);
END;
$$;


CREATE OR REPLACE FUNCTION public.reset_leader_password(
  p_phone TEXT,
  p_new_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  clean_phone TEXT;
  auth_email TEXT;
  target_user_id UUID;
BEGIN
  -- IDENTITY AND AUTHORIZATION CHECK
  -- Only Super Admins and Admins can reset leader passwords through this RPC
  IF public.get_auth_role() NOT IN ('SUPER_ADMIN', 'ADMIN') THEN
      RAISE EXCEPTION 'Unauthorized: Only administrators can reset leader passwords.';
  END IF;

  clean_phone := regexp_replace(p_phone, '[^0-9]', '', 'g');
  IF clean_phone LIKE '0%' THEN
    clean_phone := '+251' || substring(clean_phone from 2);
  ELSIF clean_phone LIKE '251%' THEN
    clean_phone := '+' || clean_phone;
  ELSIF NOT clean_phone LIKE '+%' THEN
    clean_phone := '+251' || clean_phone;
  END IF;

  auth_email := clean_phone || '@govsync.local';

  SELECT id INTO target_user_id FROM auth.users WHERE email = auth_email;

  IF target_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Leader not found');
  END IF;

  UPDATE auth.users
  SET encrypted_password = crypt(p_new_password, gen_salt('bf')),
      updated_at = now()
  WHERE id = target_user_id;

  RETURN jsonb_build_object('success', true, 'message', 'Password reset successfully');
END;
$$;

-- Phase 5 Fix: Secure Signature Enrollment RPC against arbitrary biometric modification
CREATE OR REPLACE FUNCTION public.rpc_enroll_member_signatures(
    p_member_id UUID,
    p_signature_samples JSONB,
    p_canonical_signature TEXT
) RETURNS JSONB AS $$
DECLARE
    v_leader_auth UUID := auth.uid();
    v_leader_member_id UUID;
    v_authorized BOOLEAN := FALSE;
BEGIN
    SELECT id INTO v_leader_member_id FROM public.members WHERE auth_user_id = v_leader_auth LIMIT 1;
    
    -- Option A: Super Admin / Admin
    IF public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN') THEN
        v_authorized := TRUE;
    ELSE
        -- Option B: Authorized Leader of the member's group
        -- Check if the calling leader commands a group that the target member is assigned to
        SELECT EXISTS (
            SELECT 1 
            FROM public.group_leadership_assignments gla
            JOIN public.member_group_assignments mga ON mga.group_id = gla.group_id
            WHERE gla.leader_id = v_leader_member_id 
              AND mga.member_id = p_member_id
              AND gla.status = 'ACTIVE' 
              AND mga.status = 'ACTIVE'
        ) INTO v_authorized;
    END IF;

    IF NOT v_authorized THEN
        RAISE EXCEPTION 'Unauthorized: Only group leaders or admins can enroll signatures for this member.';
    END IF;

    -- Update member's reference signature
    UPDATE public.members 
    SET reference_signature = p_canonical_signature,
        updated_at = now()
    WHERE id = p_member_id;

    -- Store the raw samples in identity_enrollments
    INSERT INTO public.identity_enrollments (
        member_id, 
        enrollment_type, 
        reference_data, 
        enrolled_by, 
        status
    ) VALUES (
        p_member_id, 
        'SIGNATURE', 
        jsonb_build_object('samples', p_signature_samples, 'canonical', p_canonical_signature), 
        v_leader_member_id, 
        'ACTIVE'
    );

    RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Phase 5 Fix: Secure Meeting Start RPC against unauthorized meeting creation SPAM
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
SET search_path = public, pg_temp
AS $$
DECLARE
  v_meeting_id uuid;
  v_assign RECORD;
  v_authenticated_member_id UUID;
  v_authorized BOOLEAN := FALSE;
BEGIN
  -- IDENTITY AND AUTHORIZATION CHECK
  SELECT id INTO v_authenticated_member_id 
  FROM public.members 
  WHERE auth_user_id = auth.uid() 
  LIMIT 1;

  IF v_authenticated_member_id IS NULL THEN
      RAISE EXCEPTION 'Authenticated user is not a valid member.';
  END IF;

  -- Ensure the requested leader is the actual authenticated member
  IF p_leader_id <> v_authenticated_member_id THEN
      RAISE EXCEPTION 'Unauthorized: Cannot start a meeting on behalf of another leader.';
  END IF;

  -- Check if they are actually the leader of this group
  SELECT EXISTS (
      SELECT 1 
      FROM public.group_leadership_assignments 
      WHERE group_id = p_group_id 
        AND leader_id = v_authenticated_member_id 
        AND status = 'ACTIVE'
  ) INTO v_authorized;

  IF NOT v_authorized THEN
      RAISE EXCEPTION 'Unauthorized: Only the active group leader can start this meeting.';
  END IF;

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
    COALESCE(p_actor_id, auth.uid()),
    'MEETING_STARTED',
    'MEETING',
    v_meeting_id,
    jsonb_build_object('group_id', p_group_id, 'leader_id', p_leader_id),
    'Manual meeting start'
  );

  RETURN v_meeting_id;
END;
$$;
