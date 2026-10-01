-- Update GROUPS (Families) to match Prosperity Party structure
ALTER TABLE public.groups
ADD COLUMN IF NOT EXISTS subcity text,
ADD COLUMN IF NOT EXISTS woreda text,
ADD COLUMN IF NOT EXISTS union_name text, -- ህብረት
ADD COLUMN IF NOT EXISTS family_type text; -- መሀበራዊ መሰረት / ዓይነት

-- Update MEMBERS to match Form 06 Structure
ALTER TABLE public.members
ADD COLUMN IF NOT EXISTS grandfather_name text,
ADD COLUMN IF NOT EXISTS gender text,
ADD COLUMN IF NOT EXISTS age integer,
ADD COLUMN IF NOT EXISTS ethnicity text,
ADD COLUMN IF NOT EXISTS membership_year text,
ADD COLUMN IF NOT EXISTS membership_level text;

-- Update ASSIGNMENTS to include exact specific roles
ALTER TABLE public.member_group_assignments
ADD COLUMN IF NOT EXISTS role_in_family text DEFAULT 'አባል'; -- አባል, የቤተሰብ ሰባሳቢ, ም/ሰብሰብ, ህ/ ፀሀፊ, ገንዘብ ያዥ

-- Update SEED DATA (Kasanchis Family Block 4-6)
DO $$
DECLARE
  v_group_id uuid;
  v_mem1 uuid;
  v_mem2 uuid;
  v_mem3 uuid;
  v_mem4 uuid;
  v_mem5 uuid;
  v_mem6 uuid;
  v_mem7 uuid;
  v_mem8 uuid;
  v_mem9 uuid;
  v_mem10 uuid;
  v_mem11 uuid;
  v_mem12 uuid;
  v_mem13 uuid;
BEGIN
  -- Create the Kasanchis Group
  INSERT INTO public.groups (name, description, status, subcity, woreda, union_name, family_type)
  VALUES ('ራዕይ ብሎክ4-6', 'ክ/ከተማ ወረዳ 13 ህብረቱ ካሳናቺስ', 'ACTIVE', 'አዲስ አበባ', '13', 'ካሳናቺስ', 'ሴት መኖሪያ')
  RETURNING id INTO v_group_id;

  -- Create Members
  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ማህሌት እንዳልካቸው', 'መኮንን', '0985388985', 'F', 23, 'አማራ', '2016', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem1;
  
  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ሰራ መሃሪ', 'ኪሮስ', '0925129812', 'F', 24, 'አማራ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem2;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ፈኖስ አቡሌ', 'በልቻ', '0974096770', 'F', 20, 'ኦሮሞ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem3;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ዋጋዬ ማሙዬ', 'እስጥፋኖስ', '0920947000', 'F', 22, 'ኦሮሞ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem4;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ህይወት ብርሀኑ', 'ታደሰ', '0913851449', 'F', 20, 'ኦሮሞ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem5;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ትርንጎ በጎዬ', 'ሞላ', '0987614809', 'F', 26, 'ኦሮሞ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem6;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ዙልፋ ያሲስ', 'ከድር', '0933941555', 'F', 23, 'አማራ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem7;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ዙሪያሽ ዘለቀ', 'ኮሬ', '0921780672', 'F', 30, 'ኦሮሞ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem8;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ፍቅርተ ታረቅኝ', 'ብርሀኑ', '0926960772', 'F', 25, 'ኦሮሞ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem9;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('አሰስካለ ኑሬ', 'ፌኔት', '0953964540', 'F', 24, 'ኦሮሞ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem10;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ዘነብ ቢልልኝ', 'ነጋ', '0935863343', 'F', 22, 'ኦሮሞ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem11;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('የሺእመቤት አንዳርጌ', 'በላይ', '0934566939', 'F', 36, 'አማራ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem12;

  INSERT INTO public.members (full_name, grandfather_name, phone_number, gender, age, ethnicity, membership_year, membership_level, status)
  VALUES ('ዮዲት ፀጋዬ', 'እሸቱ', '0921778689', 'F', 34, 'አማራ', '2014', 'መካከለኛ', 'ACTIVE') RETURNING id INTO v_mem13;

  -- Assign Members to Group with Roles
  INSERT INTO public.member_group_assignments (member_id, group_id, role_in_family) VALUES 
    (v_mem1, v_group_id, 'የቤተሰብ ሰባሳቢ'),
    (v_mem2, v_group_id, 'ም/ሰብሰብ'),
    (v_mem3, v_group_id, 'ህ/ ፀሀፊ'),
    (v_mem4, v_group_id, 'ገንዘብ ያዥ'),
    (v_mem5, v_group_id, 'አባል'),
    (v_mem6, v_group_id, 'አባል'),
    (v_mem7, v_group_id, 'አባል'),
    (v_mem8, v_group_id, 'አባል'),
    (v_mem9, v_group_id, 'አባል'),
    (v_mem10, v_group_id, 'አባል'),
    (v_mem11, v_group_id, 'አባል'),
    (v_mem12, v_group_id, 'አባል'),
    (v_mem13, v_group_id, 'አባል');

  -- Also make the coordinator the technical Leader for the app
  INSERT INTO public.group_leadership_assignments (group_id, member_id) VALUES (v_group_id, v_mem1);

END $$;
