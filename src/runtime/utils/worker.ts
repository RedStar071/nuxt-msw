import type { SetupWorker } from 'msw/browser'

let storybookWorker: SetupWorker | undefined

/**
 * Keep the worker started by `setupNuxtMswWorker`, because in Storybook the module plugin
 * does not provide `$mswWorker` to the Nuxt app.
 */
export const setStorybookWorker = (worker: SetupWorker) => {
  storybookWorker = worker
}

export const getStorybookWorker = () => storybookWorker
