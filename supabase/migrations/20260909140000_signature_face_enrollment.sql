-- Add reference photo URL for face verification
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS reference_photo_url TEXT;

-- Create face-photos storage bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('face-photos', 'face-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for face-photos
CREATE POLICY "Face photos are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'face-photos');

CREATE POLICY "Authenticated users can upload face photos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'face-photos' AND auth.role() = 'authenticated');

-- RPC for Signature Enrollment
CREATE OR REPLACE FUNCTION public.rpc_enroll_member_signatures(
    p_member_id UUID,
    p_signature_samples JSONB, -- Array of 3 SVG path strings
    p_canonical_signature TEXT -- The averaged/best signature
) RETURNS JSONB AS $$
DECLARE
    v_leader_id UUID := auth.uid();
BEGIN
    -- Update member's reference signature
    UPDATE public.members 
    SET reference_signature = p_canonical_signature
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
        v_leader_id, 
        'ACTIVE'
    );

    RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
