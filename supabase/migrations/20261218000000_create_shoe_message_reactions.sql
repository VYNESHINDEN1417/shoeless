-- One heart reaction per sender for each Shoeshoe message.
CREATE TABLE public.shoe_message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.shoe_messages(id) ON DELETE CASCADE,
  sender_id text NOT NULL CHECK (length(btrim(sender_id)) > 0),
  reaction text NOT NULL DEFAULT 'heart' CHECK (reaction = 'heart'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT shoe_message_reactions_one_per_sender UNIQUE (message_id, sender_id)
);

GRANT SELECT, INSERT, DELETE ON public.shoe_message_reactions TO anon;
GRANT ALL ON public.shoe_message_reactions TO service_role;

ALTER TABLE public.shoe_message_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read shoe message reactions"
  ON public.shoe_message_reactions
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anyone can add shoe message reactions"
  ON public.shoe_message_reactions
  FOR INSERT
  TO anon
  WITH CHECK (
    length(btrim(sender_id)) > 0
    AND reaction = 'heart'
  );

CREATE POLICY "Anyone can remove shoe message reactions"
  ON public.shoe_message_reactions
  FOR DELETE
  TO anon
  USING (length(btrim(sender_id)) > 0);

ALTER PUBLICATION supabase_realtime ADD TABLE public.shoe_message_reactions;
