-- Add detailed administrative location fields to meetings table
ALTER TABLE public.meetings
ADD COLUMN IF NOT EXISTS region text,
ADD COLUMN IF NOT EXISTS city text,
ADD COLUMN IF NOT EXISTS sub_city text,
ADD COLUMN IF NOT EXISTS woreda text,
ADD COLUMN IF NOT EXISTS kebele text,
ADD COLUMN IF NOT EXISTS location_source text,
ADD COLUMN IF NOT EXISTS location_resolved_at timestamptz;

-- Add fallback fields to groups for defaults
ALTER TABLE public.groups
ADD COLUMN IF NOT EXISTS default_region text,
ADD COLUMN IF NOT EXISTS default_city text,
ADD COLUMN IF NOT EXISTS default_sub_city text,
ADD COLUMN IF NOT EXISTS default_woreda text,
ADD COLUMN IF NOT EXISTS default_kebele text;
