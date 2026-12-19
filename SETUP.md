# WikiNova SEO setup (Cloudflare Pages)
1. Upload everything in this folder to the repo root next to index.html (the new one).
2. On wikinova.uk the site switches to clean URLs (/score, /aspartame). `_redirects` makes those load index.html.
3. Add the site in Google Search Console, submit https://wikinova.uk/sitemap.xml, then use URL Inspection > Request indexing for /, /score, /nova, /decoder, /database.
4. In index.html, point the favicon links at /favicon-48.png and /icon-192.png (Google wants a crawlable file, not a data: link).
5. Ranking #1 for "wikinova", the site name and sitelinks are chosen by Google. These changes give it the right signals; they cannot force it. Backlinks (a GitHub README, social profiles, a Wikipedia/Wikidata entry if notable) help most.
6. Ads: set ADS.client and ADS.slot near the top of the script once AdSense approves wikinova.uk.

## Accounts (Google sign-in + Cloudflare D1)
1. Cloudflare dashboard > Storage & Databases > D1 > Create database, name it `wikinova`.
2. Open the database > Console, paste the contents of `schema.sql` and run it.
3. Workers & Pages > your Pages project > Settings > Bindings > Add > D1 database. Variable name must be `DB`; pick `wikinova`. Add it for Production (and Preview if you use it).
4. Same project > Settings > Variables and Secrets: add `GOOGLE_CLIENT_ID` (plain text) and `GOOGLE_CLIENT_SECRET` (type: Secret).
5. Google Cloud > OAuth client: JavaScript origin `https://wikinova.uk`, redirect URI `https://wikinova.uk/api/auth/google/callback`.
6. Redeploy (push, or Deployments > Retry). Then visit /account and sign in.

### Profile update (usernames, avatars, favourites)
If you already ran `schema.sql`, open the D1 console and run `migrate_002_profile.sql` once. Until you do, sign-in keeps working but usernames, avatars and favourites will not save. Fresh databases: run `schema.sql`, then `migrate_002_profile.sql`.

### Custom profile pictures
Run `migrate_003_avatar_image.sql` once in the D1 console (after `migrate_002_profile.sql`).
