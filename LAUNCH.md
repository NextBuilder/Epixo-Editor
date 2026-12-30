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
npx wrangler secret put DATA_KEY               # at least 32 random letters and numbers, to lock the dashboard, two-factor and backups
```

Without `DATA_KEY`, the dashboard stays closed, no backups are made and `/api/health` answers `not ok`. When the key changes, older backups cannot be opened and two-factor is set up again, so pick one before you start and keep a copy of it in a password manager.

## 5. Publish

```sh
npm run deploy
```

This builds the site, updates the database and publishes. Run it again whenever `main` changes.

Or let Cloudflare publish every push to `main`. In the dashboard, open **Workers & Pages > epixo > Settings > Builds > Connect**, choose this repository, and set:

- Root directory: `apps/web`
- Build command: `npm run cf:build`
- Deploy command: `npx opennextjs-cloudflare deploy`

This does not update the database. When a push adds a file to `apps/web/migrations/`, run `npx wrangler d1 migrations apply DB --remote` in `apps/web` **before** you push, or pages that need the new tables stop working.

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
| `OWNER_GITHUB_ID` | The GitHub account number of the one owner. Nothing in the dashboard or the database can change who that is |
| `OWNER_GOOGLE_ID` | The number of the one Google account the owner may sign in with as well. Settings shows it the first time the owner tries to link one |
| `SIGN_IN` | `owner` lets only the owner sign in, and `open` lets anyone join. The switch in the dashboard comes first |

## The owner dashboard

Sign in and open **Admin** from your picture, or go to `/admin`. The first time, it asks you to sign in once more and scan a code with an authenticator app. Save the recovery codes it gives you.

Only the owner can open it, and there are no other admins. Everyone else gets the page any made-up address gives. It is checked on the server for every page and every change.

Every new sign-in to the owner account shows up under the bell, with the time, the country and the browser.

**Lost your phone and your recovery codes?** Remove the two-factor row from the database, which takes access to the Cloudflare account, then set it up again:

```sh
npx wrangler d1 execute DB --remote --command "DELETE FROM two_factor WHERE user_id = (SELECT id FROM users WHERE github_id = 'YOUR_GITHUB_NUMBER')"
```

**Restoring a backup.** A downloaded backup puts back whatever is missing and leaves everything else as it is:

```sh
npx wrangler d1 execute DB --remote --file epixo-2026-12-25.sql
```

To undo a bad change instead, use Cloudflare's own copies, which go back at least 7 days: `npx wrangler d1 time-travel restore DB --timestamp 2026-12-25T10:00:00Z`.
