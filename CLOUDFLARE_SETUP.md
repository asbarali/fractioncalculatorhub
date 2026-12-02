# fractioncalculatorhub.com: build and deploy notes

## What each phase added
- **Phase 1 (first zip):** Astro 5 static site; 13 calculators (fraction, simplify, mixed number, decimal to fraction, fraction to decimal, compare, partial fractions, LCM, GCF, prime factorization, LCD, ratio, hypotenuse); engine + SVG visuals; 22 guides (10 live, 12 scheduled); logo, full favicon set, OG images; sitemap index + pages + guides, llms.txt, robots.txt, `_headers`, `_redirects`; About, Editorial Policy, Author, Contact (Web3Forms), Disclaimer, Terms, Privacy, 404.
- **Phase 2 (this zip):** Percentage Calculator (4 modes); 28 more guides (total 50); two-a-day timed publishing (morning + evening, exact times in PUBLISH_SCHEDULE.md); hourly "is a guide due?" GitHub Action; trailing-slash redirects; /404/ page; `engines`, `verify` and `postbuild` scripts.

## Deploy
1. Push to GitHub (never commit `.env`).
2. Cloudflare Pages: Framework Astro, build `npm run build`, output `dist`, Node 20+.
3. Env vars: PUBLIC_WEB3FORMS_KEY (Web3Forms key for the contact destination email), optional PUBLIC_TURNSTILE_SITEKEY.
4. Custom domain fractioncalculatorhub.com (apex primary, www to apex 301).
5. Pages > Settings > Builds > Deploy hooks: create a hook, save the URL as GitHub secret CLOUDFLARE_DEPLOY_HOOK.
6. Submit https://fractioncalculatorhub.com/sitemap.xml in Google Search Console and Bing Webmaster.

## Scheduled publishing
Each guide has an exact `pubDate` (ISO date-time with +05:00). A build only includes guides whose time has passed. The workflow `.github/workflows/daily-build.yml` runs hourly and triggers the deploy hook only when more guides are due than the live sitemap shows, or — if Cloudflare blocks that fetch — more than the last known count saved in Actions cache (seeded from `.due-state/state.json`). A blocked sitemap is unknown, not zero, so it does not rebuild every hour. One build still runs when a new guide comes due, even if several hours were skipped. Manual run: Actions > Scheduled publish > Run workflow (tick "force" to rebuild anyway). To move or add a guide, edit its `pubDate` in `src/content/guides/*.md`.

## Checks
`npm install && npm run build && npm run verify` must finish with `problems: 0`. `npm run build` also copies the 404 page to `/404/` (postbuild).

## Known limits
Partial fractions supports distinct and repeated linear factors only (the FAQ says so). Quadratic factors are not implemented.
