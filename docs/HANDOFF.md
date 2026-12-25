# Modtech website handoff

This repository contains the complete website source, local images, database migrations and hosting
configuration. Website images live under `public/` and `src/assets/`; keep both directories when
copying or extracting the project.

## Start locally

1. Install Node.js 22.
2. Copy `.env.example` to `.env.local` and add the project credentials supplied through a secure
   channel.
3. Run `npm ci`.
4. Run `npm run dev` for development, or `npm run build && npm start` for the production server.

Do not add `.env.local` to a ZIP, Git repository or email attachment. Values prefixed with `VITE_`
are browser-visible. Supabase service-role, Brevo and database credentials must remain server-only.

## Database and authentication

Apply the SQL files in `drizzle/migrations/` in number order. For a new migration, set
`DATABASE_URL` locally and use, for example:

```sh
npm run db:migrate:file -- 0006_product_sections.sql
```

In the Supabase dashboard, set the production Site URL and redirect URLs, disable public sign-up,
set email OTP expiry to 3,600 seconds, create the first Auth user and sign in once to claim the first
administrator role. See `AUTH_SETUP.md` and `CRM_SETUP.md` in this directory.

## Admin media uploads and activity log

Apply `0016_site_media_storage.sql` (public `site-media` storage bucket for admin image and video
uploads) and `0017_admin_activity_log.sql` (audit trail of who changed what, and when). Until they are
applied, uploads show a setup message and the Activity Log tab shows a setup notice; everything else
keeps working. Admin > Overview > System health shows whether both are ready.

- Website Content > Home · Images: division card and section photos on the Home page.
- Website Content > Divisions: division names, descriptions and capability lists.
- Website Content > Background videos: YouTube link or uploaded MP4 plus poster image for the
  Machines, Divisions and About heroes.
- Products: main image, gallery (upload, reorder, captions), specifications and model tables.
- Activity Log (Super Admin only): every create, update and delete with old and new values; export CSV.

## Images and email logo

- Browser images are bundled from `public/` and `src/assets/` during the build. They do not need a
  separate image server.
- The email logo must use a full public HTTPS URL in Admin > Email Settings because Gmail and other
  mail clients cannot read an image from the project ZIP or a localhost path.
- If the email logo URL is empty or unavailable, the templates show the styled MODTECH text mark.
- The desktop home hero includes `public/modtech-automation-hero.mp4`. Mobile devices and visitors
  who prefer reduced motion use its poster image instead of downloading the video.

## Hosting

This is a full-stack TanStack Start app. Use Node hosting, Docker, Vercel, Netlify or Cloudflare
Workers and add the environment variables in the provider dashboard. Static-only hosting cannot run
OTP, password reset, enquiries, email delivery or the admin area. Follow `DEPLOYMENT.md` for exact
commands and provider files.

After deployment, test a public enquiry, customer acknowledgement, admin notification, OTP,
password reset, invitation and each staff role from the production domain.

Run `npm run test:catalogue -- https://YOUR-DOMAIN` after deployment to verify every published
machine page, product image, SEO title, overview, application/specification section and 404 response.

## Migration 0018: profile guard and hidden built-in products

Run `drizzle/migrations/0018_profile_guard_hidden_products.sql` in the Supabase SQL editor.

- Team members can no longer re-activate themselves or change their sign-in email through the
  "own profile write" policy. Super admins and the app server are unaffected.
- `hidden_product_slugs()` lets visitors' browsers learn which products are unpublished, so
  unpublishing a built-in catalogue machine in the admin actually hides it on the website. Until the
  migration runs, unpublished built-in machines stay visible.
