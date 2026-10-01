-- 1. Remove the strict unique index preventing multiple leaders per family
DROP INDEX IF EXISTS public.idx_one_active_leader_per_group;

-- 2. Modify leader credential creation to allow multiple leaders without retiring old ones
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

  auth_email := clean_phone || '@comet.local';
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
  SELECT id INTO new_member_id FROM public.members WHERE phone_number = clean_phone OR auth_user_id = target_user_id LIMIT 1;
  IF new_member_id IS NULL THEN
    INSERT INTO public.members (auth_user_id, full_name, unique_member_id, phone_number, status)
    VALUES (
      target_user_id, p_full_name, 'LEADER-' || substring(target_user_id::text, 1, 8), clean_phone, 'ACTIVE'
    )
    RETURNING id INTO new_member_id;
  ELSE
    UPDATE public.members 
    SET full_name = p_full_name, 
        auth_user_id = target_user_id 
    WHERE id = new_member_id;
  END IF;

  -- Create leadership assignment if group is provided
  IF p_group_id IS NOT NULL THEN
    -- Ensure group membership mapping
    INSERT INTO public.member_group_assignments (member_id, group_id, assignment_type)
    VALUES (new_member_id, p_group_id, 'PERMANENT')
    ON CONFLICT DO NOTHING;

    -- NOTE: Intentionally removed the UPDATE removing previous leaders to allow multiple!
    INSERT INTO public.group_leadership_assignments (group_id, member_id, starts_at)
    VALUES (p_group_id, new_member_id, now_ts);
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', target_user_id,
    'member_id', new_member_id,
    'message', 'Leader credentials managed successfully (Multiple leaders supported)'
  );

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', sqlerrm);
END;
$$;


-- 3. Modify Meeting Start to Auto-Checkin the Sebsabi Leader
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
  WHERE auth_user_id = COALESCE(p_actor_id, auth.uid());

  IF v_authenticated_member_id IS NULL THEN
      RAISE EXCEPTION 'Unauthorized: Caller is not a recognized member profile.';
  END IF;

  IF v_authenticated_member_id <> p_leader_id AND public.get_auth_role() NOT IN ('ADMIN', 'SUPER_ADMIN') THEN
      RAISE EXCEPTION 'Unauthorized: Cannot start a meeting on behalf of another leader.';
  END IF;

  -- Check if they are actually the leader of this group (using CORRECT member_id/ends_at schema)
  SELECT EXISTS (
      SELECT 1 
      FROM public.group_leadership_assignments 
      WHERE group_id = p_group_id 
        AND member_id = v_authenticated_member_id 
        AND ends_at IS NULL
  ) INTO v_authorized;

  IF NOT v_authorized THEN
      RAISE EXCEPTION 'Unauthorized: Only an active group leader can start this meeting.';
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

    -- Pre-populate attendance roster
    IF v_assign.member_id = p_leader_id THEN
      -- ✅ AUTO-CHECKIN THE LEADER (SEBSABI) IMMEDIATELY
      INSERT INTO public.attendance_records (meeting_id, member_id, status, check_in_at, check_in_method)
      VALUES (v_meeting_id, v_assign.member_id, 'CHECKED_IN', now(), 'SYSTEM_AUTO')
      ON CONFLICT (meeting_id, member_id) DO UPDATE 
      SET status = 'CHECKED_IN', check_in_at = now(), check_in_method = 'SYSTEM_AUTO';
    ELSE
      -- Everyone else is INVITED
      INSERT INTO public.attendance_records (meeting_id, member_id, status)
      VALUES (v_meeting_id, v_assign.member_id, 'INVITED')
      ON CONFLICT (meeting_id, member_id) DO NOTHING;
    END IF;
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

-- 4. Fix Authorization Check in Enrollment RPC to use member_id/ends_at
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
    
    IF public.get_auth_role() IN ('SUPER_ADMIN', 'ADMIN') THEN
        v_authorized := TRUE;
    ELSIF v_leader_member_id IS NOT NULL THEN
        SELECT EXISTS (
            SELECT 1 
            FROM public.group_leadership_assignments gla
            JOIN public.member_group_assignments mga ON mga.group_id = gla.group_id
            WHERE gla.member_id = v_leader_member_id 
              AND mga.member_id = p_member_id
              AND gla.ends_at IS NULL
              AND mga.ends_at IS NULL
        ) INTO v_authorized;
    END IF;

    IF NOT v_authorized THEN
        RAISE EXCEPTION 'Unauthorized: Only group leaders or admins can enroll signatures for this member.';
    END IF;

    -- Validate input
    IF jsonb_array_length(p_signature_samples) < 3 THEN
        RAISE EXCEPTION 'At least 3 signature samples are required.';
    END IF;

    -- Delete existing enrollments for clean state
    DELETE FROM public.identity_enrollments
    WHERE member_id = p_member_id AND identity_type = 'SIGNATURE';

    -- Insert new enrollment 
    INSERT INTO public.identity_enrollments (
        member_id, identity_type, identity_data, enrolled_by
    ) VALUES (
        p_member_id, 'SIGNATURE',
        jsonb_build_object(
            'samples', p_signature_samples,
            'canonical_template', p_canonical_signature
        ),
        v_leader_auth
    );

    RETURN jsonb_build_object('success', true, 'message', 'Signatures securely enrolled.');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, pg_temp;

