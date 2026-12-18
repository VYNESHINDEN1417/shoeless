create or replace function public.get_shoe_conversation_size()
returns table (
  database_bytes bigint,
  attachment_bytes bigint,
  total_bytes bigint
)
language sql
stable
security invoker
set search_path = ''
as $function$
  with message_storage as (
    select
      pg_catalog.pg_total_relation_size('public.shoe_messages'::pg_catalog.regclass)::bigint as bytes
  ),
  conversation_attachments as (
    select distinct sm.attachment_path as object_name
    from public.shoe_messages as sm
    where sm.attachment_path is not null
  ),
  attachment_storage as (
    select
      coalesce(
        sum(
          case
            when so.metadata ->> 'size' ~ '^[0-9]+$'
              then (so.metadata ->> 'size')::bigint
            else 0
          end
        ),
        0
      )::bigint as file_bytes
    from storage.objects as so
    inner join conversation_attachments as ca
      on ca.object_name = so.name
    where so.bucket_id = 'shoe-attachments'
  )
  select
    message_storage.bytes,
    attachment_storage.file_bytes,
    message_storage.bytes + attachment_storage.file_bytes
  from message_storage
  cross join attachment_storage;
$function$;

revoke all on function public.get_shoe_conversation_size() from public;
grant execute on function public.get_shoe_conversation_size() to anon, authenticated;
