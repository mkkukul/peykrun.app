/**
 * OAuth exchange and activity proxy. The Strava client secret stays here.
 * Deploy with `npx wrangler deploy` from this folder after the secrets in the README.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return cors(new Response(null, { status: 204 }), request, env);
    if (url.pathname === "/authorize") return authorize(url, env);
    if (url.pathname === "/callback") return callback(url, env);
    if (url.pathname === "/refresh" && request.method === "POST") return refresh(request, env);
    if (url.pathname === "/activities" && request.method === "GET") return activities(request, env);
    return new Response("Peykrun Strava worker", { status: 200 });
  },
};

function authorize(url, env) {
  const back = safeReturn(url.searchParams.get("return"), env.ALLOWED_ORIGIN);
  const dest = new URL("https://www.strava.com/oauth/authorize");
  dest.searchParams.set("client_id", env.STRAVA_CLIENT_ID);
  dest.searchParams.set("redirect_uri", `${url.origin}/callback`);
  dest.searchParams.set("response_type", "code");
  dest.searchParams.set("approval_prompt", "auto");
  dest.searchParams.set("scope", "activity:read");
  dest.searchParams.set("state", back);
  return Response.redirect(dest.toString(), 302);
}

async function callback(url, env) {
  const back = safeReturn(url.searchParams.get("state"), env.ALLOWED_ORIGIN);
  const code = url.searchParams.get("code");
  if (!code) return Response.redirect(back, 302);
  const token = await exchange(env, { code, grant_type: "authorization_code" });
  const dest = new URL(back);
  const hash = new URLSearchParams({
    strava_access: token.access_token,
    strava_refresh: token.refresh_token,
    strava_expires: String(token.expires_at),
  });
  dest.hash = hash.toString();
  return Response.redirect(dest.toString(), 302);
}

async function refresh(request, env) {
  const body = await request.json().catch(() => ({}));
  if (!body.refresh_token) return cors(Response.json({ error: "refresh_token gerekli" }, { status: 400 }), request, env);
  const token = await exchange(env, { refresh_token: body.refresh_token, grant_type: "refresh_token" });
  return cors(
    Response.json({ access_token: token.access_token, refresh_token: token.refresh_token, expires_at: token.expires_at }),
    request,
    env,
  );
}

async function activities(request, env) {
  const header = request.headers.get("Authorization") || "";
  const upstream = await fetch("https://www.strava.com/api/v3/athlete/activities?per_page=30", {
    headers: { Authorization: header },
  });
  if (!upstream.ok) return cors(Response.json({ error: "Strava aktiviteleri alınamadı" }, { status: upstream.status }), request, env);
  const list = await upstream.json();
  const runs = (Array.isArray(list) ? list : [])
    .filter((item) => item && (item.type === "Run" || item.sport_type === "Run" || item.sport_type === "TrailRun"))
    .map((item) => ({
      id: item.id,
      ad: item.name || "Koşu",
      tarih: String(item.start_date || "").slice(0, 10),
      km: Math.round((Number(item.distance) || 0) / 10) / 100,
      dPlusM: item.total_elevation_gain == null ? null : Math.round(Number(item.total_elevation_gain)),
      sureDk: item.moving_time == null ? null : Math.max(1, Math.round(Number(item.moving_time) / 60)),
    }));
  return cors(Response.json(runs), request, env);
}

async function exchange(env, fields) {
  const body = new URLSearchParams({
    client_id: env.STRAVA_CLIENT_ID,
    client_secret: env.STRAVA_CLIENT_SECRET,
    ...fields,
  });
  const response = await fetch("https://www.strava.com/oauth/token", { method: "POST", body });
  if (!response.ok) throw new Error("Strava token alınamadı");
  return response.json();
}

function safeReturn(value, allowed) {
  const fallback = allowed && allowed !== "*" ? allowed : "https://peykrun.vercel.app/";
  if (!value) return fallback;
  try {
    const url = new URL(value);
    if (allowed && allowed !== "*" && url.origin !== new URL(allowed).origin) return fallback;
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return fallback;
    return url.origin + url.pathname;
  } catch {
    return fallback;
  }
}

function cors(response, request, env) {
  const headers = new Headers(response.headers);
  const origin = request.headers.get("Origin");
  const allowed = env.ALLOWED_ORIGIN || "*";
  headers.set("Access-Control-Allow-Origin", allowed === "*" ? origin || "*" : allowed);
  headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set("Vary", "Origin");
  return new Response(response.body, { status: response.status, headers });
}
