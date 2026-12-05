-- Additive idempotent RPCs for listing and provisioning SUPER_ADMIN / ADMIN accounts.
-- Strictly restricted to authenticated callers with profiles.role = 'SUPER_ADMIN' (or service_role).

CREATE OR REPLACE FUNCTION public.rpc_list_admin_accounts()
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  role text,
  status text,
  last_sign_in_at timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $$
BEGIN
  IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     AND public.get_auth_role() <> 'SUPER_ADMIN' THEN
    RAISE EXCEPTION 'Unauthorized: Super Admin privileges required';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    u.email::text,
    p.full_name,
    p.role,
    p.status,
    u.last_sign_in_at,
    p.created_at
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE p.role IN ('SUPER_ADMIN', 'ADMIN')
  ORDER BY
    CASE WHEN p.role = 'SUPER_ADMIN' THEN 0 ELSE 1 END,
    p.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_manage_admin_account(
  p_email text,
  p_password text,
  p_full_name text,
  p_role text DEFAULT 'SUPER_ADMIN'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'extensions', 'pg_temp'
AS $$
DECLARE
  v_actor_uid uuid := auth.uid();
  v_clean_email text := lower(trim(coalesce(p_email, '')));
  v_clean_name text := trim(coalesce(p_full_name, ''));
  v_target_role text := upper(trim(coalesce(p_role, 'SUPER_ADMIN')));
  v_target_user_id uuid;
  v_hashed_pwd text;
  v_now timestamptz := now();
  v_is_new boolean := false;
BEGIN
  IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role' THEN
    IF v_actor_uid IS NULL OR public.get_auth_role() <> 'SUPER_ADMIN' THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Unauthorized: Only an authenticated Super Admin can create or update admin accounts.'
      );
    END IF;
  END IF;

  IF v_clean_email = '' OR v_clean_email NOT LIKE '%@%.%' THEN
    RETURN jsonb_build_object('success', false, 'error', 'A valid email address is required.');
  END IF;

  IF length(v_clean_name) < 2 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Full name must be at least 2 characters.');
  END IF;

  IF v_target_role NOT IN ('SUPER_ADMIN', 'ADMIN') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Role must be SUPER_ADMIN or ADMIN.');
  END IF;

  SELECT id INTO v_target_user_id
  FROM auth.users
  WHERE lower(email) = v_clean_email
  LIMIT 1;

  IF v_target_user_id IS NULL THEN
    IF length(coalesce(p_password, '')) < 8 THEN
      RETURN jsonb_build_object('success', false, 'error', 'Password must be at least 8 characters for new accounts.');
    END IF;

    v_is_new := true;
    v_target_user_id := gen_random_uuid();
    v_hashed_pwd := crypt(p_password, gen_salt('bf'));

    INSERT INTO auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change,
      phone_change,
      phone_change_token,
      reauthentication_token,
      is_sso_user,
      is_anonymous
    )
    VALUES (
      v_target_user_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      v_clean_email,
      v_hashed_pwd,
      v_now,
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', v_clean_name, 'role', v_target_role),
      v_now,
      v_now,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      false,
      false
    );
  ELSE
    IF length(coalesce(p_password, '')) > 0 AND length(p_password) < 8 THEN
      RETURN jsonb_build_object('success', false, 'error', 'New password must be at least 8 characters.');
    END IF;

    IF length(coalesce(p_password, '')) >= 8 THEN
      v_hashed_pwd := crypt(p_password, gen_salt('bf'));
      UPDATE auth.users
      SET encrypted_password = v_hashed_pwd,
          email_confirmed_at = COALESCE(email_confirmed_at, v_now),
          raw_user_meta_data = jsonb_build_object('full_name', v_clean_name, 'role', v_target_role),
          updated_at = v_now
      WHERE id = v_target_user_id;
    ELSE
      UPDATE auth.users
      SET email_confirmed_at = COALESCE(email_confirmed_at, v_now),
          raw_user_meta_data = jsonb_build_object('full_name', v_clean_name, 'role', v_target_role),
          updated_at = v_now
      WHERE id = v_target_user_id;
    END IF;
  END IF;

  INSERT INTO auth.identities (
    id,
    provider_id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  )
  VALUES (
    gen_random_uuid(),
    v_target_user_id::text,
    v_target_user_id,
    jsonb_build_object(
      'sub', v_target_user_id::text,
      'email', v_clean_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    v_now,
    v_now,
    v_now
  )
  ON CONFLICT (provider_id, provider) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, status, updated_at)
  VALUES (v_target_user_id, v_clean_name, v_target_role, 'ACTIVE', v_now)
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      role = EXCLUDED.role,
      status = 'ACTIVE',
      updated_at = v_now;

  INSERT INTO public.audit_events (actor_id, event_type, entity_type, entity_id, new_data, reason)
  VALUES (
    v_actor_uid,
    CASE WHEN v_is_new THEN 'ADMIN_ACCOUNT_CREATED' ELSE 'ADMIN_ACCOUNT_UPDATED' END,
    'profiles',
    v_target_user_id,
    jsonb_build_object(
      'email', v_clean_email,
      'full_name', v_clean_name,
      'role', v_target_role
    ),
    CASE WHEN v_is_new THEN 'Super Admin provisioned new administrator account' ELSE 'Super Admin updated administrator account' END
  );

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_target_user_id,
    'email', v_clean_email,
    'role', v_target_role,
    'created', v_is_new
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', sqlerrm);
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_list_admin_accounts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_list_admin_accounts() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_manage_admin_account(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_manage_admin_account(text, text, text, text) TO authenticated, service_role;
