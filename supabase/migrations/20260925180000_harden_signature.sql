-- Harden attendance records against client direct writes

BEGIN;

-- Drop the leader manual insert policy. 
-- Attendance can now strictly only be inserted by:
-- 1. The check-in RPC (rpc_check_in_member)
-- 2. The trusted verify-signature Edge Function (via Service Role)
DROP POLICY IF EXISTS "Attendance leader manual insert" ON public.attendance_records;

-- Restrict the leader manual update policy so it CANNOT update status to CHECKED_IN
-- Leaders can only UPDATE to finalize attendance (e.g. COMPLETED or ABSENT)
DROP POLICY IF EXISTS "Attendance leader manual update" ON public.attendance_records;

CREATE POLICY "Attendance leader manual finalize"
ON public.attendance_records
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.meetings m
    WHERE m.id = attendance_records.meeting_id
    AND m.leader_id IN (SELECT id FROM public.members WHERE auth_user_id = auth.uid())
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.meetings m
    WHERE m.id = attendance_records.meeting_id
    AND m.leader_id IN (SELECT id FROM public.members WHERE auth_user_id = auth.uid())
  )
  AND (status = 'COMPLETED' OR status = 'ABSENT')
);

COMMIT;
