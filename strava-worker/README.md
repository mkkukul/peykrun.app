# Strava worker

This folder is a small Cloudflare Worker. It exchanges the Strava OAuth code and refresh token, then proxies recent runs. The static Peykrun site never sees the client secret. Vercel Hobby is not used for this piece.

The site button stays **Yakında** until `public/strava.json` has both `workerUrl` and `clientId`. Nothing here is deployed for you.

## What you create

1. A free Cloudflare account and a Worker. From this folder, after Node is installed: `npx wrangler login` then `npx wrangler deploy`. Note the `https://….workers.dev` URL.
2. A Strava API application at [https://www.strava.com/settings/api](https://www.strava.com/settings/api).
   - Application name: Peykrun.
   - Category: Training.
   - Authorization Callback Domain: the worker host only, for example `peykrun-strava.<account>.workers.dev`. No path, no `https://`.
   - The worker sends athletes to `https://<that-host>/callback`. That host must be the callback domain.
3. Copy the numeric Client ID and the Client Secret. Do not commit the secret.
4. Tell the worker the three values (Wrangler secrets, not a file):

```bash
npx wrangler secret put STRAVA_CLIENT_ID
npx wrangler secret put STRAVA_CLIENT_SECRET
npx wrangler secret put ALLOWED_ORIGIN
```

`ALLOWED_ORIGIN` is the site origin, for example `https://peykrun.vercel.app`. The worker refuses to send tokens to any other origin.

5. In the Peykrun project, edit `public/strava.json`:

```json
{
  "workerUrl": "https://peykrun-strava.<account>.workers.dev",
  "clientId": "12345"
}
```

6. Rebuild and redeploy the static site (`npm run build`, then upload `dist/` plus `vercel.json`). The button becomes **Strava'yı bağla**.

Scope requested: `activity:read`. Runs are copied into the training log in this browser only. Disconnect clears that browser's token.
