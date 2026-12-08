import { createFetch } from 'ofetch'
import { setupServer } from 'msw/node'
import defu from 'defu'
import getMswTestOptions from '#nuxt-msw/test-options'
import { resolveHandlers } from './utils/options'
import type { TNuxtMswTestOptions } from './composables/useDefineOptions'

/**
 * Used to start the MSW server in a unit test environment.
 *
 * You can pass in options to determine the mock configuration, and the settings passed to this function take the highest priority.
 *
 * Additionally, you can configure the mock settings in `<folderPath>/unit.{ts|js|mjs|cjs}`. Please refer to the documentation [nuxt layer and unit test](https://github.com/shunnNet/nuxt-msw?tab=readme-ov-file#nuxt-layer-and-unit-test).
 */
export const setupNuxtMswServer = async (options: TNuxtMswTestOptions = {}) => {
  const mswOptions = defu(options, getMswTestOptions())
  const server = setupServer(...resolveHandlers(mswOptions.handlers))
  // msw patches `globalThis.fetch` in `listen()`, and keeps the fetch it finds as the one to call next.
  // Make that fetch accept `Request` inputs first.
  acceptRequestInput()
  /**
   * The trick used at server side is not working here.
   *
   * Because h3 is not really listening in test environment.
   *
   * So here, we do the same thing as server side, but with little different.
   *
   * Detect the request path, if it match h3 registry (which set by @nuxt/test-utils),
   *
   * redirect to its custom fetch (which is in $ofetch.native).
   */
  console.log('Start msw server...')
  await server.listen(mswOptions.serverOptions)
  const baseURL = mswOptions.baseURL || ''
  const originalOFetch = globalThis.$fetch

  // @ts-expect-error - msw internal
  const h3Register = __registry as Set<string>

  // @ts-expect-error - msw internal
  const localFetch = (init, options) => {
    if (!baseURL) {
      // @ts-expect-error - msw internal
      return originalOFetch.native(init, options)
    }
    const url = typeof init === 'string' ? init : String(init)
    if (url.startsWith(baseURL)) {
      const path = url.slice(baseURL.length).split('?')[0] ?? ''
      if (h3Register.has(path)) {
        // @ts-expect-error - msw internal
        return originalOFetch.native(init, options)
      }
    }
    return globalThis.fetch(init, options)
  }

  // set patched fetch to $fetch
  /**
   *
   * 1.
   * The main difference between passing localFetch and `globalThis.fetch` is
   *
   * passing localFetch prevent warning if internal fetch from nuxt/test-utils is made during the test
   *
   * Currently, the internal fetch are made only when vitest env setup which is before setupNuxtMswServer
   *
   * So It is ok to pass globalThis.fetch here actually
   *
   * 2.
   * after nuxt/test-utils vitest setup, globalThis.fetch is normal fetch without modification
   *
   * globalThis.$fetch hold a fetch which is modified fetch (with local fetch)
   *
   * Maybe passing localFetch here is intend to align with its behaviour
   */
  globalThis.$fetch = createFetch({
    fetch: localFetch,
    Headers: globalThis.Headers,
    defaults: { baseURL },
  }) as typeof globalThis.$fetch

  forwardUnregisteredRequests(baseURL || globalThis.location?.origin || 'http://localhost')

  return server
}

const patchedFetches = new WeakSet<object>()

/**
 * msw 3 builds a `Request` from every `fetch()` call and passes it to the fetch it replaced.
 * In the happy-dom environment of `@nuxt/test-utils` that fetch is Node's, which fails on a happy-dom
 * `Request` with `Failed to parse URL from [object Request]` (https://github.com/mswjs/msw/issues/2191).
 *
 * Wrap `globalThis.fetch` so a `Request` input is passed as a URL and an init object instead.
 * msw 2 never passes a `Request` there, so this changes nothing for it.
 */
const acceptRequestInput = () => {
  const baseFetch = globalThis.fetch
  if (typeof baseFetch !== 'function' || patchedFetches.has(baseFetch)) {
    return
  }

  const fetchWithRequestInput = async (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' || input instanceof URL) {
      return baseFetch(input, init)
    }
    const request = input as Request
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
    return baseFetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: request.redirect,
      signal: request.signal,
      ...init,
    })
  }

  patchedFetches.add(fetchWithRequestInput)
  globalThis.fetch = fetchWithRequestInput as typeof globalThis.fetch
}

const h3Apps = new WeakSet<object>()

/**
 * Nuxt 4 binds the app's `$fetch` (used by `useFetch` and the auto-imported `$fetch`)
 * when the app loads, which is before `setupNuxtMswServer` runs, so replacing
 * `globalThis.$fetch` is not enough.
 *
 * That `$fetch` sends relative requests to the h3 app of `@nuxt/test-utils`.
 * Requests for endpoints registered with `registerEndpoint` are prefixed with `/_`;
 * every other request is forwarded to the msw-patched `globalThis.fetch`.
 */
const forwardUnregisteredRequests = (origin: string) => {
  // @ts-expect-error - set by the @nuxt/test-utils vitest environment
  const h3App = globalThis.__app as { use: (handler: unknown) => unknown } | undefined
  if (!h3App || h3Apps.has(h3App)) {
    return
  }
  h3Apps.add(h3App)

  const forward = (event: { req?: unknown; web?: { request?: Request } }) => {
    const request = event.req instanceof Request ? event.req : event.web?.request
    if (!request) {
      return
    }
    const url = new URL(request.url)
    if (url.pathname === '/_' || url.pathname.startsWith('/_/')) {
      return
    }
    return globalThis.fetch(new Request(new URL(url.pathname + url.search, origin), request))
  }
  // h3 v1 only accepts event handlers; h3 v2 accepts plain middleware functions
  h3App.use(Object.assign(forward, { __is_handler__: true }))
}
