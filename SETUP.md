# WikiNova SEO setup (Cloudflare Pages)
1. Upload everything in this folder to the repo root next to index.html (the new one).
2. On wikinova.uk the site switches to clean URLs (/score, /aspartame). `_redirects` makes those load index.html.
3. Add the site in Google Search Console, submit https://wikinova.uk/sitemap.xml, then use URL Inspection > Request indexing for /, /score, /nova, /decoder, /database.
4. In index.html, point the favicon links at /favicon-48.png and /icon-192.png (Google wants a crawlable file, not a data: link).
5. Ranking #1 for "wikinova", the site name and sitelinks are chosen by Google. These changes give it the right signals; they cannot force it. Backlinks (a GitHub README, social profiles, a Wikipedia/Wikidata entry if notable) help most.
6. Ads: set ADS.client and ADS.slot near the top of the script once AdSense approves wikinova.uk.
