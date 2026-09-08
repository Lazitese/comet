-- Migration: Leader Authentication & Password Management Functions
-- Authorizes leaders (Sebsabi) to log in to the mobile app with phone and password.

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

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
AS $$
DECLARE
  clean_phone TEXT;
  auth_email TEXT;
  target_user_id UUID;
  hashed_pwd TEXT;
  new_member_id UUID;
  now_ts TIMESTAMPTZ := now();
BEGIN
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
      created_at, updated_at, confirmation_token
    ) VALUES (
      target_user_id, '00000000-0000-00-00-00-00-00000000-0000',
      'authenticated', 'authenticated', auth_email, hashed_pwd,
      now_ts, '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', p_full_name, 'phone_number', clean_phone),
      now_ts, now_ts, encode(gen_random_bytes(32), 'hex')
    );

    INSERT INTO auth.identities (
      id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) VALUES (
      gen_random_uuid(), target_user_id,
      jsonb_build_object('sub', target_user_id::text, 'email', auth_email),
      'email', target_user_id::text, now_ts, now_ts, now_ts
    );
  ELSE
    UPDATE auth.users
    SET encrypted_password = hashed_pwd, updated_at = now_ts
    WHERE id = target_user_id;
  END IF;

  -- Ensure public profile
  INSERT INTO public.profiles (id, full_name, phone_number, role, is_active)
  VALUES (target_user_id, p_full_name, clean_phone, 'LEADER', true)
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name, phone_number = EXCLUDED.phone_number, role = 'LEADER', is_active = true;

  -- Ensure public member
  SELECT id INTO new_member_id FROM public.members WHERE phone_number = clean_phone OR phone_number = p_phone LIMIT 1;

  IF new_member_id IS NULL THEN
    INSERT INTO public.members (full_name, phone_number, woreda, unique_member_id, gender, status)
    VALUES (p_full_name, clean_phone, p_woreda, 'LEAD-' || floor(1000 + random() * 9000)::text, 'F', 'ACTIVE')
    RETURNING id INTO new_member_id;
  ELSE
    UPDATE public.members
    SET full_name = p_full_name, woreda = p_woreda
    WHERE id = new_member_id;
  END IF;

  -- Group & Leader assignment if group provided
  IF p_group_id IS NOT NULL THEN
    INSERT INTO public.member_group_assignments (member_id, group_id, assignment_type)
    VALUES (new_member_id, p_group_id, 'PERMANENT')
    ON CONFLICT DO NOTHING;

    UPDATE public.group_leadership_assignments
    SET ends_at = now_ts
    WHERE group_id = p_group_id AND ends_at IS NULL;

    INSERT INTO public.group_leadership_assignments (member_id, group_id, starts_at)
    VALUES (new_member_id, p_group_id, now_ts);
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', target_user_id,
    'member_id', new_member_id,
    'phone', clean_phone,
    'email', auth_email
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_leader_password(
  p_phone TEXT,
  p_new_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  clean_phone TEXT;
  auth_email TEXT;
  hashed_pwd TEXT;
  target_user_id UUID;
BEGIN
  clean_phone := regexp_replace(p_phone, '[^0-9]', '', 'g');
  IF clean_phone LIKE '0%' THEN
    clean_phone := '+251' || substring(clean_phone from 2);
  ELSIF clean_phone LIKE '251%' THEN
    clean_phone := '+' || clean_phone;
  ELSIF NOT clean_phone LIKE '+%' THEN
    clean_phone := '+251' || clean_phone;
  END IF;

  auth_email := clean_phone || '@govsync.local';
  hashed_pwd := crypt(p_new_password, gen_salt('bf'));

  SELECT id INTO target_user_id FROM auth.users WHERE email = auth_email;

  IF target_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Leader user not found for phone: ' || clean_phone);
  END IF;

  UPDATE auth.users
  SET encrypted_password = hashed_pwd, updated_at = now()
  WHERE id = target_user_id;

  RETURN jsonb_build_object('success', true, 'phone', clean_phone, 'user_id', target_user_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_or_update_leader_credentials TO service_role, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.reset_leader_password TO service_role, authenticated, anon;
