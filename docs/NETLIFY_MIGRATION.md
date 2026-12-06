# Netlify migration readiness

**Status: prepared, not connected or deployed (verified 6 December 2026).** This document records a possible $0 Staging evaluation. It does not claim that a Netlify account exists, that the repository has been connected, or that the production domain has moved.

## Why Netlify is the candidate

- Netlify's official platform FAQ says the Free plan has no restriction on commercial use, including products that charge customers. Use Stripe-hosted Checkout if a paid product is launched; do not collect card details in NOIR VAULT. https://www.netlify.com/platform/
- Netlify's current Next.js adapter is based on OpenNext, supports Next.js 13.5+, and automatically provisions functions for SSR and route handlers plus an Edge Function for middleware. The documented feature table lists App Router, middleware, route handlers, SSR, and image optimization as supported. https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/
- Free includes 300 monthly credits with a hard cap and no automatic recharge. Creating a branch deploy/Deploy Preview does not incur the production-deployment charge; a published production deploy costs 15 credits. However, **requests, compute, and bandwidth consumed by a branch deploy are still metered**. Web-request metering explicitly includes branch deploys and Deploy Previews. Requests cost 2 credits per 10,000, bandwidth 20 credits per GB, and compute 10 credits per GB-hour. https://www.netlify.com/pricing/ https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/
- If the Free account reaches the 300-credit limit, projects are paused until the next monthly reset; Free cannot purchase extra credits. This can interrupt service and is not an uptime guarantee. https://docs.netlify.com/manage/accounts-and-billing/billing/resume-paused-projects/
- The Free plan limits the team to one owner. The Git repository is public, so Git contributors can deploy without extra paid seats under the current pricing table. Recheck that plan details at account creation. https://www.netlify.com/pricing/

**Important for a streaming product:** use Netlify for the application, pages, API routes, and modest web assets only. Do not upload movie or episode files to Netlify as a media CDN. Large media delivery needs an authorized media host/CDN and its own rights, cost, and bandwidth review. Images and other assets served by Netlify still count toward bandwidth.

## Build configuration and compatibility

The root netlify.toml sets the build command to npm run build and Node.js 22. Netlify's current Next.js adapter is automatically applied; do not pin the legacy @netlify/plugin-nextjs plugin.

Netlify documents a 60-second synchronous execution limit for ordinary serverless functions and 30 seconds for Scheduled Functions. Its Next.js adapter provisions function handling for route handlers. NOIR VAULT's manual catalog imports currently have upstream timeouts of 35 seconds (LibriVox) and 28 seconds (Wikidata), before allowing for database work and other provider requests. That is close enough to the synchronous ceiling that each importer needs a controlled timing test before being treated as reliable on Netlify. Scheduled importers must remain disabled; their current workloads can exceed the 30-second Scheduled Function limit. https://docs.netlify.com/build/functions/configuration/ https://docs.netlify.com/build/functions/scheduled-functions/

## Safe first deployment: Staging branch only

- Connect the repo to a **separate Netlify site intended for Staging**.
- Enable a Branch Deploy for staging/noir-vault; do not choose the old main branch as the test source and do not attach the custom domain.
- Use the Branch Deploy environment-variable context and only the Supabase Staging URL, its publishable/anon key, and the exact branch-deploy site URL.
- Do not add SUPABASE_SECRET_KEY, SUPABASE_SERVICE_ROLE_KEY, Stripe keys, CRON_SECRET, or Production variables to this first site. The public catalog should use the Staging publishable key and Supabase RLS. Checkout stays closed.
- Keep this branch deployment available only for testing. Netlify's branch deploys use a separate deployment context, but compute, requests, and bandwidth still consume credits.
- No Vercel settings, domain, DNS, production project, or Stripe Live configuration are changed by this evaluation.

Branch deploy settings and branch-specific environment contexts are configured in Netlify under Project configuration → Developer settings → Continuous deployment → Branches and deploy contexts. https://docs.netlify.com/deploy/deploy-types/branch-deploys/ https://docs.netlify.com/build/environment-variables/overview/

## Environment variables for later, separate stages

