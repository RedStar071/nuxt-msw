import { setupWorker } from 'msw/browser'
import { defineNuxtPlugin } from '#app'
import getMswWorkerOptions from '#nuxt-msw/worker-options'
import { resolveHandlers, toArray } from './utils/options'

export default defineNuxtPlugin(async (nuxtApp) => {
  console.log('Start msw workers...')
  const mswOptions = getMswWorkerOptions()
  const worker = setupWorker(...resolveHandlers(mswOptions.handlers))
  await worker.start(mswOptions.workerOptions)
  nuxtApp.provide('mswWorker', worker)

  // Layers can each define onWorkerStarted, so it may hold several hooks
  try {
    for (const fn of toArray(mswOptions.onWorkerStarted)) {
      await fn(worker, nuxtApp)
    }
  } catch (e) {
    console.error(e)
  }
})
