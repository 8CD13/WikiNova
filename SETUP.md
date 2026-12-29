# WikiNova SEO setup (Cloudflare Pages)
1. Upload everything in this folder to the repo root next to index.html (the new one).
2. On wikinova.uk the site switches to clean URLs (/score, /aspartame). `_redirects` makes those load index.html.
3. Add the site in Google Search Console, submit https://wikinova.uk/sitemap.xml, then use URL Inspection > Request indexing for /, /score, /nova, /decoder, /database.
4. In index.html, point the favicon links at /favicon-48.png and /icon-192.png (Google wants a crawlable file, not a data: link).
5. Ranking #1 for "wikinova", the site name and sitelinks are chosen by Google. These changes give it the right signals; they cannot force it. Backlinks (a GitHub README, social profiles, a Wikipedia/Wikidata entry if notable) help most.
6. Ads: set ADS.client and ADS.slot near the top of the script once AdSense approves wikinova.uk.

## Accounts (Forever Accounts)
Accounts are Forever Accounts. Sign-in, profiles and deletion live on Forever Hub (https://8cd.org, repo 8CD13/ForeverHub); its README explains how sign-in works.
- The Pages project needs the D1 database `wikinova` bound as `DB` (Settings > Bindings). Forever Hub and Vetted use the same database.
- `functions/api/auth/start.js` sends people to the Hub; `callback.js` swaps the code they return with for a WikiNova session.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are no longer used here: they belong to the Hub.
- Fresh database: run `schema.sql`, `migrate_002_profile.sql` and `migrate_003_avatar_image.sql`, then the Hub's `migrate_001_forever.sql`.
