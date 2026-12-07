# TECH 07

Mobile and laptop repairs and electronics catalogue for Sonu Negi’s shop at Gaur City Center. The application uses Next.js App Router, TypeScript, MongoDB and ImageKit. Storefront and administrator forms use Next.js Server Actions. No separate application server or writable runtime filesystem is required.

## Local setup

1. Install Node.js 22.18 or later, npm and access to a MongoDB deployment.
2. Run `npm ci`. Copy `.env.example` to `.env.local` and fill in the connection details.
3. Run `npm run migrate` to create the MongoDB indexes. Run `npm run seed` to add the sample catalogue and services. The seed never overwrites an existing record with the same key.
4. Set a private `ADMIN_EMAIL` and unique `ADMIN_PASSWORD` of at least 15 characters in `.env.local` or the local process environment. Run `npm run admin:create` against the intended database. Remove the two onboarding variables when finished. Existing administrator credentials are preserved on re-run.
5. Run `npm run dev`, open the public site and sign in at `/admin/login`.

A local MongoDB instance can use `mongodb://127.0.0.1:27017`. To connect Atlas, create a separate database and application account with read and write access to that database. Configure Atlas network access for the actual Vercel egress or use the connectivity options available on your Atlas and Vercel plans. Use the Atlas `mongodb+srv://` connection string as `MONGODB_URI`. Keep setup and QA data in separate databases.

With no MongoDB URI, the storefront displays bundled sample entries and forms report that submissions and login are unavailable. A configured database is the source of truth for all storefront and admin content.

## Administrator workspace

Open `/admin/login` on your local or deployed site (for example, `https://your-domain.com/admin/login`). The `/admin` route redirects unauthenticated visitors there. There are no default credentials or public registration; create your first administrator using the onboarding command above.

After signing in, the dashboard displays real catalogue and repair counts, quick actions, catalogue readiness checks and recent repairs/enquiries. The sidebar links to products, brands, categories, services, repairs, enquiries, media, settings and activity. Use the “View site” button to inspect the storefront without losing your place. Product changes are persisted in MongoDB and become visible to customers when published.

If the login page reports that it is not configured, set the MongoDB environment variables and redeploy (or restart the local server), then create the administrator against that same database. Never add an administrator password or MongoDB connection string to Git.

## ImageKit and catalogue setup

- Use your standard `https://ik.imagekit.io/<id>` endpoint and set `IMAGEKIT_URL_ENDPOINT` and `IMAGEKIT_PRIVATE_KEY` server-side.
- Catalogue, service and logo uploads go into `/tech07/catalogue`. Upload the approved transparent TECH 07 logo in **Media**, then select it in **Settings**. The bundled branding is a text fallback.
- Product photos can be uploaded from individual product forms or selected from the existing media library. Use photos approved for the exact product. The demo catalogue shows a photo placeholder until an image is uploaded.
- Repair photos go into `/tech07/repair-private` with ImageKit’s private-file flag. Staff open them through an admin-only route that issues a two-minute signed link. Use a dedicated ImageKit account with no unsigned named transformations that can serve private assets. Confirm that the unsigned repair photo URL returns an access error before launch. Keep these links within the team.
- The server accepts JPEG, PNG and WebP, strips image metadata through re-encoding, and limits each file to 3.5 MB. Keep a multipart submission under 4 MB overall.
- Use the admin CSV export as the import template. Import creates up to 200 new products at a time and rejects existing SKUs or slugs. Images, specifications and variants use JSON arrays in CSV. Media URLs must already be in the library. Empty price and stock values remain unconfirmed. Archived products can be restored as drafts.
- Confirm the shop’s contact information, opening hours, website terms and privacy text before launch. Remove the demo flag only after the owner confirms each listing.

## Vercel and a custom domain

1. Import the GitHub repository into Vercel with the Next.js preset and Node.js 22 or later.
2. Set `MONGODB_URI`, `MONGODB_DB`, `IMAGEKIT_URL_ENDPOINT`, `IMAGEKIT_PRIVATE_KEY` and `SITE_URL` for the Production environment. Use separate preview credentials and a separate database. Leave onboarding credentials out of Vercel.
3. Run migration, seed and first-admin creation from a trusted machine against the production database before serving the store.
4. Set `SITE_URL` to the production HTTPS origin. Add your custom domain under Vercel project **Settings → Domains**. Use the DNS records Vercel shows for that domain and redeploy after adjusting `SITE_URL`.
5. Check the deployment’s canonical URLs, sitemap, contact links, private attachments and administrator access with the account owner.

## Persistence and security

MongoDB collections hold products, services, brands, categories, settings, repairs, enquiries, media, administrator profiles, sessions, rate limits and activity. Products embed variants and image references. Repair status history and private notes are updated atomically with the repair record. MongoDB indexes enforce uniqueness and expire sessions and rate-limit records. The standalone MongoDB setup needs no replica-set transactions.

Passwords are salted and hashed with scrypt. The server stores hashes of random session tokens and checks the administrator role and session expiry on protected pages and actions. The admin export and repair image routes check authorization independently. Public submissions are validated and rate-limited, and mutations enforce same-origin requests. Private repair and enquiry records have no public read route. Business data and secrets stay on the server.

### Security administration

Use **Security** in the admin sidebar or open `/admin/security`. Change your password there; all existing sessions become invalid immediately. New sessions expire after 30 minutes of inactivity or eight hours total. Existing legacy passwords are automatically upgraded to stronger scrypt parameters at successful login. Administrators must sign in again after deploying this update.

Set `SITE_URL` to the exact HTTPS origin of the deployed website, without a subpath. Vercel deployment URLs are also recognized using its system environment variables. For a local production smoke test, use the exact loopback URL and port. The application rejects other origins for mutations. On Vercel enable the system environment variables and verify trusted proxy behavior.

See [SECURITY.md](SECURITY.md) for the OWASP Top 10:2025 review and production launch checklist.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run security:audit`, `npm run build` and `npm run test:security-http`. The Playwright smoke test in `tests/storefront.mjs` uses a running app and a freshly seeded disposable MongoDB database. Set `QA_BASE_URL`, `QA_ADMIN_EMAIL` and `QA_ADMIN_PASSWORD` in the test process and run `node tests/storefront.mjs`. Install a Chromium runtime with `npx playwright install chromium` if needed. The script creates and archives a test product and leaves the synthetic repair and enquiry in the disposable database. ImageKit verification uses the owner’s configured service.

The repair workbench photo is illustrative. It does not depict the shop or its staff. The legacy Lovable-managed schema files are independent of the current MongoDB setup.
