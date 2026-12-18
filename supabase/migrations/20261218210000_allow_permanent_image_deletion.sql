-- Allow the two Shoeless participants (who use the anon client) to permanently
-- remove image messages and their corresponding Storage objects.
-- Text-only messages remain protected from this delete policy.
grant delete on table public.shoe_messages to anon;

drop policy if exists "Shoeless participants can permanently delete image messages" on public.shoe_messages;
create policy "Shoeless participants can permanently delete image messages"
  on public.shoe_messages
  for delete
  to anon
  using (attachment_path is not null);

grant delete on table storage.objects to anon;

drop policy if exists "Shoeless participants can permanently delete attached images" on storage.objects;
create policy "Shoeless participants can permanently delete attached images"
  on storage.objects
  for delete
  to anon
  using (
    bucket_id = 'shoe-attachments'
    and exists (
      select 1
      from public.shoe_messages as sm
      where sm.attachment_path = storage.objects.name
    )
  );
