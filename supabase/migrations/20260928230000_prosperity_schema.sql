-- 1. GROUP (Family) ENHANCEMENTS
-- Add missing specific structure from real-world form 06
ALTER TABLE public.groups
ADD COLUMN IF NOT EXISTS subcity text,
ADD COLUMN IF NOT EXISTS woreda text,
ADD COLUMN IF NOT EXISTS union_name text,
ADD COLUMN IF NOT EXISTS family_type text;

-- 2. MEMBER ENHANCEMENTS
-- Add exact fields required for Prosperity Party registration format
ALTER TABLE public.members
ADD COLUMN IF NOT EXISTS grandfather_name text,
ADD COLUMN IF NOT EXISTS gender text CHECK (gender IN ('M', 'F', 'ወ', 'ሴ', 'ሌላ')),
ADD COLUMN IF NOT EXISTS age integer,
ADD COLUMN IF NOT EXISTS ethnicity text,
ADD COLUMN IF NOT EXISTS membership_year text,
ADD COLUMN IF NOT EXISTS membership_level text;

-- 3. ASSIGNMENT ENHANCEMENTS
-- Allow specific tracking of member roles inside the family
ALTER TABLE public.member_group_assignments
ADD COLUMN IF NOT EXISTS role_in_family text DEFAULT 'አባል';
