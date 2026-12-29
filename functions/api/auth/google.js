// GET /api/auth/google -> the sign-in address from before Forever Accounts, still used by pages left open or cached.
export const onRequestGet = ({ request }) => new Response(null, { status: 302, headers: {
  location: new URL(request.url).searchParams.get("next") === "vetted" ? "https://vetted.wikinova.uk/api/auth/start" : "/api/auth/start",
  "cache-control": "no-store"
} });
