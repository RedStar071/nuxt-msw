// @vitest-environment nuxt
import { describe, it, expect, vi } from 'vitest'
import { getResponse } from 'msw'
import { getNuxtMswWorkerOptions, setupNuxtMswWorker } from '../src/runtime/storybook'
import { useNuxtMswWorker } from '../src/runtime/browser/useMswWorker'

// happy-dom has no service worker, so `worker.start()` cannot run here.
vi.mock('msw/browser', () => ({
  setupWorker: () => ({ start: vi.fn<() => Promise<void>>(async () => undefined) }),
}))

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

describe('setupNuxtMswWorker', () => {
  it('starts the worker with the options of worker.ts', async () => {
    const worker = await setupNuxtMswWorker()

    expect(worker.start).toHaveBeenCalledWith({ quiet: true, onUnhandledFrame: 'bypass' })
  })

  it('lets useNuxtMswWorker return the worker in Storybook', async () => {
    const worker = await setupNuxtMswWorker()

    expect(useNuxtMswWorker()).toBe(worker)
  })
})
