import { setupWorker, type SetupWorker } from 'msw/browser'
import getMswWorkerOptions from '#nuxt-msw/worker-options'
import { resolveHandlers } from './utils/options'
import { setStorybookWorker } from './utils/worker'
import type { TNuxtMswWorkerOptions } from './composables/useDefineOptions'

/**
 * Returns the worker options merged from the `worker.ts` file of every layer, without starting a worker.
 *
 * Use it to start the worker yourself. `setupNuxtMswWorker` starts it with these options.
 * `onWorkerStarted` is left out, because it needs the Nuxt app that the module plugin passes to it.
 * When the module has `enable: false`, `handlers` is empty.
 */
export const getNuxtMswWorkerOptions = (): Pick<TNuxtMswWorkerOptions, 'handlers' | 'workerOptions'> => {
  const { handlers, workerOptions } = getMswWorkerOptions()
  return { handlers: resolveHandlers(handlers), workerOptions }
}

/**
 * Starts the msw worker with the options of `worker.ts`, for `msw-storybook-addon`.
 *
 * `useNuxtMswWorker()` returns this worker, so components can add handlers in stories.
 *
 * @example
 * ```ts
 * // .storybook/preview.ts
 * import { mswLoader } from 'msw-storybook-addon/csf3'
 * import { setupNuxtMswWorker } from '@redstardev/nuxt-msw/storybook'
 *
 * export default {
 *   loaders: [mswLoader(setupNuxtMswWorker)],
 * }
 * ```
 */
export const setupNuxtMswWorker = async (): Promise<SetupWorker> => {
  const { handlers, workerOptions } = getNuxtMswWorkerOptions()
  const worker = setupWorker(...handlers)
  await worker.start(workerOptions)
  setStorybookWorker(worker)
  return worker
}
