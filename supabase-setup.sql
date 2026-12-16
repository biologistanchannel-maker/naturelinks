insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'naturelinks-media',
  'naturelinks-media',
  true,
  20971520,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.research_pdfs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  storage_path text not null unique
    check (storage_path ~ '^research/[A-Za-z0-9-]+[.]pdf$'),
  created_at timestamptz not null default now()
);

alter table public.research_pdfs enable row level security;
grant select on public.research_pdfs to anon, authenticated;
grant insert, delete on public.research_pdfs to authenticated;

drop policy if exists "Public can read research PDF records" on public.research_pdfs;
create policy "Public can read research PDF records"
on public.research_pdfs for select to anon, authenticated
using (true);

drop policy if exists "Admins can add research PDF records" on public.research_pdfs;
create policy "Admins can add research PDF records"
on public.research_pdfs for insert to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete research PDF records" on public.research_pdfs;
create policy "Admins can delete research PDF records"
on public.research_pdfs for delete to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Public can read Naturelinks media" on storage.objects;
create policy "Public can read Naturelinks media"
on storage.objects for select to anon, authenticated
using (bucket_id = 'naturelinks-media');

drop policy if exists "Admins can upload Naturelinks media" on storage.objects;
create policy "Admins can upload Naturelinks media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'naturelinks-media'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  and (
    (
      name ~ '^research/[A-Za-z0-9-]+[.]pdf$'
      and metadata ->> 'mimetype' = 'application/pdf'
      and coalesce((metadata ->> 'size')::bigint, 0) <= 20971520
    )
    or
    (
      name ~ '^species-images/[fa][0-9]+$'
      and metadata ->> 'mimetype' in ('image/jpeg', 'image/png', 'image/webp')
      and coalesce((metadata ->> 'size')::bigint, 0) <= 10485760
    )
  )
);

drop policy if exists "Admins can replace Naturelinks media" on storage.objects;
create policy "Admins can replace Naturelinks media"
on storage.objects for update to authenticated
using (
  bucket_id = 'naturelinks-media'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
)
with check (
  bucket_id = 'naturelinks-media'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  and (
    (
      name ~ '^research/[A-Za-z0-9-]+[.]pdf$'
      and metadata ->> 'mimetype' = 'application/pdf'
      and coalesce((metadata ->> 'size')::bigint, 0) <= 20971520
    )
    or
    (
      name ~ '^species-images/[fa][0-9]+$'
      and metadata ->> 'mimetype' in ('image/jpeg', 'image/png', 'image/webp')
      and coalesce((metadata ->> 'size')::bigint, 0) <= 10485760
    )
  )
);

drop policy if exists "Admins can delete Naturelinks media" on storage.objects;
create policy "Admins can delete Naturelinks media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'naturelinks-media'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
