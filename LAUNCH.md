# Launch guide

Everything needed to put Epixo on your own domain. Commands run in `apps/web`, after `npm ci` and `npx wrangler login`.

## 1. Buy the domain

In the Cloudflare dashboard open **Domain Registration > Register domains**. A domain bought there is ready to use at once. If you buy it somewhere else, add it with **Add a domain** and switch its nameservers to the two Cloudflare shows you.

## 2. Point Epixo at it

In `apps/web/wrangler.jsonc`, with `your-domain.com` as the example:

1. Change `SITE_URL` to `https://your-domain.com`, with no slash at the end.
2. Add this line above `"workers_dev"`:

   ```jsonc
   "routes": [{ "pattern": "your-domain.com", "custom_domain": true }],
   ```

The old `workers.dev` address then forwards to your domain.

## 3. Set up sign-in

Do this after step 2, because each service needs the final address. A button appears on the sign-in page once all its secrets are set, so you can add them one at a time.

| Service | Where | Callback address |
|---|---|---|
| GitHub | [Settings > Developer settings > OAuth Apps](https://github.com/settings/developers) | `https://your-domain.com/api/auth/github/callback` |
| Google | [Google Auth Platform > Clients](https://console.cloud.google.com/auth/clients), type **Web application**. Then publish the app under **Audience**, or only test users can sign in | `https://your-domain.com/api/auth/google/callback` |
| Apple | [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources). Needs a paid Apple Developer membership | `https://your-domain.com/api/auth/apple/callback` |

For Apple, make three things:

1. An **App ID** with **Sign in with Apple** turned on.
2. A **Services ID**, for example `com.your-domain.web`. Turn on Sign in with Apple, choose the App ID, and enter your domain and the callback address.
3. A **Key** with Sign in with Apple turned on. Download the `.p8` file; Apple lets you do that once.

## 4. Add the secrets

Each command asks for the value, so it never ends up in a file or in this repository.

```sh
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put APPLE_CLIENT_ID        # the Services ID
npx wrangler secret put APPLE_TEAM_ID          # ten characters, top right of the Apple developer site
npx wrangler secret put APPLE_KEY_ID           # shown next to the key
npx wrangler secret put APPLE_PRIVATE_KEY < AuthKey_XXXXXXXXXX.p8
npx wrangler secret put ANTHROPIC_API_KEY      # optional: turns on AI design
```

## 5. Publish

```sh
npm run deploy
```

This builds the site, updates the database and publishes. Run it again whenever `main` changes.

Or let Cloudflare publish every push to `main`. In the dashboard, open **Workers & Pages > epixo > Settings > Builds > Connect**, choose this repository, and set:

- Root directory: `apps/web`
- Build command: `npm run cf:build`
- Deploy command: `npx opennextjs-cloudflare deploy`

This does not update the database. When a push adds a file to `apps/web/migrations/`, run `npx wrangler d1 migrations apply DB --remote` in `apps/web` before you push.

Then check the live site:

```sh
node scripts/smoke.mjs https://your-domain.com
```

Open the site, sign in with each service, save a project and publish it.

## 6. Turn on Cloudflare's own protection

These need your own domain and are free. In the dashboard, open the domain:

- **Security > Settings**: turn on **Bot Fight Mode**. If Claude or ChatGPT then fails to connect through `/connect`, turn it off again: it can block AI apps, and the free plan has no exceptions.
- **SSL/TLS > Edge Certificates**: turn on **Always Use HTTPS**.
- **DNS > Settings**: turn on **DNSSEC**.

Turn on two-factor sign-in for Cloudflare, GitHub, Google and Apple. Whoever controls those accounts controls the site.

## Limits you can change

These are in `vars` in `wrangler.jsonc`.

| Setting | What it does |
|---|---|
| `FREE_AI_CREDITS` | AI requests each new account gets |
| `AI_DAILY_LIMIT` | AI requests the whole site may make in a day, which caps your bill |
| `ADMIN_GITHUB_IDS` | GitHub account numbers that can hide posts and delete comments |
| `SIGN_IN` | `admins` lets only the accounts above sign in. Change it to `open` when anyone may join |
