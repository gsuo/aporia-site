drop policy if exists categories_read on public.categories;
create policy categories_read on public.categories for select to anon,authenticated using (is_placeholder = false);
drop policy if exists settings_read on public.site_settings;
create policy settings_read on public.site_settings for select to anon,authenticated using (id = 1);
drop policy if exists aporia_files_read on storage.objects;
create policy aporia_files_read on storage.objects for select to anon,authenticated using (
  bucket_id in ('media','pdfs') and (
    public.is_admin()
    or (bucket_id = 'media' and (
      exists (select 1 from public.articles a where a.cover_path = storage.objects.name and a.status='published' and a.published_at <= now())
      or exists (select 1 from public.thoughts t where t.cover_path = storage.objects.name and t.status='published' and t.published_at <= now())
      or exists (select 1 from public.books b where b.cover_path = storage.objects.name and b.status='published' and b.published_at <= now())
    ))
    or (bucket_id = 'pdfs' and exists (select 1 from public.books b where b.pdf_path = storage.objects.name and b.status='published' and b.published_at <= now()))
  )
);