# BTC PolyBolt TWAP relay

This Worker safely connects the public GitHub Pages dashboard to Polymarket's authenticated PolyBolt feed. Your Polymarket API credentials stay in Cloudflare's secret store and are never put in `index.html`.

## Easiest setup: Cloudflare dashboard

1. Open the [Cloudflare Dashboard](https://dash.cloudflare.com/) and go to **Workers & Pages**.
2. Choose **Create application** → **Create Worker**. Name it `btc-polybolt-twap-relay` and deploy the starter Worker.
3. Open the new Worker and choose **Edit code** (or **Quick Edit**).
4. In this GitHub repository, open `cloudflare/polybolt-relay.js`. Copy that file's complete contents, replace the starter code in Cloudflare, and choose **Save and deploy**. The file now contains both the TWAP relay and Kalshi DEMO API routes; no second Worker source file is needed.
5. Open the Worker **Settings** → **Variables and Secrets**. Add these three values as **Secrets**, one at a time:
   - `POLYMARKET_API_KEY`
   - `POLYMARKET_API_SECRET`
   - `POLYMARKET_PASSPHRASE`
6. Save the settings. Cloudflare's default allowed website origin is already set in the Worker code to `https://dustin465-coder.github.io`.
7. Your Worker URL will look similar to `https://btc-polybolt-twap-relay.dustin465.workers.dev`. Open that address with `/health` at the end; it should return `ok: true` plus safe setup checks showing whether PolyBolt credentials, Kalshi DEMO credentials, the dashboard token, and persistent risk storage are configured. It never reveals secret values.
8. The dashboard is already configured to use `wss://btc-polybolt-twap-relay.dustin465.workers.dev/twap`; no URL editing is needed if you keep this Worker name and address.

## Also enable the GitHub recorder

The scheduled checkpoint recorder is a separate server-side connection running in GitHub Actions. In the GitHub repository, open **Settings** → **Secrets and variables** → **Actions** and add the same three credential values as repository secrets with the exact names above. That enables the scheduled recorder to use PolyBolt directly.

The Cloudflare secrets and GitHub Actions secrets are stored separately. The same values need to be added in both places for both pieces to use PolyBolt.

## Credential safety

- Use the Polymarket CLOB API key, API secret, and passphrase.
- **Never** use or share your wallet private key or recovery phrase.
- Never paste credentials into chat, `index.html`, or a committed file.
- The Worker checks the website Origin to reduce accidental cross-site use, but that is not user authentication. It forwards only BTC/USD 60-second TWAP data and does not place or manage trades.

## Optional command-line deployment

From this folder, run `npx wrangler login`, add the three values with `npx wrangler secret put SECRET_NAME` (one command per name), then run `npx wrangler deploy`.


## Kalshi DEMO API integration

The dashboard now includes a separate Kalshi DEMO panel. The Worker is hard-coded to Kalshi's demo API host; there is no production URL or live-account switch in this integration.

### One-time setup

1. Sign in to your **Kalshi DEMO** account at https://demo.kalshi.co/ (not your regular live account).
2. Open **Account & security → API Keys**, create a key, and save both the Key ID and downloaded private-key PEM file. Kalshi cannot show the private key again after you leave the page. **Important:** create this key while signed into `demo.kalshi.co`. A key from the regular live Kalshi account will fail against the DEMO API (typically HTTP 401).
3. In Cloudflare, open **Workers & Pages → btc-polybolt-twap-relay → Settings → Variables and Secrets**.
4. Add these three values as **Secrets**:
   - `BOT_ACCESS_TOKEN`: create a long, random password/token that you will enter into the dashboard.
   - `KALSHI_DEMO_API_KEY_ID`: the Key ID from your DEMO account.
   - `KALSHI_DEMO_PRIVATE_KEY`: the entire PEM private-key file contents, including the BEGIN/END lines.
5. Deploy the Worker again so it uses the latest repository code. From the `cloudflare` folder, run `npx wrangler deploy` after signing in with `npx wrangler login`.
6. In the dashboard's **Kalshi DEMO API Connection** panel, enter the Worker URL (for example, `https://btc-polybolt-twap-relay.<your-account>.workers.dev`) and the `BOT_ACCESS_TOKEN`, then choose **Connect Kalshi DEMO**.
7. The supervised one-contract DEMO order test also requires persistent daily risk storage. The Worker uses the existing Cloudflare D1 binding named `DB` from `wrangler.toml`; if the Worker was configured manually in the Cloudflare dashboard, confirm that `DB` is bound to the `btc-market-history` database. A `BOT_STATE` KV binding is also supported. If neither persistent binding is available, DEMO entries are blocked for safety.


### What the panel can do

- Verify the signed DEMO API connection and show DEMO balance / exchange status.
- Find open Bitcoin markets and show DEMO positions and orders.
- Submit a manually confirmed, one-contract YES-side limit order to DEMO at a price between $0.01 and $0.99.

This first integration does not yet route the dashboard's BUY / CASH OUT signals into automatic Kalshi orders. Keep the dashboard's existing paper bot separate until the API connection, order acceptance, fills and cancellations have been tested.

### Security

- Never paste a Kalshi private key or `BOT_ACCESS_TOKEN` into ChatGPT, GitHub source files, or the dashboard's public HTML.
- The private key and access token belong only in Cloudflare Worker Secrets.
- The dashboard token is held in the current browser page only; the Worker URL is saved locally in the browser.
- This integration uses the Kalshi DEMO host only and limits each submitted test order to one contract. It is not a production trading integration.
