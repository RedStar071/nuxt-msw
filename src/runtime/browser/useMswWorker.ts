import type { SetupWorker } from 'msw/browser'
import { useNuxtApp } from '#app'
import { getStorybookWorker } from '../utils/worker'

/**
 * Get the MSW worker instance (only available in browser).
 *
 * In Storybook, it returns the worker started by `setupNuxtMswWorker`.
 *
 * @returns The MSW worker instance.
 */
export const useNuxtMswWorker = () => (useNuxtApp().$mswWorker as SetupWorker | undefined) ?? getStorybookWorker()
