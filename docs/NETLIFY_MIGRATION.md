# Netlify migration readiness

**Status: prepared, not connected or deployed (verified 6 December 2026).** This file records a cost-conscious migration path for NOIR VAULT. It does not claim that a Netlify account exists, that the repository has been connected there, or that the production domain has moved.

## Why Netlify is the candidate

- Netlify states on its official platform FAQ that the Free plan has no restriction on commercial use, including products that charge customers. Keep hosted Checkout external (Stripe-hosted) and do not build an in-site card-data form. https://www.netlify.com/platform/
- Its current Next.js adapter is based on OpenNext and supports Next.js 13.5+; the app's Next.js 15 App Router, server rendering, middleware, route handlers, and `next/image` are within the documented feature set.
- The Free plan is limited to 300 credits per month with a hard stop and no auto-recharge. Branch deploys/Deploy Previews cost 0 credits; a production deployment costs 15 credits. Current metering also includes 20 credits per GB of outbound bandwidth, 10 credits per GB-hour of compute, and 2 credits per 10,000 web requests. If credits run out, the project pauses until the next monthly reset or a paid plan is selected. https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/ https://docs.netlify.com/manage/accounts-and-billing/billing/resume-paused-projects/

**Important for a streaming product:** use Netlify for the application, pages, API routes, and small web assets only. Do not upload movie or episode files to Netlify as a media CDN. Large media delivery needs an authorized media host/CDN and its own rights, cost, and bandwidth review. Images and other assets served by Netlify still count as outbound bandwidth.

## Build configuration

The root `netlify.toml` sets the build command and Node.js 22. Netlify's current Next.js adapter is automatically applied; do not pin the legacy `@netlify/plugin-nextjs` plugin unless a future compatibility investigation specifically requires it.

## Environment variables to configure in Netlify

Add values in the site's environment-variable settings. Never commit secret values to GitHub or place server secrets in a `NEXT_PUBLIC_*` variable.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Existing Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable/anon key used by the browser |
| `SUPABASE_SECRET_KEY` | Preferred server-only Supabase secret key; `SUPABASE_SERVICE_ROLE_KEY` remains a server-only compatibility fallback |
| `NEXT_PUBLIC_SITE_URL` | Final HTTPS Netlify URL initially; change to the verified custom domain after it is attached |
| `STRIPE_SECRET_KEY` | Test-mode secret key only; Preview/development only, never Production |
| `STRIPE_TEST_SUPABASE_PROJECT_REF` | Required isolated Supabase project reference for Stripe Test; it must differ from Production and match `NEXT_PUBLIC_SUPABASE_URL` |
| `STRIPE_WEBHOOK_SECRET` | Test-mode signing secret for the Stripe webhook |
| `STRIPE_PRICE_ID` | Test-mode monthly price identifier; checkout remains blocked until verified Premium inventory exists |
| `CRON_SECRET` | Keep available for the existing protected sync API if scheduled import functions are added later |

Do not copy secret values into this document. Do not set any Stripe live key. Stripe Test Checkout, portal, and webhook are deliberately disabled in Vercel/Netlify Production; test webhooks must never write to the Production Supabase database.

## Safe first deployment: branch deploy only\n\n- Connect the repo to a separate Netlify site intended for Staging.\n- Enable a branch deploy for `staging/noir-vault`; do not choose the old `main` branch as the preview source and do not attach the user's custom domain.\n- Use the Branch Deploy environment-variable context and only the Supabase Staging URL plus its publishable/anon key and the exact branch-deploy site URL.\n- Do not add `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, Stripe keys, `CRON_SECRET`, or production variables to this site. The public catalog works with the Staging anon key and RLS. Checkout must remain closed.\n- Netlify defines branch deploys as a non-production context; the code supports only Stripe Test in an isolated Preview/deploy-preview or branch-deploy context and explicitly rejects production. With no Stripe variables set, no test Checkout can be created.\n\n## Required post-deploy configuration

