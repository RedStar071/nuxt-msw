import { join, resolve } from 'node:path'
import {
  addImportsDir,
  addNitroPlugin,
  addPlugin,
  addServerImportsDir,
  addTemplate,
  createResolver,
  defineNuxtModule,
  extendViteConfig,
  findPath,
  resolveAlias,
} from '@nuxt/kit'
import logger from './logger'

// Module options TypeScript interface definition
export interface ModuleOptions {
  /**
   * Whether to enable the module. Default to `true`
   *
   * This is useful when you need to enable or disable msw based on the environment.
   *
   * When `enable: false`, the msw worker and server will not try to intercept requests.
   *
   * But keep auto import composables for types checking.
   *
   * @default true
   * @example
   * {
   *   enable: process.env.TEST === 'true'
   * }
   *
   */
  enable: boolean
  /**
   * Path to the `nuxt-msw` runtime folder that include options file.
   * @default "~/msw"
   */
  folderPath?: string
  /**
   * Should include layers `nuxt-msw` settings or not
   *
   * @see https://github.com/shunnNet/nuxt-msw?tab=readme-ov-file#nuxt-layer
   *
   * @default true
   */
  includeLayer?: boolean

  /**
   *
   * Enable unit test mode. default: false
   *
   * When this mode is enabled, you can use `setupNuxtMswServer` to start the msw server in a unit test environment (which is a Node.js environment).
   *
   * When enable: false, this mode is inactive.
   *
   * @see https://github.com/shunnNet/nuxt-msw?tab=readme-ov-file#nuxttest-utils
   *
   * @default false
   */
  testUtils?: boolean

  /**
   * Let `msw-storybook-addon` start the msw worker in Storybook. Default: false
   *
   * When `storybook: true`, the module does not start the msw worker in the browser,
   * so Storybook does not run two workers. Load the worker options in `.storybook/preview.ts`
   * with `getNuxtMswWorkerOptions` from `@redstardev/nuxt-msw/storybook`.
   *
   * The Storybook CLI sets `process.env.STORYBOOK` to `'true'`, so the example below
   * turns it on only in Storybook.
   *
   * @default false
   * @example
   * {
   *   storybook: process.env.STORYBOOK === 'true'
   * }
   */
  storybook?: boolean
}

const DEFAULT_OPTION_PATH = '~/msw'
const STORYBOOK_HELPER_ID = '@redstardev/nuxt-msw/storybook'

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-msw',
    configKey: 'msw',
    compatibility: {
      nuxt: '^4.6.0 || ^5.0.0',
    },
  },
  // Default configuration options of the Nuxt module
  defaults: {
    enable: true,
    includeLayer: true,
    testUtils: false,
    storybook: false,
  },
  async setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)
    const composablesImportPath = resolver.resolve('./runtime/composables')
    addImportsDir(composablesImportPath)
    addServerImportsDir(composablesImportPath)

    const mswConfigs = nuxt.options._layers
      .filter((layer) => options.includeLayer || layer.cwd === nuxt.options.rootDir)
      .map((layer) => ({ layer, folderPath: layer.config.msw ? layer.config.msw.folderPath : undefined }))
      .filter((config): config is typeof config & { folderPath: string } => Boolean(config.folderPath))

    const layerFolderPaths = mswConfigs
      .map(({ layer, folderPath }) =>
        layer.cwd === nuxt.options.rootDir ? resolveAlias(folderPath) : resolve(layer.cwd, folderPath),
      )
      .reverse()

    if (!layerFolderPaths.length) {
      layerFolderPaths.push(resolveAlias(DEFAULT_OPTION_PATH))
    }

    const findOptionFiles = async (name: 'server' | 'worker' | 'unit') =>
      (await Promise.all(layerFolderPaths.map((p) => findPath(join(p, name), undefined, 'file')))).filter(
        (p): p is string => Boolean(p),
      )

    const [serverFiles, workerFiles, unitFiles] = await Promise.all([
      findOptionFiles('server'),
      findOptionFiles('worker'),
      findOptionFiles('unit'),
    ])

    // The options files are imported by both the Nuxt app and the Nitro server,
    // so they are written to the build directory instead of being virtual templates.
    // They are always registered, so the runtime files type check even when msw is disabled.
    const mergePath = resolver.resolve('./runtime/utils/options')
    const optionsTypesPath = resolver.resolve('./runtime/composables/useDefineOptions')
    const addOptionsTemplate = (name: string, typeName: string, files: string[]) => {
      addTemplate({
        filename: `nuxt-msw/${name}.d.mts`,
        write: true,
        getContents: () =>
          [
            `import type { ${typeName} } from ${JSON.stringify(optionsTypesPath)}`,
            `declare const options: () => ${typeName}`,
            'export default options',
            '',
          ].join('\n'),
      })
      return addTemplate({
        filename: `nuxt-msw/${name}.mjs`,
        write: true,
        getContents: () =>
          [
            `import { mergeMswOptions } from ${JSON.stringify(mergePath)}`,
            ...files.map((p, i) => `import mswOptions${i} from ${JSON.stringify(p)}`),
            '',
            `export default () => mergeMswOptions([${files.map((_, i) => `mswOptions${i}()`).join(', ')}])`,
            '',
          ].join('\n'),
      }).dst
    }

    // Nuxt shares its aliases with Nitro and the generated TypeScript paths.
    nuxt.options.alias['#nuxt-msw/server-options'] = addOptionsTemplate(
      'server-options',
      'TNuxtMswServerOptions',
      serverFiles,
    )
    nuxt.options.alias['#nuxt-msw/worker-options'] = addOptionsTemplate(
      'worker-options',
      'TNuxtMswWorkerOptions',
      workerFiles,
    )
    nuxt.options.alias['#nuxt-msw/test-options'] = addOptionsTemplate('test-options', 'TNuxtMswTestOptions', unitFiles)

    // Vite pre-bundles dependencies without Nuxt's transforms. If the Storybook helper were
    // pre-bundled, the auto-imports in `worker.ts` would be undefined.
    extendViteConfig((config) => {
      config.optimizeDeps ||= {}
      config.optimizeDeps.exclude ||= []
      config.optimizeDeps.exclude.push(STORYBOOK_HELPER_ID)
    })

    if (options.enable === false) {
      logger.info('msw disabled because enable: false')
      return
    }

    if (!(serverFiles.length || workerFiles.length) && !options.testUtils) {
      logger.warn(`msw disabled because no config file found. Tried to get configs from folders: ${layerFolderPaths}`)
      return
    }

    // support @nuxt/test-utils
    if (options.testUtils) {
      return
    }

    if (serverFiles.length) {
      addPlugin(resolver.resolve('./runtime/plugin.server'))
      addNitroPlugin(resolver.resolve('./runtime/nitro/plugin'))
      addImportsDir(resolver.resolve('./runtime/server'))
    } else {
      logger.info('No server file found.')
    }

    if (workerFiles.length && options.storybook) {
      logger.info('msw worker left to msw-storybook-addon because storybook: true')
      addImportsDir(resolver.resolve('./runtime/browser'))
    } else if (workerFiles.length) {
      addPlugin({
        src: resolver.resolve('./runtime/plugin.client'),
        mode: 'client',
        order: -50,
      })
      addImportsDir(resolver.resolve('./runtime/browser'))
    } else {
      logger.info('No worker file found.')
    }
  },
})
