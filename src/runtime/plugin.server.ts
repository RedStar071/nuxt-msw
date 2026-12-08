import { defineNuxtPlugin, useRequestEvent } from '#app'

export default defineNuxtPlugin(async (nuxtApp) => {
  if (!import.meta.server) {
    return
  }
  const event = useRequestEvent()
  nuxtApp.provide('mswServer', event!.context.$mswServer)

  nuxtApp.hook('app:created', () => {
    /**
     * For overwriting directly call server handler behaviour of Nitro when `useFetch`.
     * Nitro bind its custom $fetch with event and globalThis.
     * `useFetch` use event.$fetch if it is available.
     * We already mocked globalThis part at nitroPlugin.
     */
    event!.$fetch = globalThis.$fetch
  })
})
