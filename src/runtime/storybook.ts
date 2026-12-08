import getMswWorkerOptions from '#nuxt-msw/worker-options'
import { resolveHandlers } from './utils/options'
import type { TNuxtMswWorkerOptions } from './composables/useDefineOptions'

/**
 * Returns the worker options merged from the `worker.ts` file of every layer, without starting a worker.
 *
 * Use it in `.storybook/preview.ts` so `msw-storybook-addon` mocks the same requests as the app.
 * `onWorkerStarted` is left out, because it needs the Nuxt app that the module plugin passes to it.
 *
 * @example
 * ```ts
 * import { setupWorker } from 'msw/browser'
 * import { mswLoader } from 'msw-storybook-addon/csf3'
 * import { getNuxtMswWorkerOptions } from '@redstardev/nuxt-msw/storybook'
 *
 * export default {
 *   loaders: [
 *     mswLoader(async () => {
 *       const { handlers, workerOptions } = getNuxtMswWorkerOptions()
 *       const worker = setupWorker(...handlers)
 *       await worker.start(workerOptions)
 *       return worker
 *     }),
 *   ],
 * }
 * ```
 */
export const getNuxtMswWorkerOptions = (): Pick<TNuxtMswWorkerOptions, 'handlers' | 'workerOptions'> => {
  const { handlers, workerOptions } = getMswWorkerOptions()
  return { handlers: resolveHandlers(handlers), workerOptions }
}
