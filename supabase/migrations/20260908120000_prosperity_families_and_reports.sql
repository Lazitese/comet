-- =====================================================================
-- PROSPERITY FAMILIES & DISCUSSION REPORTS MIGRATION
-- Schema Migration: 20260908120000_prosperity_families_and_reports.sql
-- =====================================================================

-- 1. Enhance Groups
ALTER TABLE public.groups 
  ADD COLUMN IF NOT EXISTS union_name text DEFAULT 'ህብረት 1 (አቃቂ)',
  ADD COLUMN IF NOT EXISTS woreda text DEFAULT 'ወረዳ 04',
  ADD COLUMN IF NOT EXISTS meeting_day text DEFAULT 'ማክሰኞ',
  ADD COLUMN IF NOT EXISTS meeting_time text DEFAULT '10:00 ሰዓት',
  ADD COLUMN IF NOT EXISTS meeting_place text DEFAULT 'የቀበሌ መሰብሰቢያ አዳራሽ';

-- 2. Enhance Members
ALTER TABLE public.members 
  ADD COLUMN IF NOT EXISTS woreda text DEFAULT 'ወረዳ 04',
  ADD COLUMN IF NOT EXISTS gender text DEFAULT 'F' CHECK (gender IN ('M', 'F'));

-- 3. Create Discussion Topics table
CREATE TABLE IF NOT EXISTS public.discussion_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  round_name text DEFAULT '2018 ዓ.ም - ዙር 1',
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'COMPLETED', 'ARCHIVED')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Create Discussion Reports table (adheres to FAMILY REPORT FORMAT.md)
CREATE TABLE IF NOT EXISTS public.discussion_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  topic_id uuid REFERENCES public.discussion_topics(id) ON DELETE SET NULL,
  meeting_id uuid REFERENCES public.meetings(id) ON DELETE SET NULL,
  subcity text NOT NULL DEFAULT 'አቃቂ ቃሊቲ',
  branch text NOT NULL DEFAULT 'የአቃቂ ቃሊቲ ክ/ከተማ ብልጽግና ፓርቲ ሴቶች ክንፍ ቅ/ፅ/ቤት',
  year text NOT NULL DEFAULT '2018 ዓ.ም',
  introduction text DEFAULT 'የቤተሰብ የዉይይት ተሳትፎን በተመለከተ ወቅታዊ የልማትና የመልካም አስተዳደር አጀንዳዎች ተዳስሰዋል።',
  agenda_topic text NOT NULL,
  institution_name text NOT NULL DEFAULT 'ሴቶች ክንፍ',
  families_count integer NOT NULL DEFAULT 1,
  families_discussed integer NOT NULL DEFAULT 1,
  families_not_discussed integer NOT NULL DEFAULT 0,
  members_male_count integer NOT NULL DEFAULT 0,
  members_female_count integer NOT NULL DEFAULT 25,
  members_total_count integer NOT NULL DEFAULT 25,
  discussed_male_count integer NOT NULL DEFAULT 0,
  discussed_female_count integer NOT NULL DEFAULT 23,
  discussed_total_count integer NOT NULL DEFAULT 23,
  not_discussed_male_count integer NOT NULL DEFAULT 0,
  not_discussed_female_count integer NOT NULL DEFAULT 2,
  not_discussed_total_count integer NOT NULL DEFAULT 2,
  main_ideas_strengths text,
  main_ideas_weaknesses text,
  questions_raised text,
  conclusion_agreements text,
  dissenting_opinions text,
  trend_positive text,
  trend_negative text,
  summary text,
  prepared_by text NOT NULL DEFAULT 'ትዕግስት አበበ',
  responsibility_role text NOT NULL DEFAULT 'የቤተሰብ ሰብሳቢ',
  signature text DEFAULT 'VERIFIED_SIGNATURE',
  report_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS & Policies
ALTER TABLE public.discussion_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_reports ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow all on discussion_topics') THEN
    CREATE POLICY "Allow all on discussion_topics" ON public.discussion_topics FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow all on discussion_reports') THEN
    CREATE POLICY "Allow all on discussion_reports" ON public.discussion_reports FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;
