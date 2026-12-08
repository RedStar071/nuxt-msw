# Contributing to @redstardev/nuxt-msw

Thank you for your interest in contributing! Please be respectful and constructive in every interaction. See the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Goals

`@redstardev/nuxt-msw` is a Nuxt module that runs [MSW](https://mswjs.io) in the browser, in the Nitro server, and in `@nuxt/test-utils` unit tests.

- Support Nuxt `^4.6.0 || ^5.0.0`. Do not add code for Nuxt 3.
- Runtime code works with Nitro v2 (Nuxt 4) and the Nitro v2 compatibility layer of Nuxt 5. Do not use APIs that exist only in Nuxt 5.
- `src/runtime/test-utils.ts` works with h3 v1 and h3 v2, and endpoints registered with `registerEndpoint` keep priority over MSW handlers.

## Getting started

You need Node.js `^22.22.3`, `^24.15.0`, or `>=26.0.0`, and [pnpm](https://pnpm.io/) (npm and yarn are not supported).

1. Fork the repository, then clone your fork:

   ```bash
   git clone https://github.com/<your-username>/nuxt-msw.git
   cd nuxt-msw
   ```

2. Install dependencies and generate the type stubs:

   ```bash
   pnpm install
   pnpm run dev:prepare
   ```

3. Start the playground:

   ```bash
   pnpm run dev
   ```

## Project structure

- `src/module.ts`: reads the options files of each layer and writes `.nuxt/nuxt-msw/*-options.mjs`.
- `src/runtime/nitro/plugin.ts`: starts the MSW server in Nitro.
- `src/runtime/plugin.client.ts`: starts the MSW worker in the browser.
- `src/runtime/test-utils.ts`: `setupNuxtMswServer` for unit tests.
- `src/runtime/utils/options.ts`: merges the options of all layers.
- `playground/` and `test/fixtures/*`: Nuxt apps used for development and tests.

## Commands

```bash
pnpm run dev:prepare   # stub the module and generate types
pnpm run dev           # run the playground
pnpm run lint:fix      # apply oxlint fixes and oxfmt formatting
pnpm run test:types    # type check the module and the playground
pnpm run test          # run the unit tests
pnpm run check         # oxlint, oxfmt --check, vue-tsc, vitest
pnpm run build         # build with @nuxt/module-builder
```

oxfmt owns formatting and oxlint runs in CI, so run `pnpm run lint:fix` instead of fixing style by hand.

## Submitting changes

1. Create a branch from `main`.
2. Make your change, and add or update tests for it.
3. Run `pnpm run check` and fix every failure.
4. Push the branch to your fork.
5. Open a pull request against `main`. Describe why the change is needed, and link the issue it addresses.

### Commit messages and pull request titles

Releases are cut by [uppt](https://github.com/danielroe/uppt), which picks the next version from [Conventional Commits](https://www.conventionalcommits.org/). Pull requests are squashed, so the pull request title becomes the commit message on `main`.

Format: `type(scope): description`

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.

Mark a breaking change with `!` after the type, or with a `BREAKING CHANGE:` footer.

Examples:

- `feat: support a custom worker script`
- `fix: keep registerEndpoint ahead of MSW handlers`
- `feat!: drop support for Node.js 20`

## Questions

Open an [issue](https://github.com/RedStar071/nuxt-msw/issues) for a bug or a feature request. Problems in MSW itself belong in the [MSW repository](https://github.com/mswjs/msw/issues).

## License

By contributing, you agree that your contributions are licensed under the [MIT License](./LICENSE).
