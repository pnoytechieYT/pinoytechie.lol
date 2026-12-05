# Pinoy Techie downloads API

One small Cloudflare Worker behind every "donate to download" tool on the site (today: `/tools/juanfi-portal/` and `/tools/grabvid/`).
Each file is a **product** listed in `wrangler.toml` > `PRODUCTS`.

## Setup (once)
```bash
cd worker
npx wrangler login
npx wrangler secret put KOFI_TOKEN                   # Ko-fi > Settings > API > Verification token
npx wrangler secret put HASH_SALT                    # any long random text
npx wrangler secret put ZIP_PASSWORD_JUANFI_PORTAL   # the password of the JuanFi ZIP
npx wrangler secret put ZIP_PASSWORD_GRABVID         # the password of the GrabVid ZIP
```
`ZIP_PASSWORD` (the old single secret) still works as the fallback for any product without its own password,
so an existing deployment keeps running after updating.

Where the file lives (set per product in `PRODUCTS`):
- **External link (Google Drive etc.):** `fileUrl`. For a private GitHub repo use `npx wrangler secret put FILE_AUTH_<ID>` with `Bearer <token>`.
- **R2 (recommended for many files):** `npx wrangler r2 bucket create juanfi-portal`, upload the files, uncomment the `[[r2_buckets]]` block, and set `r2Key` on each product.

Then `npx wrangler deploy`.

## Add another donate-to-download tool
1. Site: copy `src/data/donations/juanfi-portal-donation.ts`, change `slug`, `prefix`, texts, and register it in `src/data/donations/index.ts`.
   Add its guide component in `src/components/tools/donation/guides.ts`. Its page, thank-you page and `/tools/` card are generated.
2. Worker: add the product to `PRODUCTS` (same `slug` as the key, same `prefix`), then `npx wrangler secret put ZIP_PASSWORD_<ID>` and `npx wrangler deploy`.

The prefix is how a Ko-fi donation is matched to its product (the donor pastes `<prefix>-XXXXXX` in the Ko-fi message).
A donation found by email only (no code) is tied to the first product it is claimed for.

## Ko-fi
Ko-fi > Settings > API > Webhook URL: `https://api.pinoytechie.lol/kofi-webhook` (one webhook for all products)

## Rules built in
- Link lives 30 minutes, works only in the browser that claimed it (one cookie per product), 2 downloads max.
- Each donation can get up to 5 new links (a new one cancels the old one).
- The email is stored only as a salted hash. Nothing about the buyer is kept after 24 hours.
- Rotate a product's password (and re-zip) if it was ever shared in public.
