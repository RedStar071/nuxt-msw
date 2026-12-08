import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { loadNuxt } from '@nuxt/kit'

const rootDir = fileURLToPath(new URL('./fixtures/basic', import.meta.url))

const registersWorkerPlugin = async (msw: Record<string, unknown>) => {
  const nuxt = await loadNuxt({ cwd: rootDir, ready: true, overrides: { msw } })
  try {
    return nuxt.options.plugins.some((plugin) => {
      const src = typeof plugin === 'string' ? plugin : plugin.src
      return src.replaceAll('\\', '/').includes('/runtime/plugin.client')
    })
  } finally {
    await nuxt.close()
  }
}

describe('storybook option', () => {
  it('starts the worker in the app by default', async () => {
    expect(await registersWorkerPlugin({})).toBe(true)
  })

  it('leaves the worker to msw-storybook-addon when storybook is true', async () => {
    expect(await registersWorkerPlugin({ storybook: true })).toBe(false)
  })
})
