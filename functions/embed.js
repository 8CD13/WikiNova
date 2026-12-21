// /embed: the decoder on its own, shown by the browser extension in a panel beside a supermarket page.
// Same page as the site, minus ad and consent scripts (ads must not run inside an extension's frame).
export async function onRequestGet({ request, env }) {
  const page = await env.ASSETS.fetch(new URL("/", request.url));
  const out = new HTMLRewriter()
    .on('script[src*="googlesyndication"], script[src*="fundingchoicesmessages"]', { element: (e) => e.remove() })
    .transform(page);
  const res = new Response(out.body, out);
  res.headers.set("x-robots-tag", "noindex");
  res.headers.set("cache-control", "no-cache");
  return res;
}
