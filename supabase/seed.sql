-- =====================================================================
-- GOVSYNC SEED DATA
-- Realistic establishment seed data: Groups, Members, Assignments, Leaders, Schedules, Occurrences
-- =====================================================================

DO $$
DECLARE
  v_group_a_id uuid;
  v_group_b_id uuid;
  v_group_c_id uuid;
  
  v_mem1_id uuid;
  v_mem2_id uuid;
  v_mem3_id uuid;
  v_mem4_id uuid;
  v_mem5_id uuid;
  
  v_mem6_id uuid;
  v_mem7_id uuid;
  v_mem8_id uuid;
  v_mem9_id uuid;
  v_mem10_id uuid;
  
  v_mem11_id uuid;
  v_mem12_id uuid;
  v_mem13_id uuid;
  v_mem14_id uuid;
  v_mem15_id uuid;

  v_sched_a_id uuid;
  v_sched_b_id uuid;
  v_sched_c_id uuid;
  
  v_gen_count integer;
BEGIN
  -- 1. Create Groups
  INSERT INTO public.groups (name, description, status)
  VALUES ('Addis Unity Women Circle', 'Establishment central district women development & micro-savings circle', 'ACTIVE')
  RETURNING id INTO v_group_a_id;

  INSERT INTO public.groups (name, description, status)
  VALUES ('Hope Artisans & Crafts Group', 'Traditional crafts, textile production, and community commerce group', 'ACTIVE')
  RETURNING id INTO v_group_b_id;

  INSERT INTO public.groups (name, description, status)
  VALUES ('Sunrise Empowerment Initiative', 'Youth and young mothers education, skill building, and leadership group', 'ACTIVE')
  RETURNING id INTO v_group_c_id;

  -- 2. Create Members (Decoupled Person Records)
  -- Group A Members
  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Tigist Abebe', 'MEM-1001', '+251-911-234567', 'ACTIVE') RETURNING id INTO v_mem1_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Almaz Kebede', 'MEM-1002', '+251-912-345678', 'ACTIVE') RETURNING id INTO v_mem2_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Bethlehem Haile', 'MEM-1003', '+251-913-456789', 'ACTIVE') RETURNING id INTO v_mem3_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Genet Mengistu', 'MEM-1004', '+251-914-567890', 'ACTIVE') RETURNING id INTO v_mem4_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Hanna Solomon', 'MEM-1005', '+251-915-678901', 'ACTIVE') RETURNING id INTO v_mem5_id;

  -- Group B Members
  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Hiwot Tadesse', 'MEM-2001', '+251-916-789012', 'ACTIVE') RETURNING id INTO v_mem6_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Kidist Wolde', 'MEM-2002', '+251-917-890123', 'ACTIVE') RETURNING id INTO v_mem7_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Lemlem Berhe', 'MEM-2003', '+251-918-901234', 'ACTIVE') RETURNING id INTO v_mem8_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Meseret Desta', 'MEM-2004', '+251-919-012345', 'ACTIVE') RETURNING id INTO v_mem9_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Rahel Girma', 'MEM-2005', '+251-920-123456', 'ACTIVE') RETURNING id INTO v_mem10_id;

  -- Group C Members
  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Marta Bekele', 'MEM-3001', '+251-921-234567', 'ACTIVE') RETURNING id INTO v_mem11_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Sara Yohannes', 'MEM-3002', '+251-922-345678', 'ACTIVE') RETURNING id INTO v_mem12_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Tsehay Negash', 'MEM-3003', '+251-923-456789', 'ACTIVE') RETURNING id INTO v_mem13_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Worknesh Alemu', 'MEM-3004', '+251-924-567890', 'ACTIVE') RETURNING id INTO v_mem14_id;

  INSERT INTO public.members (full_name, unique_member_id, phone_number, status)
  VALUES ('Yordanos Fikru', 'MEM-3005', '+251-925-678901', 'ACTIVE') RETURNING id INTO v_mem15_id;

  -- 3. Assign Members to Groups (Historical Assignments)
  INSERT INTO public.member_group_assignments (member_id, group_id, assignment_type, starts_at)
  VALUES 
    (v_mem1_id, v_group_a_id, 'PERMANENT', now() - interval '60 days'),
    (v_mem2_id, v_group_a_id, 'PERMANENT', now() - interval '60 days'),
    (v_mem3_id, v_group_a_id, 'PERMANENT', now() - interval '60 days'),
    (v_mem4_id, v_group_a_id, 'PERMANENT', now() - interval '60 days'),
    (v_mem5_id, v_group_a_id, 'PERMANENT', now() - interval '60 days'),

    (v_mem6_id, v_group_b_id, 'PERMANENT', now() - interval '45 days'),
    (v_mem7_id, v_group_b_id, 'PERMANENT', now() - interval '45 days'),
    (v_mem8_id, v_group_b_id, 'PERMANENT', now() - interval '45 days'),
    (v_mem9_id, v_group_b_id, 'PERMANENT', now() - interval '45 days'),
    (v_mem10_id, v_group_b_id, 'PERMANENT', now() - interval '45 days'),

    (v_mem11_id, v_group_c_id, 'PERMANENT', now() - interval '30 days'),
    (v_mem12_id, v_group_c_id, 'PERMANENT', now() - interval '30 days'),
    (v_mem13_id, v_group_c_id, 'PERMANENT', now() - interval '30 days'),
    (v_mem14_id, v_group_c_id, 'PERMANENT', now() - interval '30 days'),
    (v_mem15_id, v_group_c_id, 'PERMANENT', now() - interval '30 days');

  -- 4. Assign Group Leaders
  INSERT INTO public.group_leadership_assignments (group_id, member_id, starts_at)
  VALUES 
    (v_group_a_id, v_mem1_id, now() - interval '60 days'),
    (v_group_b_id, v_mem6_id, now() - interval '45 days'),
    (v_group_c_id, v_mem11_id, now() - interval '30 days');

  -- 5. Create Meeting Schedules
  INSERT INTO public.meeting_schedules (group_id, title, schedule_type, start_date, recurrence_rule, status)
  VALUES (
    v_group_a_id,
    'Weekly Savings & Progress Review',
    'RECURRING',
    CURRENT_DATE - interval '14 days',
    '{"frequency":"WEEKLY","interval":1,"days":["WEDNESDAY"],"time":"16:00"}'::jsonb,
    'ACTIVE'
  ) RETURNING id INTO v_sched_a_id;

  INSERT INTO public.meeting_schedules (group_id, title, schedule_type, start_date, recurrence_rule, status)
  VALUES (
    v_group_b_id,
    'Artisan Production & Inventory Check',
    'RECURRING',
    CURRENT_DATE - interval '14 days',
    '{"frequency":"WEEKLY","interval":1,"days":["THURSDAY"],"time":"17:30"}'::jsonb,
    'ACTIVE'
  ) RETURNING id INTO v_sched_b_id;

  INSERT INTO public.meeting_schedules (group_id, title, schedule_type, start_date, recurrence_rule, status)
  VALUES (
    v_group_c_id,
    'Skill Workshops & Leadership Circle',
    'RECURRING',
    CURRENT_DATE - interval '14 days',
    '{"frequency":"WEEKLY","interval":1,"days":["FRIDAY"],"time":"15:00"}'::jsonb,
    'ACTIVE'
  ) RETURNING id INTO v_sched_c_id;

  -- 6. Generate Occurrences
  SELECT public.generate_schedule_occurrences(v_sched_a_id, 45) INTO v_gen_count;
  SELECT public.generate_schedule_occurrences(v_sched_b_id, 45) INTO v_gen_count;
  SELECT public.generate_schedule_occurrences(v_sched_c_id, 45) INTO v_gen_count;

  -- 7. Add Audit Log Entries
  INSERT INTO public.audit_events (event_type, entity_type, reason, new_data)
  VALUES 
    ('SYSTEM_INIT', 'establishment', 'Initial system seed data populated for Govsync platform', jsonb_build_object('groups_created', 3, 'members_created', 15)),
    ('GROUP_CREATED', 'groups', 'Establishment group created', jsonb_build_object('name', 'Addis Unity Women Circle')),
    ('GROUP_CREATED', 'groups', 'Establishment group created', jsonb_build_object('name', 'Hope Artisans & Crafts Group')),
    ('GROUP_CREATED', 'groups', 'Establishment group created', jsonb_build_object('name', 'Sunrise Empowerment Initiative'));

END $$;
