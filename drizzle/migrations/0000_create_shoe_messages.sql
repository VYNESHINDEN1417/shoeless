CREATE TABLE public.shoe_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content text NOT NULL CHECK (length(btrim(content)) > 0),
  shoe_id smallint NULL CHECK (shoe_id IS NULL OR shoe_id BETWEEN 1 AND 8),
  sender_id text NOT NULL CHECK (length(btrim(sender_id)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.shoe_messages TO anon;
GRANT ALL ON public.shoe_messages TO service_role;
ALTER TABLE public.shoe_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read shoe messages"
  ON public.shoe_messages
  FOR SELECT
  TO anon
  USING (true);
CREATE POLICY "Anyone can add shoe messages"
  ON public.shoe_messages
  FOR INSERT
  TO anon
  WITH CHECK (
    length(btrim(content)) > 0
    AND length(btrim(sender_id)) > 0
    AND (shoe_id IS NULL OR shoe_id BETWEEN 1 AND 8)
  );
ALTER PUBLICATION supabase_realtime ADD TABLE public.shoe_messages;