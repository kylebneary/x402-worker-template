import { Hono } from 'hono'
import { paymentMiddleware, x402ResourceServer } from '@x402/hono'
import { HTTPFacilitatorClient } from '@x402/core/server'
import { ExactEvmScheme } from '@x402/evm/exact/server'

type Env = {
  SERVER_PAY_TO_ADDRESS: string
  CDP_FACILITATOR_URL: string
}

const FORTUNES = [
  'A short pencil is sharper than a long memory.',
  'You will find what you stop searching for.',
  'The best way out is always through.',
  'Patience is bitter, but its fruit is sweet.',
  'A goal without a plan is just a wish.',
  'The obstacle is the path.',
  'Compound interest is the eighth wonder of the world.',
  'Do the thing and you will have the power.',
  'Every act of creation is first an act of destruction.',
  'The man who moves a mountain begins by carrying away small stones.',
]

const app = new Hono<{ Bindings: Env }>()

app.onError((err, c) => {
  console.error('unhandled', err)
  return c.json({ error: 'internal_error' }, 500)
})

app.notFound((c) => c.json({ error: 'not_found' }, 404))

app.get('/health', (c) => c.json({ ok: true, ts: Date.now() }))

app.get('/.well-known/x402.json', (c) =>
  c.json({
    x402Version: 2,
    lastUpdated: new Date().toISOString(),
    accepts: [{ scheme: 'exact', network: 'eip155:8453', price: '$0.05' }],
    metadata: {
      name: 'x402 Worker Template',
      description:
        'Example x402-paid endpoint: returns a single fortune-cookie string for $0.05 USDC on Base.',
    },
  })
)

// The x402 resource server is stateful (fetches facilitator capabilities on
// first use), so build it once per isolate, not per request.
let cachedMiddleware: ReturnType<typeof paymentMiddleware> | undefined
function paidRouteMiddleware(env: Env) {
  if (cachedMiddleware) return cachedMiddleware
  const facilitator = new HTTPFacilitatorClient({ url: env.CDP_FACILITATOR_URL })
  const server = new x402ResourceServer(facilitator).register(
    'eip155:8453',
    new ExactEvmScheme()
  )
  cachedMiddleware = paymentMiddleware(
    {
      'GET /v1/fortune': {
        accepts: {
          scheme: 'exact',
          network: 'eip155:8453',
          price: '$0.05',
          payTo: env.SERVER_PAY_TO_ADDRESS,
        },
        description: 'A single fortune-cookie aphorism.',
      },
    },
    server
  )
  return cachedMiddleware
}

app.use('/v1/fortune', (c, next) => paidRouteMiddleware(c.env)(c, next))

app.get('/v1/fortune', (c) => {
  const idx = Math.floor(Math.random() * FORTUNES.length)
  return c.json({
    fortune: FORTUNES[idx],
    served_at: new Date().toISOString(),
  })
})

export default app
