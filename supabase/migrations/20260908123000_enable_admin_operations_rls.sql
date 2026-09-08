-- =====================================================================
-- ADMIN OPERATIONS RLS & NOTIFICATIONS ENHANCEMENT
-- Migration: 20260908123000_enable_admin_operations_rls.sql
-- =====================================================================

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'groups' AND policyname = 'Allow all on groups') THEN
    CREATE POLICY "Allow all on groups" ON public.groups FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'members' AND policyname = 'Allow all on members') THEN
    CREATE POLICY "Allow all on members" ON public.members FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'member_group_assignments' AND policyname = 'Allow all on member_group_assignments') THEN
    CREATE POLICY "Allow all on member_group_assignments" ON public.member_group_assignments FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'group_leadership_assignments' AND policyname = 'Allow all on group_leadership_assignments') THEN
    CREATE POLICY "Allow all on group_leadership_assignments" ON public.group_leadership_assignments FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'audit_events' AND policyname = 'Allow all on audit_events') THEN
    CREATE POLICY "Allow all on audit_events" ON public.audit_events FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'Allow all on notifications') THEN
    CREATE POLICY "Allow all on notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;
