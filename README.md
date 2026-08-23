# x402 Worker Template

A minimal Cloudflare Worker scaffold for an [x402](https://x402.org)-paid API endpoint: a payment-gated route, a free discovery file, and a health check.

## Stack

- **Runtime:** Cloudflare Workers
- **HTTP framework:** [Hono](https://hono.dev/)
- **Payment middleware:** `@x402/hono`, `@x402/core`, `@x402/evm` (the scoped `@x402/*` family)
- **Client SDK:** `@x402/fetch` + `@x402/evm/exact/client`, for paying the endpoint from a script
- **Wallet:** Coinbase CDP server wallet via `@coinbase/cdp-sdk`
- **Settlement:** Coinbase facilitator, USDC on Base (`eip155:8453`)

## What's here

- `src/index.ts` — the Worker: `GET /health` (free), `GET /.well-known/x402.json` (free discovery file), `GET /v1/fortune` (paid, $0.05 USDC, returns a random fortune string)
- `scripts/init-wallet.ts` — prints/creates the CDP server wallet address that receives payments
- `scripts/smoke-test.ts` — pays the deployed endpoint end-to-end using `@x402/fetch` and prints the response

## Setup

```bash
npm install
```

You'll need:
1. A [Coinbase Developer Platform](https://portal.cdp.coinbase.com) account — generate an API key and a wallet secret.
2. A Cloudflare account with `wrangler` logged in (`wrangler login`).

Save the CDP API key JSON and wallet secret locally (both are gitignored), then:

```bash
npx tsx scripts/init-wallet.ts   # prints the wallet address -> SERVER_PAY_TO_ADDRESS
```

Set secrets:

```bash
wrangler secret put SERVER_PAY_TO_ADDRESS
wrangler secret put CDP_FACILITATOR_URL   # https://api.cdp.coinbase.com/platform/v2/x402
```

## Run

```bash
npm run dev       # wrangler dev, reads .dev.vars for secrets
npm run deploy    # wrangler deploy
npm run tail      # live logs
```

Confirm the free routes:

```bash
curl https://<your-worker>.workers.dev/health
curl https://<your-worker>.workers.dev/.well-known/x402.json
```

Confirm the paid route returns 402 without payment, then pay it end-to-end:

```bash
curl -i https://<your-worker>.workers.dev/v1/fortune
npx tsx scripts/smoke-test.ts https://<your-worker>.workers.dev
```

## Notes

- Always Base, never Ethereum mainnet — mainnet gas isn't worth it for USDC micropayments.
- Always return JSON, never HTML, even on errors — agentic buyers won't parse HTML.
- `GET /.well-known/x402.json` is what gets a service indexed on x402 discovery marketplaces (e.g. the x402 Bazaar / Agentic.Market).
