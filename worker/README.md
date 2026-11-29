# JuanFi Portal API

Small Cloudflare Worker behind the donate-to-download flow on `/tools/juanfi-portal/`.

## Setup (once)
```bash
cd worker
npx wrangler login
npx wrangler kv namespace create PORTAL_KV     # paste the id into wrangler.toml
npx wrangler secret put KOFI_TOKEN             # Ko-fi > Settings > API > Verification token
npx wrangler secret put ZIP_PASSWORD           # the password of your ZIP
npx wrangler secret put HASH_SALT              # any long random text
```
Put the ZIP somewhere the Worker can read it, **not** in the website repo:
- **R2 (recommended):** `npx wrangler r2 bucket create juanfi-portal`, upload the ZIP as `juanfi-portal.zip`, then uncomment the `[[r2_buckets]]` block.
- **Private GitHub repo:** set `FILE_URL` in `wrangler.toml` and run `npx wrangler secret put FILE_AUTH` with `Bearer <token>`.

Then `npx wrangler deploy`.

## Ko-fi
Ko-fi > Settings > API > Webhook URL: `https://api.pinoytechie.lol/kofi-webhook`

## Rules built in
- Link lives 30 minutes, works only in the browser that claimed it (cookie), 2 downloads max.
- Each donation can get up to 3 new links (a new one cancels the old one).
- The email is stored only as a salted hash. Nothing about the buyer is kept after 24 hours.
- Rotate `ZIP_PASSWORD` (and re-zip) if it was ever shared in public.
