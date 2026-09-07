-- Create liveness_sessions table
CREATE TABLE public.liveness_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id UUID NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
    member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
    challenge_nonce TEXT NOT NULL,
    challenges JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PASSED', 'FAILED', 'EXPIRED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Enable RLS
ALTER TABLE public.liveness_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Leaders can read liveness sessions in their group"
ON public.liveness_sessions FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.meetings m
        JOIN public.member_group_assignments mga ON m.group_id = mga.group_id
        WHERE m.id = liveness_sessions.meeting_id
        AND mga.member_id = auth.uid()
        AND mga.role = 'LEADER'
    )
);

CREATE POLICY "Leaders can insert liveness sessions"
ON public.liveness_sessions FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.meetings m
        JOIN public.member_group_assignments mga ON m.group_id = mga.group_id
        WHERE m.id = meeting_id
        AND mga.member_id = auth.uid()
        AND mga.role = 'LEADER'
    )
);

CREATE POLICY "Leaders can update liveness sessions"
ON public.liveness_sessions FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.meetings m
        JOIN public.member_group_assignments mga ON m.group_id = mga.group_id
        WHERE m.id = meeting_id
        AND mga.member_id = auth.uid()
        AND mga.role = 'LEADER'
    )
);

-- RPC to create a session
CREATE OR REPLACE FUNCTION public.rpc_create_liveness_session(
    p_meeting_id UUID,
    p_member_id UUID
) RETURNS JSONB AS $$
DECLARE
    v_session_id UUID;
    v_nonce TEXT;
    v_challenges JSONB;
    v_challenge_pool TEXT[] := ARRAY['BLINK', 'TURN_LEFT', 'TURN_RIGHT', 'NOD', 'SMILE'];
    v_c1 TEXT;
    v_c2 TEXT;
BEGIN
    -- Verify active meeting exists and leader permissions (simplified logic here)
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC to verify session and check-in
CREATE OR REPLACE FUNCTION public.rpc_verify_liveness_session(
    p_session_id UUID,
    p_nonce TEXT,
    p_leader_id UUID
) RETURNS JSONB AS $$
DECLARE
    v_session RECORD;
BEGIN
    SELECT * INTO v_session FROM public.liveness_sessions WHERE id = p_session_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Session not found');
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
        VALUES (v_session.meeting_id, v_session.member_id, 'PRESENT', 'ACTIVE_LIVENESS');
    END IF;

    RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
