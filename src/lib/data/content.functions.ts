import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import type { Article, Thought, Practice, Book, Category, Series } from '@/lib/domain/types';

const getContentJson = createServerFn({ method: 'GET' }).handler(async () => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  const client = createClient<Database>(process.env['SUPABASE_URL']!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => { const headers = new Headers(init?.headers); if (headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization'); headers.set('apikey', key); return fetch(input, { ...init, headers }); } },
  });
  const results = await Promise.all([
    client.from('articles').select('*').eq('is_placeholder',false).order('published_at', { ascending: false }),
    client.from('thoughts').select('*').eq('is_placeholder',false).order('published_at', { ascending: false }),
    client.from('practices').select('*').eq('is_placeholder',false).order('sort_order'), client.from('books').select('*').eq('is_placeholder',false).order('sort_order'),
    client.from('categories').select('*').eq('is_placeholder',false).order('sort_order'), client.from('series').select('*').eq('is_placeholder',false).order('sort_order'),
    client.from('site_settings').select('settings').eq('id', 1).maybeSingle(),
  ]);
  for (const result of results) if (result.error) throw new Error(result.error.message);
  // Resolve persisted storage paths on every public read, rather than serving an
  // expired admin preview URL. Only rows already allowed by public RLS reach here.
  const articles = await Promise.all((results[0].data ?? []).map(async row => {
    if (!row.cover_path) return row;
    const signed = await client.storage.from('media').createSignedUrl(row.cover_path, 3600);
    if (signed.error) throw new Error(signed.error.message);
    return { ...row, cover_url: signed.data.signedUrl };
  }));
  const books = await Promise.all((results[3].data ?? []).map(async row => {
    const cover = row.cover_path ? await client.storage.from('media').createSignedUrl(row.cover_path, 3600) : null;
    const pdf = row.pdf_path ? await client.storage.from('pdfs').createSignedUrl(row.pdf_path, 3600) : null;
    if (cover?.error) throw new Error(cover.error.message);
    if (pdf?.error) throw new Error(pdf.error.message);
    return { ...row, cover_url: cover?.data?.signedUrl ?? row.cover_url, pdf_url: pdf?.data?.signedUrl ?? row.pdf_url };
  }));
  return JSON.stringify({ articles, thoughts: results[1].data, practices: results[2].data, books, categories: results[4].data, series: results[5].data, settings: results[6].data?.settings });
});

export interface JournalContent { articles:Article[];thoughts:Thought[];practices:Practice[];books:Book[];categories:Category[];series:Series[];settings?:Record<string,unknown>; }
export async function getContent():Promise<JournalContent> { return JSON.parse(await getContentJson()) as JournalContent; }