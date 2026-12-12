# Gemini external-host support
- [ ] Add server-only Gemini photo analysis, retaining Lovable analysis when no Gemini key is configured.
- [ ] Test structured suggestions, provider failures and unchanged authentication checks.
- [ ] Confirm live Gemini analysis with the securely supplied key.
- [ ] External deployment waits on the owner adding GEMINI_API_KEY to Netlify and redeploying.

# Current continuation
- [ ] Fix preview/build errors and verify admin product creation and Facebook import.
- [ ] Let sellers edit their store identity, cover image and contact details.
- [ ] Let sellers edit every product field, including photos, price and stock.
- [ ] Add practical multi-post import and connected website/page scanning for admins.
- [ ] Verify private license details, gold verified badges and signed-in workflows.

# Search and compatibility QA
- [x] Correct OEM normalization, matching and ranking.
- [x] Distinguish confirmed compatibility from incomplete sample fitment data; reset vehicle filters safely.
- [x] Run regression tests and verify the search/vehicle flow in the browser.

# Marketplace completion
- [x] Connect sign-in, signup, password recovery and session-aware navigation.
- [x] Connect vendor registration, inventory and public product browsing.
- [x] Connect checkout, buyer details, saved vehicles, order history and returns.
- [x] Add VIN-assisted vehicle selection without unsupported fitment claims.
- [ ] Run regression tests and verify signed-in marketplace workflows.
- [ ] Real card and wallet payments await merchant payment-provider details.

# Garagi upgrade
- [ ] Garagi logo, animated home imagery and car/motorcycle choice.
- [ ] Connect the expanded Moroccan-market vehicle selector.
- [ ] Seller photo upload, AI suggestions and review before publishing.
- [ ] Role-protected content administration.
- [ ] Regression tests and signed-in end-to-end verification.
# Seller verification
- [x] Seller verification request (ICE, RC, phone, private document upload).
- [x] Admin review: view document, approve/refuse with reason, revoke badge.
- [x] Customer sees verified badge with legal name, ICE and verification date.
- [x] Admin sign-in / confirmation / password-reset emails.

# External hosting
- [x] Fix shared SSR router/cache instances and test isolation between requests.
- [x] Select the correct Vercel/Netlify deployment target without changing Lovable publishing.
- [x] Show a clear setup error when hosting configuration is missing.
- [x] Test configuration handling and document external-host setup and limitations.
- [ ] Verify a real external deployment — waits on a linked Vercel/Netlify project and its connection settings; checkout and AI also require external service migration.
- [x] Logo natural size, navy/red palette, Smart FB Importer in admin

# Seller contact and social channels
- [ ] Save and publish Facebook imports through the admin-only database function.
- [ ] Add seller phone/WhatsApp contact fields and customer contact buttons.
- [ ] Add admin-managed social links to the site footer.
- [ ] Update photo analysis to the current AI SDK and verify the seller flow.

# Current VIN and image request
- [x] Remove manufacturer badges from the home image and verify visually.
- [x] Add authenticated VIN lookup with private shared caching and safe manual fallback.
- [x] Test VIN caching and browser search (94 tests and live first/repeated lookup).
- [ ] Comprehensive European identification/fitment awaits a licensed provider subscription.
