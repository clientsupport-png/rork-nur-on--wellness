# NURION Website Studio — Setup, CMS & Client Handoff Guide

## 1. Architecture Overview (100% Free-Tier Stack)

- **Hosting**: Static Vite + React SPA (`nurion/`) deployed on **Vercel** from GitHub (`nurion/vercel.json` handles SPA rewrites, immutable asset caching, and `X-Robots-Tag: noindex, nofollow, noarchive` on `/admin`).
- **Database, Auth, Storage & Edge Function**: **Supabase** (`NurionLife's Project`, project ref `adyqrhnavkudwijnfcvv`, `ap-south-1`).
  - Public visitors read only published CMS editions (`public.cms_published`) and signed URLs for already-published media.
  - Editors sign in at `/admin` using native Supabase Email/Password Auth (`disable_signup=true`, minimum 12-character password), gated by the `public.cms_admins` allowlist.
  - Consultation and contact form submissions call the `submit-consultation` Edge Function, which validates the payload, saves the request to `public.consultation_requests`, and emails the clinic via **Resend**.
- **Email Notifications**: **Resend** (free tier: 3,000 emails/month, 100/day), invoked server-side from `supabase/functions/submit-consultation/index.ts`.
- **Self-Contained Assets**: All bundled photography and videos (`nurion/public/images/*`, `nurion/public/videos/hero-opening-v1.mp4`, `nurion/src/assets/nurion-hour-avc-v1.mp4`) live inside the repository with zero third-party/Rork media links.

## 2. Database & Edge Function State

Migrations applied to `adyqrhnavkudwijnfcvv` (in `supabase/migrations/`):

1. `0001_nurion_cms.sql` — `cms_admins`, `cms_documents`, `cms_published`, `cms_media`, `cms_activity`, private `cms-media` bucket, RLS policies, and `cms_save` / `cms_discard` / `cms_prepare_media_delete` RPCs.
2. `0002_nurion_media_integrity.sql` — media path integrity checks and reference-safe deletion guards.
3. `0003_consultation_requests.sql` — `consultation_requests` table, public insert rule, admin read/update RLS.
4. `0004_nurion_cms_full_and_resend.sql` — raises `cms_save` JSON cap to 1 MB (supports the full 61-service catalogue and Journal articles) and adds `emailed_at` / `email_error` columns to `consultation_requests`.

Edge Function deployed:

- `submit-consultation` (`supabase/functions/submit-consultation/index.ts`) — validates consultation/question requests, enforces the honeypot and length limits, inserts into `public.consultation_requests`, and triggers a Resend email if `RESEND_API_KEY` is configured. If Resend is not yet configured or fails transiently, the submission still succeeds and records `email_error` so no lead is ever lost.

## 3. Activating Resend Email Notifications

1. Create a free Resend account at `https://resend.com`, verify your sending domain (e.g., `nurionlife.com`), and create an API key.
2. In the **Supabase Dashboard** for project `adyqrhnavkudwijnfcvv` → **Edge Functions → Secrets**, add:
   - `RESEND_API_KEY` — your Resend API key (`re_...`)
   - `RESEND_FROM_EMAIL` — verified sender address (e.g., `NURION Lounge <notifications@nurionlife.com>`)
   - `RESEND_TO_EMAIL` — inbox that receives consultation/contact alerts (e.g., `hello@nurionlife.com`; supports comma-separated addresses)
3. Submit a test booking on the website and confirm the badge in `/admin/requests` shows **Emailed**.

## 4. Provisioning Studio Administrators

Public signup is disabled. Provision editors using `nurion/scripts/cms-admin.mjs` with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in a trusted server shell (never expose the service-role key to Vite or Vercel client envs):

```sh
NURION_EDITOR_EMAIL="editor@nurionlife.com" \
NURION_EDITOR_PASSWORD="<strong-12+-char-temp-password>" \
bun nurion/scripts/cms-admin.mjs create

bun nurion/scripts/cms-admin.mjs allow <AUTH_USER_UUID>
bun nurion/scripts/cms-admin.mjs revoke <AUTH_USER_UUID>
```

Have each editor change their temporary password in `/admin/settings` immediately after first sign-in.

## 5. Deploying on Vercel from GitHub

1. Push the repository to GitHub.
2. In **Vercel → Add New Project**, import the GitHub repo and set **Root Directory** to `nurion`.
3. Add these **Environment Variables** in Vercel (Production & Preview):
   - `VITE_SUPABASE_URL` = `https://adyqrhnavkudwijnfcvv.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_Ema_rQx7F0hew9WicC9BzQ_EbB3RIGj`
4. Deploy. `nurion/vercel.json` configures the Vite build (`bun run build`), SPA route rewrites, security headers, and `noindex` headers for `/admin`.
5. (Optional) In **GitHub → Settings → Secrets and variables → Actions**, add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to enable the scheduled read-check workflow.

## 6. What Can Be Edited in `/admin`

Every section of the website is editable in `/admin` with draft saving, private full-page preview, and independent per-area publishing:

- **Homepage** (`/admin/pages`): Opening hero (headline, copy, CTAs, background video & poster), Philosophy & Renewal (including scrolling marquee items), The NURION Hour (film, poster & 4 chapters), Environment gallery, Stories carousel (cards, posters & video clips), Contact section, Closing scene, and 404 page.
- **Inner pages** (`/admin/inner`):
  - **About Us** (`/about`) — hero, symbol story, ethos, beliefs, care steps, philosophy scatter collage, location & closing CTA.
  - **Explore By Concern** (`/concerns`) — all concern groups, cards, images, and destination links.
  - **The Lounge** (`/lounge`) — hero, 5 visit steps, film, 6-photo gallery, and practical visit details.
  - **The NURÍON Journal** (`/blogs` & `/blogs/:slug`) — hero, all articles, cover photos, summaries, and full article bodies (`## ` for headings, `> ` for callout notes, blank lines between paragraphs).
  - **Contact & FAQs** (`/contact`) — hero, contact cards, inquiry form copy & backdrop, and all FAQs.
- **Services** (`/admin/services`): Popular Services cards, the 7 service category pages (`/services/:category`), and all 61 service cards & detail pages (`/services/:category/:slug`) with images, descriptions, and durations.
- **Other website content** (`/admin/other`): Founders & leadership profiles, brand symbol, values & promises, team notes, and journal topics.
- **Navigation & footer** (`/admin/global`): Header links, booking button labels, Dwarka address, telephone, WhatsApp, `hello@nurionlife.com`, social links, and legal labels.
- **SEO & settings** (`/admin/seo`): Page title, meta description, Open Graph title/description/image, and canonical URL.
- **Media library** (`/admin/media`): Upload images (WebP, JPEG, PNG, AVIF, GIF) and videos (MP4, WebM up to 20 MB per direct upload / 50 MB in storage), or attach hosted HTTPS video links.
- **Requests** (`/admin/requests`): View every consultation and contact inquiry, see Resend email delivery status (`Emailed` / `Email pending`), and mark leads as handled.
