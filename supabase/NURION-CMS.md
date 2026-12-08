# NURION website studio — setup and editorial reference

## Ready to use

The studio is at `/admin` on the same website origin. Editors sign in with an individual Supabase email/password account. The original website is the starting edition: no content needs to be seeded or published to preserve it. The managed project `crqdhwpekgtbwlbsvrcu` already has both migrations applied. No permanent editor account was created during testing.

## Setup and administrator access

1. For a **new Supabase project**, enable native email/password Auth, turn off public signup and anonymous sign-in, and require a password of at least 12 characters. Apply `0001_nurion_cms.sql`, then `0002_nurion_media_integrity.sql` from `supabase/migrations/`. They provision the tables, private media bucket, access policies, and publishing and deletion rules. On the managed project, these steps are complete.
2. The web build needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The existing Rork-managed `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are also supported. Use the publishable or legacy anon key, never the service-role key. For a standalone host, serve the built site over HTTPS and rewrite `/admin`, `/admin/*` and other app routes to `index.html`, without rewriting real asset paths. The existing consultation endpoint is separate and unchanged.
3. A trusted project owner provisions editors. On the managed project, run the operator script from the repository root using the server-side Rork environment. Set `NURION_EDITOR_EMAIL` and a unique temporary `NURION_EDITOR_PASSWORD` in a secure shell or private secret store before `create` (never in source, shell history, browser variables or chat). Share the temporary password through a secure channel and have the editor change it in **Admin settings** at first sign-in.

   ```sh
   rork env run -- bun nurion/scripts/cms-admin.mjs create
   rork env run -- bun nurion/scripts/cms-admin.mjs allow AUTH_UUID
   rork env run -- bun nurion/scripts/cms-admin.mjs revoke AUTH_UUID
   ```

   `allow` grants studio access to an existing, confirmed non-anonymous Auth account; `revoke` removes studio access without deleting the account. Outside Rork, use `bun nurion/scripts/cms-admin.mjs …` with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` available only to the trusted server/operator. Remove one-off password secrets after provisioning. Do not add the service-role key to Vite or GitHub Actions. If an editor loses access, the project owner handles the account reset; there is no public registration form.
4. On GitHub, add repository Actions secrets `SUPABASE_URL` (the project URL) and `SUPABASE_PUBLISHABLE_KEY` (publishable or legacy anon key). Once the workflow is on the default branch, enable Actions and manually run **NURION Supabase read check** to verify it. It performs one read of the published-content endpoint daily at approximately 06:17 UTC, with a bounded retry on transient errors. An empty result is healthy. No writes, file upload, content publication, or service key are involved. This is an independent connectivity check, not an uptime guarantee; GitHub schedules can be delayed or disabled, and Supabase controls its own project availability.

## Editing and publishing

- Select a content area, make changes and **Save draft**. The public site still shows its published edition or the original version. Editors can see drafts and recent publication activity in **Overview**. The editor rejects updates from stale revisions: copy any unsaved text you need, reload, and reconcile the latest draft rather than overwriting another editor.
- **Preview** opens the existing website with just that content area's changes layered over the public edition. It requires an allowed session, is valid for 30 minutes in that tab, and cannot be shared by copying the URL. The consultation form does not submit from preview. Allow pop-ups for the site if needed.
- **Publish** updates just that area, after confirmation. Visitors get the updated edition on their next load; no rebuild or redeploy is needed. **Discard draft** restores the current public version or the original content if it has never been published. It does not roll back a published edition. Keep backups if a publication needs to be recoverable.
- **Media library** accepts JPEG, PNG, WebP, AVIF, GIF, MP4 and WebM up to 50 MB, plus hosted HTTPS video links. Direct MP4/WebM links can play in the library; other links open on their host. No live page has a video slot. To replace a public image, upload a new version, select it in the relevant image field, set its description and focus, preview, then publish. The original frame and responsive layout stay fixed. Replacing a file never silently swaps all uses. Remove all draft and live references before deleting an upload.
- Uploaded assets are stored privately. Draft uploads are not listed or signable by anonymous visitors. Signed URLs are temporary bearer links: anyone given the URL can use it until expiration. Do not share draft preview image URLs. Copying an unpublished upload gives you a private studio link that requires administrator sign-in, not a direct file URL. Published uploads can be copied as 15-minute direct links; hosted video URLs are governed by the external host. Use uploads rather than external URLs for confidential draft images. Keep backups of the database and storage objects together; a database-only backup is not a media backup.

## Internal field inventory

Each row describes one independently publishable area; field types and limits are defined in `nurion/src/cms/registry.ts`.

| Area | Editable content | Fixed structure |
| --- | --- | --- |
| Opening scene | Two title lines, descriptor, positioning line, location, scroll label, Explore label and on-page destination, consultation button label | Water, title placement, logo, consultation behavior |
| The symbol | Section label, Saisei name, readings and words for three beats | Glyphs, artwork, beat count and order |
| Our philosophy | Section label, two title lines, three manifesto passages | Water passage and scroll choreography |
| Ideas & categories | Group labels; names and descriptions for three ideas and four categories | Card counts, indices and arrangement |
| Three doors | Section title and label, hint and menu button label; each door's label, name, line, offerings and optional note; three fallback photos | Door IDs/order, water windows, transitions and dialog behavior |
| Service menu | Title, section label, division names, pre-launch and details notes; service names/descriptors, assessment marker, and optional involvement, purpose, expectations, suitability, consultation and practitioner information | Six division slots and letters, their classifications, carousel, clinical disclosure |
| The NURION Hour | Label, title, four stage names/lines/photos | Stage identity, order and timing |
| Care & values | Care headline/lead, five step texts, highlights, three promise texts, values headline and six value texts | Existing steps, promises and value slots |
| People | Label, headline, tone-of-voice label/example, profile checklist, pending notice, two images | No directory, practitioner records or credentials added |
| Environment | Gallery title and six images (arrival, corridor, studio, recovery, treatment and detail) | Gallery positions, arch frames and aspect ratios |
| Journal topics | Label, topic names/lines, pending notice and water image | No articles or separate Journal page |
| Begin a conversation | Two title lines, supporting line and contact image; the invitation also appears in the booking drawer | Booking fields, delivery endpoint, validation and safety copy |
| Closing scene | Title, closing lines and booking button label | Final water scene and booking action |
| Page not found | Two title parts and home button label | Missing-page routing and home destination |
| Navigation & booking | Up to four shared links with labels and destinations, sitewide booking label | Header/menu/footer layout, on-page anchor IDs and booking action |
| Footer & contact details | Tagline, location, column labels, back-to-top label, address/hours values, contact, social and legal labels/destinations | Existing columns and back-to-top action; no new legal pages |
| Shared notices | Concept-image disclaimer and pre-launch footnote | Clinical and consultation safety copy |
| Search & social | Browser title, description, social title/description/image URL and canonical URL | Original HTML fallback and site identity/schema structure |

Repeatable lists support adding, removing and reordering: door offerings (24 per door), services (40 per division), care highlights (8), Journal topics (16), navigation links (4), social channels (6) and legal links (4). Fixed lists expose their text but not their structure. Links accept existing site anchors and appropriate HTTPS, telephone or email destinations. Image fields accept a library asset or HTTPS source with alternative text, horizontal/vertical crop focus, and a concept-image label. Use the private full-page preview to verify the actual crop at each viewport. Supply only verified credentials, prices, durations, service information and public contact details; nothing unconfirmed was added to the site.

## Implementation notes

- Anonymous reads are limited to published content. Supabase row-level policies and protected publishing operations enforce the administrator allowlist independently of the browser. Drafts and published editions are separate; editor actions check the saved revision. Signed public image links are issued only for already published uploads.
- Bundled copy, images and original responsive frames are used if there is no published value or the CMS is unreachable; the website does not require authentication. No new public routes or sections, videos, portfolio profiles, articles or prices were added. Existing copy was retained.
- The look follows the NURION brand deck (PDF): the five-colour palette (Soft Yellow, warm ivory, Blush Pink, Dusty Rose, Deep Brown), DM Serif Display for headings and Instrument Sans for everything else, the wordmark, the emblem and the monogram. The name is spelt as the deck spells it, without an accent. The logo paths in `nurion/src/brand/logo.ts` are a trace of the deck's artwork (`nurion/scripts/trace-logo.py`), not the studio's master files: replace that file when the vector artwork is supplied, then rebuild the water inlay and the icons with `nurion/scripts/build-symbol-sdf.py` and `nurion/scripts/build-icons.py`. The studio at `/admin` uses the same palette and typefaces. The brand's look is not editable from the studio.
- The bundled concept pictures are the earlier set with its indigo re-toned to the deck's Deep Brown by `nurion/scripts/regrade-images.py`, which reads the first-generation files kept in `nurion/brand/imagery-source` and writes `nurion/public/images/<name>_warm.webp`. They are the same rooms and people, still concept art direction, and their descriptions were updated to match. Pictures uploaded through the studio are not re-toned.
- Admin and preview add `noindex` in the browser. If supported by the host, also send `X-Robots-Tag: noindex, nofollow, noarchive` for `/admin` and descendants. Static hosting ships the original HTML metadata: the studio updates browser/runtime tags, not the raw HTML that non-JavaScript crawlers or link unfurlers may read. Update the host's static or server-rendered metadata when these values need to change for those consumers.
- Hosted backend verification passed five groups of checks with disposable accounts, documents and files. The smoke script `nurion/scripts/cms-backend-smoke.mjs --empty-setup` is for an empty setup project only, using the trusted server-side environment. It must not be run against an active editorial workspace. The scheduled read returned HTTP 200 when run directly against the hosted project; the GitHub workflow itself was not run.
- Eight browser checks passed in desktop and emulated mobile Chromium with a mocked Supabase API. They cover login and denied access, draft preview and public refresh, discard, image replacement, uploaded and hosted video previews, private media links, repeated service and navigation edits, the footer, 404, site fallback, doors, booking drawer and carousel. These tests cover the no-WebGL fallback; they are not physical-device, real-GPU, consultation delivery or crawler tests. Static checks and the web build also passed.
