// www.wikinova.uk duplicates wikinova.uk: send it (path and query kept) to the one canonical host with a permanent redirect.
export async function onRequest({ request, next }) {
  const u = new URL(request.url);
  if (u.hostname === "www.wikinova.uk") {
    u.hostname = "wikinova.uk";
    u.protocol = "https:";
    return Response.redirect(u.toString(), 301);
  }
  return next();
}
