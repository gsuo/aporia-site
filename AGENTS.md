<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Enforce sole-administrator identity through the database authorization function and confirmed Auth identity plus an admin record; client checks must never grant privileges.
- Keep TanStack Start routing and pinned framework versions; locale-prefixed public leaf routes share editorial components, not an alternate router.
- Use Cloud tables through a dedicated data layer and pure source domain helpers; public reads are server functions and admin writes obey admin-only RLS.
- Preserve the prototype stylesheet and procedural art as reference assets; rich content is rendered from structured JSON with safe links.
- Keep session handling and lazy-loaded editing tools inside the separate admin surface, not the public reader, to avoid loading private tooling during reading.
- Batch reader scroll and pointer work with requestAnimationFrame; use visibility-managed looping MP4 for ambient scenes while retaining prototype interface transitions to keep mobile scrolling lightweight.
- Keep admin record defaults and payload transforms in pure domain helpers, I/O in the data layer, and settings/cover/help views in focused components so feature changes stay local.
- Reset inherited reader positioning and animation on admin controls; decorative reader class names must never position workspace tools.
- Resolve stored cover/PDF paths on public reads into fresh signed URLs; persisted editor preview URLs are not permanent publication URLs.
- Select the Nitro Netlify Functions preset only on external Netlify builds and proxy asset-pointer paths to the verified media origin; the Lovable sandbox retains its managed target.
