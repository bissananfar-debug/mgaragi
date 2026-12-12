<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep catalog query normalization, filtering and ranking in `src/lib/catalog-search.ts` so UI and regression tests use the same search engine.
- Confirm vehicle compatibility only with explicit verified year-range and engine records; legacy model lists and wildcard entries remain unverified to avoid unsupported fitment claims.
- Seller "Vérifié" badges come only from admin-approved document reviews (`review_vendor_verification` RPC); never toggle `vendors.verified` directly, so every badge is backed by checked ICE/RC documents.
- Resolve external hosting targets and required public configuration through `src/lib/hosting-config.ts`; preserve Lovable's managed preset and check missing configuration before auth/catalog access so incomplete deployments show a safe setup error.
- Keep Facebook ad text parsing (phones, price, title) in `src/lib/fb-import.ts` so the admin importer and tests share one parser.
- External hosts fall back to the build-time public connection values (src/server.ts) so only secret keys need host settings.
- Create a fresh router and QueryClient inside getRouter for every SSR request; shared instances break repeat dehydration and can leak cached data between visitors.
- RLS policies that check another table (vendors <-> products) go through SECURITY DEFINER helpers (owns_vendor, vendor_has_active_products); direct cross-table subqueries looped and broke the store and admin pages.

- VIN lookups require a signed-in caller and use a server-only SHA-256 cache; keep provider decoding separate from verified product fitment.
- Keep VIN provider parsing/cache rules in src/lib/vin-lookup.ts so regression tests share the production rules.
- Images the app shows are bundled files in `src/assets/` (not `.asset.json` CDN pointers), because `/__l5e/` asset URLs only resolve on Lovable hosting and break on Netlify/Vercel.
- Route photo analysis through `photo-provider.server.ts`: use server-only GEMINI_API_KEY when configured, otherwise retain Lovable; never replay failures against another provider to avoid duplicate charges.
