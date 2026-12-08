// @vitest-environment nuxt
import { describe, it, expect } from 'vitest'
import { getResponse } from 'msw'
import { getNuxtMswWorkerOptions } from '../src/runtime/storybook'

describe('getNuxtMswWorkerOptions', () => {
  it('returns the handlers of worker.ts, so msw-storybook-addon mocks the same requests', async () => {
    const { handlers } = getNuxtMswWorkerOptions()

    const response = await getResponse(handlers, new Request(new URL('/api/user', location.origin)))

    expect(await response?.json()).toEqual({ id: 'Mock01', name: 'msw worker' })
  })

  it('returns the worker.start() options of worker.ts', () => {
    expect(getNuxtMswWorkerOptions().workerOptions).toEqual({ quiet: true, onUnhandledFrame: 'bypass' })
  })
})
