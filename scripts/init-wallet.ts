// One-off: print (and create if missing) the CDP server wallet address that
// will receive x402 payments. Run once after Phase 1 credentials are in place:
//
//   npx tsx scripts/init-wallet.ts
//
// Copy the printed 0x… address — that's SERVER_PAY_TO_ADDRESS.

import { readFileSync } from 'node:fs'
import { CdpClient } from '@coinbase/cdp-sdk'

const apiKey = JSON.parse(readFileSync('./cdp_api_key_receive.json', 'utf8'))
const walletSecret = readFileSync('./cdp_wallet_secret.txt', 'utf8').trim()

const cdp = new CdpClient({
  apiKeyId: apiKey.id ?? apiKey.name,
  apiKeySecret: apiKey.secret ?? apiKey.privateKey,
  walletSecret,
})

const account = await cdp.evm.getOrCreateAccount({ name: 'bazaar-server' })

console.log('address:', account.address)
console.log('name:   ', account.name ?? 'bazaar-server')
console.log()
console.log('Paste that 0x… into wrangler:')
console.log('  wrangler secret put SERVER_PAY_TO_ADDRESS')
