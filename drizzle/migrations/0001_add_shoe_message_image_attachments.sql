ALTER TABLE public.shoe_messages
  ADD COLUMN attachment_path text;

COMMENT ON COLUMN public.shoe_messages.attachment_path IS 'Optional path to a private image attachment stored in shoe-attachments.';

CREATE POLICY "Anyone can read shoe attachments"
  ON storage.objects
  FOR SELECT
  TO anon
  USING (
    bucket_id = 'shoe-attachments'
    AND name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
  );

CREATE POLICY "Anyone can upload shoe attachments"
  ON storage.objects
  FOR INSERT
  TO anon
  WITH CHECK (
    bucket_id = 'shoe-attachments'
    AND name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
  );