// Gives every additive and info page its own title, description, canonical, structured data and
// readable text in the first HTML response, so search engines don't depend on running the page's JavaScript.
// The page script still renders the full page over the top. Data comes from scripts/build-seo.js.
import SEO from "./_lib/seo-data.js";

const SITE = "https://wikinova.uk";
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function additiveBody(slug, a) {
  const facts = ["What it is", "Why it is used", "Commonly found in", "Where it comes from"]
    .filter(k => a.ov[k]).map(k => `<h2>${esc(k)}</h2><p>${esc(a.ov[k])}</p>`).join("");
  const rel = a.rel.map(r => `<li><a href="/${r}">${esc(SEO.names[r])}</a></li>`).join("");
  return `<div class="w"><article>
<h1>${esc(a.n)} (${esc(a.e)})</h1>
<p>${esc(a.n)} health effects: WikiNova scores it <strong>${a.s}/100 (${esc(a.band.toLowerCase())})</strong>. ${esc(a.nv.charAt(0).toUpperCase() + a.nv.slice(1))}. ${esc(a.sn)}</p>
${a.al.length ? `<p>Also known as: ${esc(a.al.join(", "))}.</p>` : ""}<h2>Is ${esc(a.n)} UPF?</h2><p>${esc(a.u)}</p>${facts}
${rel ? `<h2>Related additives</h2><ul>${rel}</ul>` : ""}
<p><a href="/database">Browse all ${SEO.order.length} additives</a> · <a href="/score">How scores work</a> · <a href="/nova">UPFs and NOVA</a></p>
</article></div>`;
}

function additiveLd(slug, a, url) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", "@id": url + "#page", url, name: a.t, headline: a.t, description: a.d, inLanguage: "en-GB",
        about: { "@type": "Thing", name: a.n, alternateName: [a.e, ...a.al] },
        isPartOf: { "@id": SITE + "/#website" }, publisher: { "@id": SITE + "/#org" } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "WikiNova", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: "Archive", item: SITE + "/database" },
        { "@type": "ListItem", position: 3, name: a.n, item: url } ] },
    ],
  };
}

export async function onRequestGet({ request, env, next }) {
  const path = decodeURIComponent(new URL(request.url).pathname.replace(/^\/+|\/+$/g, ""));
  const a = SEO.items[path], p = SEO.pages[path];
  if (!a && !p) return next();
  if (path === "" ) return next();
  const url = `${SITE}/${path}`;
  const t = a ? a.t : p[0], d = a ? a.d : p[1];
  const page = await env.ASSETS.fetch(new URL("/", request.url));
  const set = (sel, attr, v) => ({ element: e => e.setAttribute(attr, v) });
  const rw = new HTMLRewriter()
    .on("title", { element: e => e.setInnerContent(t) })
    .on('meta[name="description"]', set(0, "content", d))
    .on('meta[property="og:title"]', set(0, "content", t))
    .on('meta[property="og:description"]', set(0, "content", d))
    .on('meta[name="twitter:title"]', set(0, "content", t))
    .on('meta[name="twitter:description"]', set(0, "content", d))
    .on('meta[property="og:url"]', set(0, "content", url))
    .on('link[rel="canonical"]', set(0, "href", url))
    .on("script#ld", { element: e => e.setInnerContent(JSON.stringify(a ? additiveLd(path, a, url) : { "@context": "https://schema.org", "@type": "WebPage", url, name: t, description: d, isPartOf: { "@id": SITE + "/#website" } }), { html: false }) });
  if (a) rw.on("main#app", { element: e => e.setInnerContent(additiveBody(path, a), { html: true }) });
  const res = new Response(rw.transform(page).body, page);
  res.headers.set("cache-control", "public, max-age=0, must-revalidate");
  return res;
}