1. Connect the GitHub repository `cruzgalindocamiloandres574-droid/Kingold` to a Netlify site on the Free plan. Confirm the account and team remain on the Free plan with no paid add-ons or auto-recharge.
2. Configure the environment variables above before publishing the first usable deployment. The final `NEXT_PUBLIC_SITE_URL` is not known until Netlify assigns the site URL.
3. In Supabase Auth URL Configuration, set the Site URL to the new HTTPS production URL and add both exact application callbacks to the allowed Redirect URLs: `https://<netlify-site-host>/auth/confirm` (the current email-confirmation flow used by registration and resend) and `https://<netlify-site-host>/auth/callback` (the retained callback route for OAuth/compatible flows). Add both corresponding custom-domain URLs only after that domain has been verified.
4. In Stripe **test mode only**, update the webhook endpoint to `https://<netlify-site-host>/api/stripe-webhook` and retain the existing event subscriptions documented in the README. Store the new test signing secret as `STRIPE_WEBHOOK_SECRET`.
5. Test the production URL before changing DNS or removing the existing Vercel deployment. Keep the Vercel URL as a rollback reference until the new site passes the checks below.
6. Attach the domain already owned by the project only after its exact hostname is confirmed. Do not purchase a new domain.

## Scheduled catalogue imports

The existing `vercel.json` defines Vercel Cron jobs for Wikidata/Wikimedia Commons and LibriVox. Those jobs do **not** become Netlify Scheduled Functions automatically.

Do not enable migrated scheduled imports at the first Netlify deploy. Netlify Scheduled Functions have a 30-second execution limit, while the existing LibriVox importer currently requests batches of 500 with a 35-second upstream timeout, and the movie importer allows a 28-second upstream query plus Commons image lookup. The current work can exceed Netlify's scheduled-function limit. Keep manual import through the admin panel until batches and timeouts are redesigned and tested below that limit.

## Release smoke-test checklist

- [ ] Home page and all category catalog endpoints return successfully.
- [ ] Registration, login, logout, password-reset request, Supabase callback, and password update work with real test accounts and inbox messages.
- [ ] A normal account cannot open the admin panel or perform catalog writes.
- [ ] The real admin account can open the panel and import metadata without enabling unlicensed playback.
- [ ] A user's library and watch progress remain isolated to that user.
- [ ] A known, rights-cleared media source plays on Android and desktop; unsupported or unverified titles remain external-only or unavailable.
- [ ] `/api/checkout` remains closed while there are zero Premium records with rights evidence.
- [ ] Stripe test webhook signature validation and subscription state sync work; no live charges are enabled.
- [ ] `robots.txt`, `sitemap.xml`, metadata, and the canonical site URL refer to the new public host.
- [ ] Netlify usage remains below the 300-credit hard limit; media files are not served through Netlify.

## Rollback and launch gates

Do not change DNS, delete the Vercel project, activate Stripe Live, or advertise paid access until the smoke tests pass, the legal/business disclosures are completed with the real business details, and the exact media rights are documented. Netlify Free is a low-cost starting point, not a streaming-media CDN or an availability SLA.
\n\n## Current branch and account verification — 6 December 2026\n\n- The verified app source is `staging/noir-vault`, commit `986b1fe649351af84e32acfa40c4bd408cc9c619`. The `netlify.toml` at repository root sets `npm run build` and Node.js 22. Netlify's Next.js adapter is auto-applied for Next.js 13.5+; no legacy plugin is pinned.\n- The connected Vercel team is on Hobby, which Vercel limits to personal/non-commercial use. The Netlify Free plan is a possible commercial-compatible alternative, but it has only 300 credits/month and a hard pause at the limit. No Netlify account has been connected through this session.\n- Do not merge to `main`, change DNS, assign the custom domain, delete Vercel, or enable any paid features until the branch deployment has passed the full smoke-test checklist and the account owner approves the hosting move.\n
