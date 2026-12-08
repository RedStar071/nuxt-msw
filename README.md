# nuxt-msw

[![npm version](https://img.shields.io/npm/v/@redstardev/nuxt-msw.svg?style=flat&colorA=18181B&colorB=28CF8D)](https://www.npmjs.com/package/@redstardev/nuxt-msw)
[![npm downloads](https://img.shields.io/npm/dm/@redstardev/nuxt-msw.svg?style=flat&colorA=18181B&colorB=28CF8D)](https://www.npmjs.com/package/@redstardev/nuxt-msw)
[![License](https://img.shields.io/npm/l/@redstardev/nuxt-msw.svg?style=flat&colorA=18181B&colorB=28CF8D)](https://github.com/RedStar071/nuxt-msw/blob/main/LICENSE)
[![Nuxt Logo](https://img.shields.io/badge/Nuxt-020420?logo=nuxt.js)](https://nuxt.com/)

`nuxt-msw` integrates [MSW (Mock Service Worker)](https://mswjs.io/) into a Nuxt project, allowing you to use it for API mocking during development. Most of the code can be directly shared with test mocks.

[✨ Release Notes](/CHANGELOG.md)
<!-- - [🏀 Online playground](https://stackblitz.com/github/your-org/nuxt-msw?file=playground%2Fapp.vue) -->
<!-- - [📖 &nbsp;Documentation](https://example.com) -->

- [nuxt-msw](#nuxt-msw)
  - [Features](#features)
  - [Online Playground](#online-playground)
  - [Requirements](#requirements)
  - [Migrate: `1.x` -\> `2.x` users](#migrate-1x---2x-users)
  - [Migrate: `0.x` -\> `1.x` users](#migrate-0x---1x-users)
  - [Setup](#setup)
  - [Usage](#usage)
    - [worker](#worker)
    - [server](#server)
  - [Module options](#module-options)
  - [How to Use in Tests](#how-to-use-in-tests)
    - [vitest](#vitest)
    - [`@nuxt/test-utils`](#nuxttest-utils)
      - [Unit Tests](#unit-tests)
        - [Note: `baseURL` in unit test](#note-baseurl-in-unit-test)
      - [E2E Tests](#e2e-tests)
    - [Note: `$fetch` and `fetch` in `@nuxt/test-utils/e2e`](#note-fetch-and-fetch-in-nuxttest-utilse2e)
  - [Nuxt Layer](#nuxt-layer)
    - [nuxt layer and unit test](#nuxt-layer-and-unit-test)
  - [Contribution](#contribution)

<a href="https://buymeacoffee.com/shunnnet" target="_blank" rel="noopener noreferrer">
  <img width="150" src="https://cdn.buymeacoffee.com/buttons/v2/default-green.png" alt="Buy Me A Coffee" />
</a>

## Features

<!-- Highlight some of the features your module provide here -->

- 🌲 Write once, use everywhere
- 🚀 Use MSW powerful mocking features in Nuxt development
- ⛰ Intercept both server-side and client-side request, including `$fetch`, `useFetch` and any other api requests.
- 🥧 Support Nuxt layer.

## Online Playground

You can try out the functionality of `nuxt-msw` online through the following website.

[![Play in Codesandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/p/devbox/3jdr8d?embed=1)
<!-- [![Play in Stackblitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/edit/nuxt-starter-ex6po1?file=app.vue) -->

## Requirements

- Nuxt `^4.6.0` or `^5.0.0`
- Node.js `^22.22.3`, `^24.15.0`, or `>=26.0.0`
- MSW `^2.0.0` or `^3.0.0`

The module passes `serverOptions` and `workerOptions` to MSW unchanged, so the options follow the MSW version you install. MSW 3 renamed `onUnhandledRequest` to `onUnhandledFrame`. The examples below use the MSW 3 name. With MSW 2, use `onUnhandledRequest`. After you change the MSW major version, run `npx msw init` again to refresh the worker script.

## Migrate: `1.x` -> `2.x` users

- The package is now published as `@redstardev/nuxt-msw`, starting at `2.0.0`. Remove `@crazydos/nuxt-msw` and install the new package with `npm install @redstardev/nuxt-msw@^2 --save-dev`, then replace the old name in `modules` in `nuxt.config` and in `test-utils` imports.
- Nuxt 3 is no longer supported. For Nuxt 3, keep `@crazydos/nuxt-msw@1.x`.
- `~/msw` follows the Nuxt `~` alias. If your app uses the Nuxt 4 `app/` directory, `~/msw` points to `app/msw`. Move your msw files there, or set `folderPath: '~~/msw'` to keep them in the project root.
- On Nuxt 5, server code is no longer auto-imported. Import `useRuntimeConfig` and other server helpers explicitly in `msw/server.ts`, for example `import { useRuntimeConfig } from 'nuxt/server'`. Nuxt 5 runs this module's Nitro plugin through its Nitro v2 compatibility layer.

## Migrate: `0.x` -> `1.x` users

Thank you to all the users of version 0.x. I believe you won’t need to put in too much effort to upgrade to version 1.x.

The differences between 0.x and 1.x are as follows:

- `optionPath` in `nuxt.config` has been changed to `folderPath`. Originally, it pointed to a file, but now it points to a folder.
- You need init MSW worker file manually. `nuxt-msw` no longer auto provide a worker file.
- The settings for worker and server were previously written in the same file. To better utilize the environments they run in, worker and server will now run in separate files. Please refer to the instructions below.
- Added support for unit testing in the Nuxt environment.
- Added support for Nuxt layers.

If you don't want upgrade to 1.x now, you can find the 0.x doc here: [0.2.x doc](https://github.com/shunnNet/nuxt-msw/tree/v0.2.0)

## Setup

To install the module to your Nuxt application:

```bash
npm install @redstardev/nuxt-msw msw --save-dev
```

```ts
export default defineNuxtConfig({
  modules: ['@redstardev/nuxt-msw'],
  msw: {
    // Options, see below
  },
})
```

## Usage

You need to set up the MSW worker and server separately. When either one is set up, that side will start running.
The setup location is in the `~/msw` directory (by default), and you configure it through the corresponding files.

### worker

To set up the worker, you need follow the [MSW documentation](https://mswjs.io/docs/integrations/browser#generating-the-worker-script) to create a worker file.

```sh
# For example
npx msw init public --save
```

Next, you need to create a `worker.{ts|js|mjs|cjs}` file in the `~/msw` directory. The worker file will be run in the Nuxt client plugin, which in browser context. Means you can use browser api and Nuxt composable in this file.

```ts
// ~/msw/worker.ts
import { http, HttpResponse } from 'msw'

export default defineNuxtMswWorkerOption(() => {
  const handlers = [
    // Intercept "GET /api/user" requests...
    http.get('/api/user', () => {
      // ...and respond to them using this JSON response.
      return HttpResponse.json({
        message: 'Hello Worker!',
      })
    }),
  ]
  // You can access any browser api
  // window.location.href

  return {
    handlers,
    workerOptions: {
      // ...you can pass options to worker.start()
      // onUnhandledFrame: 'bypass',
    },
    onWorkerStarted(worker, nuxtApp) {
      // Module will setup worker when nuxt run client plugin
      // Means this function will be called after plugin call worker.start()

      nuxtApp.hook('app:mounted', () => {
        // const route = useRoute()
        // console.log(worker.listHandlers())
      })
    },
  }
})
```

You can now try to fetch the data from the worker.

```vue
<script setup>
onMounted(async () => {
  const res = await $fetch('/api/user')
  console.log(res) // { message: "Hello Worker!" }
})
</script>
```

---

### server

The way to set up the server is similar to the worker. You need to create a `server.{ts|js|mjs|cjs}` file in the `~/msw` directory.

The server file will be run in Node.js `Nitro` context. Because it is before NuxtApp created, you can not access NuxtApp and composable which access it. But you can access msw server and request (h3Event).

One more important thing is that, for your mock and nitro server handler work properly, you need to set `baseURL` in the server option. The baseURL must be same as your server listening address.

And, when mocking the server side request, you need include the baseURL in your handler's path.

```ts
// ~/msw/server.ts
import { http, HttpResponse } from 'msw'

export default defineNuxtMswServerOption(() => {
  // assume your server listening at http://localhost:3000
  const baseURL = 'http://localhost:3000'

  // composables that not related to NuxtApp can be used here, like: useRuntimeConfig

  const handlers = [
    // Intercept "GET http://localhost:3000/user" requests...
    http.get(baseURL + '/api/user', () => {
      // ...and respond to them using this JSON response.
      return HttpResponse.json({
        message: 'Hello msw server!',
      })
    }),
  ]
  return {
    baseURL, // baseURL is required
    handlers,
    serverOptions: {
      onUnhandledFrame: 'bypass',
    },

    onRequest(mswServer, h3Event) {
      // This funtion will be call when Nitro server "request" hook
      console.log('Hello from onRequest')
      mswServer.use(/*...*/)
    },

    afterResponse(mswServer, h3Event) {
      // This function will be called on the Nitro server "afterResponse" hook
      mswServer.resetHandlers()
    },
  }
})
```

After setting up the server, you can now try to fetch the data from the server.

```vue
<template>
  <h1>{{ data?.message }}</h1>
  <!-- Hello msw server! -->
</template>
<script setup>
const { data, error } = await useFetch('/api/user')
</script>
```

The `h3Event` has some basic information about the request, such as `event.path`. If you need more, you can explicitly install [`h3`](https://h3.unjs.io/utils/request), and use it to get more.

```ts
import { getQuery } from 'h3'

// ...
{
  // ....
  onRequest(mswServer, h3Event) {
    const query = useQuery(h3Event)
    // do something with query
  }
}

```

## Module options

The option usage could be found at following.

> [!NOTE]  
> It is important to understand that these options is build time config. So if you use environment variable like `.env` to decide these options, you need setup `.env` at `nuxi build` too.

```ts
export default defineNuxtConfig({
  modules: ['@redstardev/nuxt-msw'],
  msw: {
    /**
     * Whether to enable the module. Default to `true`
     *
     * This is useful when you need to enable or disable msw based on the environment.
     *
     * When `enable: false`, the msw worker and server will not try to intercept requests, but keeps auto import composables for type checking.
     *
     * @default true
     *
     * @example
     * {
     *   enable: process.env.TEST === 'true'
     * }
     */
    enable: true, // default: true
     /**
      * Path to the nuxt-msw runtime folder that include worker and server files.
      * @default "~/msw"
      */
    folderPath: "~/msw"
    /**
     * Should include nuxt layers msw settings or not
     * @default true
     */
    includeLayer?: boolean
    /**
     *
     * Enable unit test mode. default: false
     *
     * When this mode is enabled, you can use `setupNuxtMswServer` to start the msw server in a unit test environment (which is a Node.js environment).
     *
     *  When enable: false, this mode is inactive.
     *
     * @default true
     */
    testUtils?: boolean
    /**
     * Let `msw-storybook-addon` start the msw worker in Storybook. See [Storybook](#storybook).
     *
     * When `storybook: true`, the module does not start the msw worker in the browser.
     *
     * @default false
     *
     * @example
     * {
     *   storybook: process.env.STORYBOOK === 'true'
     * }
     */
    storybook?: boolean
  },
})
```

## How to Use in Tests

When performing unit tests with Nuxt, you might use `@nuxt/test-utils` with `vitest`.

### vitest

If you are only using Vitest without the `@nuxt/test-utils` environment, you will need to manually set up MSW.

Vitest has an [example](https://vitest.dev/guide/mocking#configuration) how to use msw in unit test.

> [!NOTE]
> In this scenario, if you have handlers set up in the Nuxt layer, you will need to export them for use.

### `@nuxt/test-utils`

Let's talk about unit test part first.

#### Unit Tests

According to the Nuxt official documentation, if you need to test within the Nuxt context (to ensure composables and other features function correctly), you must set up the Nuxt environment.

To ensure that MSW works correctly in this situation, nuxt-msw provides a helper function for environment setup and configuring the MSW server.

First, you need enable `testUtils` option for `nuxt-msw` module. Suggest enable in `vitest.config.ts`.

```ts
// vitest.config.ts
import { defineVitestConfig } from '@nuxt/test-utils/config'

export default defineVitestConfig({
  // any custom Vitest config you require
  test: {
    // .....
    environmentOptions: {
      nuxt: {
        domEnvionment: 'happy-dom',
        host: 3000,
        overrides: {
          msw: {
            testUtils: true,
          },
        },
      },
    },
  },
})
```

Then, you can use `setupNuxtMswServer` to setup MSW server in unit test. (Note: can't run in setup files currently. So you need to run it in every test file.)

The component may look like this:

```vue
<script setup lang="ts">
const { data } = await useFetch('/api/user', {
  baseURL: 'http://localhost:3000',
})
</script>

<template>
  <div id="name">{{ data.name }}</div>
</template>
```

```ts
// @vitest-environment nuxt
import { it, expect, afterEach } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UserName from './UserName.vue'

import { setupNuxtMswServer } from '@redstardev/nuxt-msw/test-utils'
import { http, HttpResponse } from 'msw'

const mswServer = await setupNuxtMswServer({
  handlers: [
    http.get('http://localhost:3000/api/user', () =>
      HttpResponse.json({ name: 'msw server unit' }),
    ),
  ],
  serverOptions: {
    // onUnhandledFrame: 'bypass',
  },
})
afterEach(() => {
  // you can do anything with mswServer
  mswServer.resetHandlers()
})

it('displays message', async () => {
  // replace handler if needed
  // mswServer.use(
  //   http.get('/api/user', () => {
  //     return HttpResponse.json({
  //       name: 'msw server unit replaced',
  //     })
  //   })
  // )
  const component = await mountSuspended(UserName)

  expect(component.find('#name').text()).toBe('msw server unit')
})
```

Then you can run the test with `vitest`:

```bash
npx vitest
```

##### Note: `baseURL` in unit test

If you are using `$fetch` or `useFetch` with no `baseURL` set, and use path with no domain like `/some/path`. You can mock like following:

```ts
// for example
await useFetch('/api/user')

// mock with baseURL
const baseURL = 'http://localhost:3000'
await setupNuxtMswServer({
  baseURL,
  handlers: [
    http.get(baseURL + '/api/user', () => {
      return HttpResponse.json({ name: 'msw server unit' })
    }),
  ],
})
```

> [!NOTE]
> `baseURL` here is just a valid domain, it is not necessary to match nuxt server address. But if you run a real server and want msw fallback to there, you need to set baseURL to the real server address.

#### E2E Tests

`@nuxt/test-utils` uses Playwright as the E2E test driver, and it actually runs the Nuxt server and browser in a separate process. This means we can't directly modify mock in test.

To modify mocks in this situation, you need to employ workarounds, such as changing the mocks through [dynamic mock](https://mswjs.io/docs/best-practices/dynamic-mock-scenarios).

The way nuxt-msw runs in this situation is just like normal Nuxt application. So you can just use the same way to setup MSW server and worker.

```ts
// For example: dynamic mock
// Normal test case
test('normal mock', async ({ page, goto }) => {
  await goto('/', { waitUntil: 'hydration' })
  await expect(page.getByText('John')).toBeVisible()
})

// Alternative test case
test('test dynamic mock', async ({ page, goto }) => {
  // The server response still the same
  await goto('/?alternative=true', { waitUntil: 'hydration' })

  // Next, we click a button that make a request from client side
  await page.getByTestId('get-data-button').click()

  // We get a different response from same api endpoints
  await expect(page.getByText('Jane')).toBeVisible()
})
```

### Note: `$fetch` and `fetch` in `@nuxt/test-utils/e2e`

`@nuxt/test-utils/e2e` provide `$fetch` and `fetch` to make request to nuxt server in e2e test. `nuxt-msw` will do nothing with these two functions becuase they are outside the Nuxt application. So use them as normal.

```ts
import { $fetch, fetch } from '@nuxt/test-utils/e2e'

const html = await $fetch('/')
```

## Nuxt Layer

(Although I think the simplest way to share handlers is just share the handlers.) There may be some cases your teams want to share msw settings by [Nuxt layer](https://nuxt.com/docs/getting-started/layers). `nuxt-msw` also support this.

`nuxt-msw` will merge the worker and server configurations at each level. Depending on the configuration options, they will either be merged or overwritten. Below is the behavior of each option:

```ts
// worker and server options
{
  handlers: [] // merge. the higher level take precedence

  workerOptions: {
  } // merge. the higher level take precedence
  serverOptions: {
  } // merge. the higher level take precedence

  baseURL: '' // overwrite. the higher level take precedence

  onWorkerStarted: () => {} // merge. the lower level execute first
  onRequest: () => {} // merge. the lower level execute first
}
```

Here is how `nuxt.config` will be resolved:

```ts
export default defineNuxtConfig({
  msw: {
    includeLayer // overwrite. the higher level take precedence
    enable // overwrite. the higher level take precedence
    testUtils // overwrite. the higher level take precedence
    folderPath // every layer follow its own folderPath setting
  }
})
```

`folderPath` is the only option that is not merged. Each layer will follow its own `folderPath` setting. For example, if you set `folderPath` to `./msw` but set `~/msw` at the layer user level, nuxt-msw will find msw files in following folders:

- `~/msw`
- `/path-to-layer-folder/msw`

### nuxt layer and unit test

If you need share msw settings in layers for unit test, you can add a file named `unit.{ts|js|mjs|cjs}` in the layer folder (app level also support this file). The merge strategy is same as worker and server file.

`unit.{ts|js|mjs|cjs}` file will be run in Vitest environment, so you can access in this file. Acctually, a part of work of `setupNuxtMswServer` in unit test is import this file and merge the options.

`setupNuxtMswServer` accept the same options as `defineNuxtMswTestOptions` return. The options of `setupNuxtMswServer` will be merged with the options of `unit.{ts|js|mjs|cjs}` file. `setupNuxtMswServer` will take highest precedence.

```ts
import { http, HttpResponse } from 'msw'

export default defineNuxtMswTestOptions(() => {
  const handlers = [
    http.get('/api/user', () => {
      // ...and respond to them using this JSON response.
      return HttpResponse.json({
        id: 'Mock01',
        name: 'msw server unit',
      })
    }),
  ]
  return {
    baseURL: 'http://localhost:3000',
    handlers,
    serverOptions: {
      // onUnhandledFrame: 'bypass',
    },
  }
})
```

```ts
// xxx.spec.ts
import { setupNuxtMswServer } from '@redstardev/nuxt-msw/test-utils'
import { http, HttpResponse } from 'msw'

const mswServer = await setupNuxtMswServer(
  /**
   * You can still pass options to overwrite the options in unit.ts
   */
)
```

## Storybook

With [`@storybook-vue/nuxt`](https://storybook.nuxtjs.org) and [`msw-storybook-addon`](https://github.com/mswjs/msw-storybook-addon) 3, Storybook can mock requests with the handlers from your `worker.ts`. You do not need a second list of handlers.

Storybook builds with your Nuxt config, so the module loads the `worker.ts` file of every layer, as it does in the app. Let `msw-storybook-addon` start the worker, and do not start a second one from the module.

1. Turn on `storybook` only when Storybook runs. The Storybook CLI sets `process.env.STORYBOOK` to `'true'`.

   ```ts
   // nuxt.config.ts
   export default defineNuxtConfig({
     modules: ['@redstardev/nuxt-msw'],
     msw: {
       storybook: process.env.STORYBOOK === 'true',
     },
   })
   ```

2. Serve the folder that holds `mockServiceWorker.js`. Storybook does not serve the Nuxt `public` folder, and the worker cannot start without its script.

   ```ts
   // .storybook/main.ts
   export default {
     framework: '@storybook-vue/nuxt',
     staticDirs: ['../public'],
     // ...
   }
   ```

3. Pass `setupNuxtMswWorker` to `mswLoader`. It starts the worker with the `handlers` and `workerOptions` of your `worker.ts` files.

   ```ts
   // .storybook/preview.ts
   import { mswLoader } from 'msw-storybook-addon/csf3'
   import { setupNuxtMswWorker } from '@redstardev/nuxt-msw/storybook'

   export default {
     loaders: [mswLoader(setupNuxtMswWorker)],
   }
   ```

Stories can still override handlers with `parameters.msw`. `useNuxtMswWorker()` returns the worker that `setupNuxtMswWorker` started, so components can add handlers in stories too. `onWorkerStarted` does not run in Storybook, because it needs the Nuxt app that the module plugin passes to it.

Your `workerOptions` replace the default setup of `msw-storybook-addon`, which ignores the requests Storybook makes for its own files. If `worker.ts` warns on unhandled requests, Storybook's requests print warnings too. Set `onUnhandledFrame: 'bypass'` (`onUnhandledRequest` with MSW 2) in `worker.ts`, or skip Storybook's requests in your own `onUnhandledFrame` function.

To start the worker yourself, `getNuxtMswWorkerOptions()` returns the same `handlers` and `workerOptions` and starts nothing. `useNuxtMswWorker()` does not see a worker you start this way.

With `enable: false`, both helpers return no handlers. They read the `#nuxt-msw/worker-options` alias, so they only work in a build that uses your Nuxt config, such as `@storybook-vue/nuxt`.

## Contribution

<details>
  <summary>Local development</summary>

```bash
# Install dependencies
pnpm install

# Generate type stubs
pnpm dev:prepare

# Develop with the playground
pnpm dev

# Build the playground
pnpm dev:build

# Lint and check formatting with oxlint and oxfmt
pnpm lint

# Fix lint and formatting issues
pnpm lint:fix

# Type check the module and the playground
pnpm test:types

# Run unit test
pnpm test

# Run e2e test
pnpm test:pl

# Build the module with @nuxt/module-builder
pnpm build

# Lint, type check, and test
pnpm check
```

</details>

Releases are automated with [uppt](https://github.com/danielroe/uppt). Every push to `main` opens or updates a draft release pull request based on [Conventional Commits](https://www.conventionalcommits.org). Merging it tags the release, creates the GitHub release, and stages the package on npm through trusted publishing.

Learn more about [authoring nuxt module](https://nuxt.com/docs/guide/going-further/modules#module-anatomy)

<!-- Badges -->
<!-- [npm-version-src]: https://img.shields.io/npm/v/@redstardev/nuxt-msw/latest.svg?style=flat&colorA=020420&colorB=00DC82
[npm-version-href]: https://npmjs.com/package/@redstardev/nuxt-msw

[npm-downloads-src]: https://img.shields.io/npm/dm/@redstardev/nuxt-msw.svg?style=flat&colorA=020420&colorB=00DC82
[npm-downloads-href]: https://npmjs.com/package/@redstardev/nuxt-msw

[license-src]: https://img.shields.io/npm/l/@redstardev/nuxt-msw.svg?style=flat&colorA=020420&colorB=00DC82
[license-href]: https://npmjs.com/package/@redstardev/nuxt-msw

[nuxt-src]: https://img.shields.io/badge/Nuxt-020420?logo=nuxt.js
[nuxt-href]: https://nuxt.com -->
