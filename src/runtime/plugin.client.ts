import { setupWorker } from 'msw/browser'
import { defineNuxtPlugin } from '#app'
import _mswWorkerOptions from '#nuxt-msw/worker-options'
import { resolveHandlers, toArray } from './utils/options'

export default defineNuxtPlugin(async (_nuxtApp) => {
  console.log('Start msw workers...')
  const _mswOptions = _mswWorkerOptions()
  const worker = setupWorker(...resolveHandlers(_mswOptions.handlers))
  await worker.start(_mswOptions.workerOptions)
  _nuxtApp.provide('mswWorker', worker)

  // Layers can each define onWorkerStarted, so it may hold several hooks
  try {
    for (const fn of toArray(_mswOptions.onWorkerStarted)) {
      await fn(worker, _nuxtApp)
    }
  } catch (e) {
    console.error(e)
  }
})
