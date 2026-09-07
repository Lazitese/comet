-- Add avatar_url to profiles and members
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS avatar_url text;

-- Add policies for existing notifications table to allow updates and inserts
CREATE POLICY "Notifications update own" ON public.notifications 
  FOR UPDATE USING (recipient_id = auth.uid());

CREATE POLICY "Notifications insert authenticated" ON public.notifications 
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create storage bucket for avatars
INSERT INTO storage.buckets (id, name, public) 
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for avatars
CREATE POLICY "Avatar images are publicly accessible." ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "Anyone can upload an avatar." ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');

CREATE POLICY "Anyone can update their avatar." ON storage.objects
  FOR UPDATE USING (bucket_id = 'avatars' AND auth.role() = 'authenticated');
