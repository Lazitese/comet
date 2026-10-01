-- Rename the COMET App Domains and Roles
-- The following performs updates to ensure all accounts using @govsync.local or @govsync.com are updated to @comet.local
-- It relies directly ONLY on safe Supabase DB RPC logic.

DO $$
DECLARE
    affected_count INTEGER := 0;
BEGIN
    -- Update base User authentication emails
    UPDATE auth.users
    SET email = replace(email, '@govsync.local', '@comet.local')
    WHERE email LIKE '%@govsync.local';

    UPDATE auth.users
    SET email = replace(email, '@govsync.com', '@comet.local')
    WHERE email LIKE '%@govsync.com';

    -- Note: Ensure identity tracking is consistent if necessary
    UPDATE auth.identities
    SET identity_data = 
        CASE 
            WHEN identity_data->>'email' LIKE '%@govsync.local' THEN jsonb_set(identity_data, '{email}', to_jsonb(replace(identity_data->>'email', '@govsync.local', '@comet.local')))
            WHEN identity_data->>'email' LIKE '%@govsync.com' THEN jsonb_set(identity_data, '{email}', to_jsonb(replace(identity_data->>'email', '@govsync.com', '@comet.local')))
            ELSE identity_data
        END
    WHERE identity_data->>'email' LIKE '%@govsync%';

    -- You may run `select count(*) from auth.users where email like '%@comet.local'` to verify everything passed!
END $$;
