import { createDefu } from 'defu'

const HOOK_KEYS = new Set(['onWorkerStarted', 'onRequest', 'afterResponse'])

/**
 * Merge that collects hook functions from every layer into an array
 * instead of letting the last layer win.
 */
const mergeWithHooks = createDefu((obj: Record<string, any>, key, value) => {
  if (!HOOK_KEYS.has(key as string)) {
    return false
  }
  const current = obj[key as string]
  if (typeof current === 'function' && typeof value === 'function') {
    obj[key as string] = [current, value]
  } else if (Array.isArray(current) && typeof value === 'function') {
    current.push(value)
  } else {
    obj[key as string] = value
  }
  return true
})

/**
 * Merge the options returned by every layer's msw file.
 * The last entry has the highest priority.
 */
export const mergeMswOptions = <T extends Record<string, any>>(options: T[]): T =>
  options.reduce<Record<string, any>>((acc, cur) => mergeWithHooks(cur, acc), {}) as T

/**
 * `handlers` only accepts an array since v0.2.0, but older configs may still pass a function.
 */
export const resolveHandlers = <T>(handlers: T[] | (() => T[]) | undefined): T[] =>
  (typeof handlers === 'function' ? handlers() : handlers) ?? []

export const toArray = <T>(value: T | T[] | undefined): T[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value]
