// Phase 2 smoke test: pay the deployed /v1/fortune endpoint from this same
// CDP-controlled wallet and print the result. Uses the new @x402/* SDK family
// (see docs/x402-builders-guide.md §3.4).
//
//   npx tsx scripts/smoke-test.ts <worker-url>
//
// Example:
//   npx tsx scripts/smoke-test.ts https://caliper.<acct>.workers.dev

import { readFileSync } from 'node:fs'
import { CdpClient } from '@coinbase/cdp-sdk'
import { wrapFetchWithPaymentFromConfig } from '@x402/fetch'
import { ExactEvmScheme } from '@x402/evm/exact/client'

const baseUrl = process.argv[2]
if (!baseUrl) {
  console.error('usage: npx tsx scripts/smoke-test.ts <worker-base-url>')
  process.exit(2)
}

// Prefer the "send" key if present (it's the one with signing permission);
// fall back to the receive key if you only have one.
const apiKeyPath = (() => {
  try {
    readFileSync('./cdp_api_key_send.json')
    return './cdp_api_key_send.json'
  } catch {
    return './cdp_api_key_receive.json'
  }
})()
const apiKey = JSON.parse(readFileSync(apiKeyPath, 'utf8'))
const walletSecret = readFileSync('./cdp_wallet_secret.txt', 'utf8').trim()

const cdp = new CdpClient({
  apiKeyId: apiKey.id ?? apiKey.name,
  apiKeySecret: apiKey.secret ?? apiKey.privateKey,
  walletSecret,
})

const account = await cdp.evm.getOrCreateAccount({ name: 'bazaar-server' })

// The new @x402/fetch wants a viem-compatible signer (an object with
// `address` + `signTypedData`). CDP server accounts expose both, so they pass
// the ClientEvmSigner duck-type directly. If the SDK ever tightens this,
// adapt with the CDP SDK's viem helpers.
const paidFetch = wrapFetchWithPaymentFromConfig(fetch, {
  schemes: [
    {
      network: 'eip155:8453',
      client: new ExactEvmScheme(account as any),
    },
  ],
})

const url = new URL('/v1/fortune', baseUrl).toString()
const res = await paidFetch(url)
console.log('status:', res.status)
console.log(await res.json())
