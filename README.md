# Tixie

Tixie turns a photo into a boarding-pass-style memory ticket. Vite serves the HTML, CSS, and vanilla JavaScript. Supabase handles accounts, ticket metadata, and private photos.

## Run locally

1. Copy `.env.example` to `.env.local` and set the Supabase project URL and publishable key.
2. Run `npm ci`, then `npm run dev`.
3. Open `http://localhost:5173`. Use `npm run build` to prepare the static site for deployment.

Guests save tickets in the current browser. Signing in opens the account gallery. Use **Import tickets from this browser** to copy local tickets to your account. Ticket previews and PNG downloads are rendered in the browser.

## Deploy to Cloudflare Pages

The production site is [tixie.pages.dev](https://tixie.pages.dev/). To update the existing Pages project, build locally with the hosted Supabase settings in `.env.local`, then upload the build using Wrangler.

```sh
npm run build
npx wrangler pages deploy dist --project-name tixie --branch main
```

For a workstation without a Wrangler session, run `npx wrangler login --scopes account:read user:read pages:write` first. Supabase Auth already allows the production callback and the local development callbacks.

The [Cloudflare Pages workflow](./.github/workflows/cloudflare-pages.yml) can also deploy the existing project on pushes to `main`. Configure these under the GitHub repository's **Settings → Secrets and variables → Actions**:

- Variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `CLOUDFLARE_ACCOUNT_ID`.
- Secret `CLOUDFLARE_API_TOKEN`, with **Cloudflare Pages Edit** access scoped to the Cloudflare account that owns this project.

The workflow builds from the GitHub variables. Keep the deploy token in GitHub Actions secrets.

## Supabase setup

Apply the versioned SQL in [supabase/migrations](./supabase/migrations) when setting up a new Supabase project. The migration creates the owner-scoped `tickets` table and private `tixie-photos` bucket. Browser configuration uses the publishable key.

In Supabase Auth, set the Site URL to your app's origin and allow redirects to its `auth.html` route, including callback query parameters. Local development uses `http://localhost:5173/auth.html**` and `http://127.0.0.1:5173/auth.html**`. Set the production Site URL and allow the corresponding HTTPS callback when deploying.

Tixie's hosted project allows email-and-password signup with **Confirm email** turned off. Signup can start a session immediately, and the email address is unverified. Configure custom SMTP in Supabase Auth for public password recovery or if you turn email confirmation back on. Supabase's built-in sender is limited to team addresses.
