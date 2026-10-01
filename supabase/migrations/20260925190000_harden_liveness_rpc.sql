-- Phase 5 Fix: Secure Legacy Liveness RPCs against privilege escalation

CREATE OR REPLACE FUNCTION public.rpc_create_liveness_session(
    p_meeting_id UUID,
    p_member_id UUID
) RETURNS JSONB AS $$
DECLARE
    v_session_id UUID;
    v_c1 TEXT;
    v_c2 TEXT;
    v_challenges JSONB;
    v_nonce TEXT;
    v_challenge_pool TEXT[] := ARRAY['SMILE', 'BLINK', 'TURN_LEFT', 'TURN_RIGHT', 'LOOK_UP'];
    v_authenticated_member_id UUID;
    v_meeting RECORD;
BEGIN
    -- IDENTITY AND AUTHORIZATION CHECK
    SELECT id INTO v_authenticated_member_id 
    FROM public.members 
    WHERE auth_user_id = auth.uid() 
    LIMIT 1;

    IF v_authenticated_member_id IS NULL THEN
        RAISE EXCEPTION 'Authenticated user is not a valid member.';
    END IF;

    SELECT * INTO v_meeting FROM public.meetings WHERE id = p_meeting_id;
    IF NOT FOUND OR v_meeting.status != 'ACTIVE' THEN
        RAISE EXCEPTION 'Meeting is not active';
    END IF;

    IF v_meeting.leader_id <> v_authenticated_member_id THEN
        RAISE EXCEPTION 'Unauthorized: Only the meeting leader can initiate liveness checks.';
    END IF;

    -- Generate two distinct random challenges
    v_c1 := v_challenge_pool[1 + (random() * 4)::int];
    v_c2 := v_challenge_pool[1 + (random() * 4)::int];
    WHILE v_c2 = v_c1 LOOP
        v_c2 := v_challenge_pool[1 + (random() * 4)::int];
    END LOOP;
    v_challenges := jsonb_build_array(v_c1, v_c2);
    
    -- Generate a nonce for the client to return
    v_nonce := encode(gen_random_bytes(16), 'hex');

    -- Insert the session
    INSERT INTO public.liveness_sessions (meeting_id, member_id, challenge_nonce, challenges, expires_at)
    VALUES (p_meeting_id, p_member_id, v_nonce, v_challenges, CURRENT_TIMESTAMP + INTERVAL '2 minutes')
    RETURNING id INTO v_session_id;

    RETURN jsonb_build_object(
        'session_id', v_session_id,
        'challenge_nonce', v_nonce,
        'challenges', v_challenges,
        'expires_at', CURRENT_TIMESTAMP + INTERVAL '2 minutes'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


CREATE OR REPLACE FUNCTION public.rpc_verify_liveness_session(
    p_session_id UUID,
    p_nonce TEXT,
    p_leader_id UUID -- Preserved param name for legacy API bounds
) RETURNS JSONB AS $$
DECLARE
    v_session RECORD;
    v_authenticated_member_id UUID;
    v_meeting RECORD;
BEGIN
    -- IDENTITY AND AUTHORIZATION CHECK
    SELECT id INTO v_authenticated_member_id 
    FROM public.members 
    WHERE auth_user_id = auth.uid() 
    LIMIT 1;

    IF v_authenticated_member_id IS NULL THEN
        RAISE EXCEPTION 'Authenticated user is not a valid member.';
    END IF;

    SELECT * INTO v_session FROM public.liveness_sessions WHERE id = p_session_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Session not found');
    END IF;

    SELECT * INTO v_meeting FROM public.meetings WHERE id = v_session.meeting_id;
    IF v_meeting.leader_id <> v_authenticated_member_id THEN
        RAISE EXCEPTION 'Unauthorized: Only the meeting leader can verify liveness checks.';
    END IF;

    IF v_session.status != 'PENDING' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Session already processed');
    END IF;

    IF CURRENT_TIMESTAMP > v_session.expires_at THEN
        UPDATE public.liveness_sessions SET status = 'EXPIRED' WHERE id = p_session_id;
        RETURN jsonb_build_object('success', false, 'error', 'Session expired');
    END IF;

    IF v_session.challenge_nonce != p_nonce THEN
        UPDATE public.liveness_sessions SET status = 'FAILED' WHERE id = p_session_id;
        RETURN jsonb_build_object('success', false, 'error', 'Invalid nonce');
    END IF;

    -- Update session as passed
    UPDATE public.liveness_sessions SET status = 'PASSED' WHERE id = p_session_id;

    -- Insert into attendance_records
    -- Check if already exists to avoid dupes
    IF NOT EXISTS (
        SELECT 1 FROM public.attendance_records 
        WHERE meeting_id = v_session.meeting_id AND member_id = v_session.member_id
    ) THEN
        INSERT INTO public.attendance_records (meeting_id, member_id, status, check_in_method)
        VALUES (v_session.meeting_id, v_session.member_id, 'CHECKED_IN', 'ACTIVE_LIVENESS');
    END IF;

    RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Phase 5 Fix: Secure Legacy Meeting Completion RPC against disruption attacks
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
SET search_path = public, pg_temp
AS $$
DECLARE
  v_meeting RECORD;
  v_item jsonb;
  v_authenticated_member_id UUID;
BEGIN
  -- IDENTITY AND AUTHORIZATION CHECK
  SELECT id INTO v_authenticated_member_id 
  FROM public.members 
  WHERE auth_user_id = auth.uid() 
  LIMIT 1;

  IF v_authenticated_member_id IS NULL THEN
      RAISE EXCEPTION 'Authenticated user is not a valid member.';
  END IF;

  SELECT * INTO v_meeting FROM public.meetings WHERE id = p_meeting_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Meeting not found';
  END IF;
  
  IF v_meeting.leader_id <> v_authenticated_member_id THEN
      RAISE EXCEPTION 'Unauthorized: Only the meeting leader can complete a meeting.';
  END IF;

  IF v_meeting.status = 'COMPLETED' THEN
    RETURN jsonb_build_object('success', true, 'message', 'Meeting is already completed');
  END IF;

  -- 1. Upsert Summary
  IF p_summary IS NOT NULL AND length(trim(p_summary)) > 0 THEN
    INSERT INTO public.meeting_summaries (meeting_id, summary, created_by, updated_at)
    VALUES (p_meeting_id, p_summary, v_authenticated_member_id, now())
    ON CONFLICT (meeting_id) DO UPDATE
    SET summary = EXCLUDED.summary, updated_at = now();
  END IF;

  -- 2. Insert Decisions
  IF p_decisions IS NOT NULL AND jsonb_array_length(p_decisions) > 0 THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_decisions) LOOP
      IF v_item->>'content' IS NOT NULL THEN
        INSERT INTO public.meeting_decisions (meeting_id, content, created_by)
        VALUES (p_meeting_id, v_item->>'content', v_authenticated_member_id);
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

  RETURN jsonb_build_object('success', true);
END;
$$;