Never commit secret values to GitHub or place server secrets in NEXT_PUBLIC_* variables.

| Variable | Purpose |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Supabase project URL for the target environment |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Publishable/anon key for that same Supabase project |
| NEXT_PUBLIC_SITE_URL | Exact HTTPS URL for the current deployment context |
| SUPABASE_SECRET_KEY | Server-only key, only when a reviewed feature actually needs privileged database access |
| SUPABASE_SERVICE_ROLE_KEY | Legacy server-only fallback; never configure in a browser-visible context |
| STRIPE_SECRET_KEY | Test-mode key only for a dedicated isolated test deployment; never Live |
| STRIPE_TEST_SUPABASE_PROJECT_REF | Explicit isolated Supabase project ref matching the test Supabase URL and not Production |
| STRIPE_WEBHOOK_SECRET | Stripe test webhook signing secret, only if test webhook flow is separately tested |
| STRIPE_PRICE_ID | Test monthly price ID, only if test Checkout is later enabled |
| CRON_SECRET | Independent environment secret, only if a tested scheduled task is later enabled |

Do not add these private or payment variables in the first Staging branch deploy. Do not copy Production secrets. The current Stripe test-config helper explicitly rejects Production and requires a distinct Supabase project before any Stripe Test capability can activate.

## Post-deploy checks before considering Production

1. Confirm the Netlify account stays on Free, no add-ons or paid features are enabled, and auto-recharge is not enabled.
2. Confirm the site is a Branch Deploy for staging/noir-vault, not a Production deployment.
3. Configure only the Staging Supabase publishable URL/key and branch-deploy NEXT_PUBLIC_SITE_URL.
4. Check that the root page and /api/catalog?page=1 respond correctly.
5. Test login, logout, registration and email callbacks with a real test account you control. The Staging administrator must first be created by the owner using docs/STAGING_ADMIN_BOOTSTRAP.md.
6. Confirm anonymous users cannot open or write to admin endpoints.
7. Test each official PeerTube embed on Android and desktop for real playback, sound, seeking, and stability.
8. Time each manual import request before considering it usable on Netlify. Do not schedule imports; Scheduled Functions are limited to 30 seconds and the current batch settings may exceed that.
9. Confirm user library and playback progress are isolated by Supabase RLS.
10. Leave /api/checkout closed while there are no Premium records with independently verified commercial rights. No Stripe test secrets are needed for the first Staging pass.
11. Verify robots.txt, sitemap.xml, metadata, and canonical URL before any public production migration.
12. Monitor credit consumption, including branch-deploy traffic, bandwidth, and function compute. Stop the test before reaching the hard Free limit.

## Scheduled catalogue imports

The existing vercel.json contains Vercel Cron definitions for Wikidata/Wikimedia Commons and LibriVox. Those do **not** automatically become Netlify Scheduled Functions.

Do not activate the imports on Netlify at first deploy. Netlify Scheduled Functions have a 30-second limit and only run on published deploys; Deploy Previews and Branch Deploys do not automatically trigger them. The existing upstream timeouts and batch sizes need a separate redesign and controlled testing. https://docs.netlify.com/build/functions/scheduled-functions/

## Rollback and launch gates

Keep Vercel Staging intact while evaluating Netlify. Do not change DNS, attach the custom domain, delete the Vercel project, or promote any new Production build until all tests pass and the account owner explicitly authorizes the hosting migration.

A hosting migration alone does not clear the legal/business blockers: real operator details, Colombian privacy and consumer disclosures, rights for each audiovisual/audio component, and a commercial rights review remain necessary. The current catalog has six available open-film embeds, not a large licensed commercial library. NOIR VAULT is not ready to sell subscriptions.

## Search indexing safety for Branch Deploys

The application now fails closed for indexing: it only allows indexing when every configured platform context identifies itself as Production. Vercel Preview and Netlify Branch Deploy/Deploy Preview contexts receive noindex metadata, their title pages use the same noindex policy, and the generated sitemap is empty. The preview robots.txt allows crawlers to fetch public pages so they can read the noindex directive, while still disallowing account and API paths. Do not add any Preview or Branch Deploy host to a public sitemap or search-console property.
