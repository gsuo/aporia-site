import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { uploadLimit } from "@/lib/domain/upload";
import { recordPayload, type ContentRecord, type ContentTable } from "@/lib/domain/admin-record";
export { contentTables, type ContentRecord, type ContentTable } from "@/lib/domain/admin-record";
export async function adminAllowed() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return false;
  const result = await supabase.rpc("is_admin");
  return result.data === true;
}
export async function adminRows(table: ContentTable) {
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as unknown as ContentRecord[];
}
export async function saveRecord(table: ContentTable, row: ContentRecord) {
  const payload = recordPayload(row);
  const result =
    table === "articles"
      ? await supabase
          .from("articles")
          .upsert(payload as Database["public"]["Tables"]["articles"]["Insert"])
          .select()
          .single()
      : table === "thoughts"
        ? await supabase
            .from("thoughts")
            .upsert(payload as Database["public"]["Tables"]["thoughts"]["Insert"])
            .select()
            .single()
        : table === "practices"
          ? await supabase
              .from("practices")
              .upsert(payload as Database["public"]["Tables"]["practices"]["Insert"])
              .select()
              .single()
          : table === "books"
            ? await supabase
                .from("books")
                .upsert(payload as Database["public"]["Tables"]["books"]["Insert"])
                .select()
                .single()
            : table === "categories"
              ? await supabase
                  .from("categories")
                  .upsert(payload as Database["public"]["Tables"]["categories"]["Insert"])
                  .select()
                  .single()
              : await supabase
                  .from("series")
                  .upsert(payload as Database["public"]["Tables"]["series"]["Insert"])
                  .select()
                  .single();
  if (result.error) throw new Error(result.error.message);
  return result.data as unknown as ContentRecord;
}
export async function deleteRecords(table: ContentTable, ids: string[]) {
  const { error } = await supabase.from(table).delete().in("id", ids);
  if (error) throw new Error(error.message);
}
export async function uploadFile(file: File, bucket: "media" | "pdfs") {
  const max = uploadLimit(file.type, bucket);
  if (file.size > max) throw new Error(`File too large (${max / 1024 / 1024} MB maximum).`);
  if (bucket === "pdfs" && file.type !== "application/pdf") throw new Error("Choose a PDF file.");
  if (bucket === "media" && !/^(image|video|audio)\//.test(file.type))
    throw new Error("Choose an image, video or audio file.");
  const path = crypto.randomUUID() + "-" + file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
  const { error } = await supabase.storage.from(bucket).upload(path, file);
  if (error) throw new Error(error.message);
  const signed = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (signed.error) throw new Error(signed.error.message);
  return { path, url: signed.data.signedUrl };
}
