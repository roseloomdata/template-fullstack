import {
  apiErrorMessage,
  connectionMessage,
  statusMessage,
  type Params,
} from '@/lib/errorMessages'

/**
 * Why a request failed: no network at all, a network that dropped or a
 * server that did not answer in time (worth trying again), or an answer
 * from the server (its status says the rest).
 */
export type FailureKind = 'offline' | 'network' | 'timeout' | 'http'

/** One invalid field of a 422 (backend/app/core/errors.py `field_error`). */
export interface FieldError {
  /** The field's path in the body, dotted (`items.0.title`). */
  field: string
  /** Pydantic's code (`string_too_short`) or the backend's own. */
  code: string
  /** English, for developers. */
  detail: string
  params?: Params
}

export class ApiError extends Error {
  /** The HTTP status; 0 when no answer came back. */
  readonly status: number
  readonly kind: FailureKind
  /** The API's stable code (`item_not_found`); see lib/errorMessages. */
  readonly code?: string
  readonly params?: Params
  /** The server's English explanation, for developers and logs. */
  readonly detail?: string
  /** The server's reference for this request, to quote to support. */
  readonly requestId?: string
  /** A 422's invalid fields, for forms that point at one. */
  readonly fieldErrors: FieldError[]

  /** `message` is the sentence to show, in the user's language. */
  constructor(
    status: number,
    message: string,
    options: {
      kind?: FailureKind
      code?: string
      params?: Params
      detail?: string
      requestId?: string
      fieldErrors?: FieldError[]
    } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.kind = options.kind ?? 'http'
    this.code = options.code
    this.params = options.params
    this.detail = options.detail
    this.requestId = options.requestId
    this.fieldErrors = options.fieldErrors ?? []
  }
}

/** Statuses a later attempt may get past: timeout, rate limit, outage. */
const TRANSIENT = new Set([408, 425, 429, 500, 502, 503, 504])

/** Whether trying the same request again may succeed. */
export function isTransient(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false
  return error.kind !== 'http' || TRANSIENT.has(error.status)
}

const TIMEOUT_MS = 30_000

export interface RequestOptions extends RequestInit {
  /** Give up after this many milliseconds (default 30 s). */
  timeout?: number
}

/** JSON request to the backend. Throws ApiError with a message to show. */
export async function request<T>(
  url: string,
  { timeout = TIMEOUT_MS, signal, ...init }: RequestOptions = {},
): Promise<T> {
  const call = deadline(timeout, signal)
  try {
    // TanStack Query is the cache: never let the browser replay an answer.
    const res = await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...init,
      signal: call.signal,
    })
    if (!res.ok) throw await httpError(res)
    if (res.status === 204 || res.status === 202) return undefined as T
    return (await res.json()) as T
  } catch (error) {
    throw failure(error, call)
  } finally {
    call.done()
  }
}

export function sendJson<T>(
  url: string,
  method: string,
  body?: unknown,
  options?: RequestOptions,
) {
  return request<T>(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...options,
  })
}

// Internals

interface Deadline {
  signal: AbortSignal
  timedOut: () => boolean
  cancelled: () => boolean
  done: () => void
}

/** An abort signal that fires after `ms`, or when the caller's own does
 *  (TanStack Query cancelling a query no one watches any more). */
function deadline(ms: number, outer?: AbortSignal | null): Deadline {
  const controller = new AbortController()
  let expired = false
  const timer = setTimeout(() => {
    expired = true
    controller.abort()
  }, ms)
  const forward = () => controller.abort(outer?.reason)
  if (outer?.aborted) forward()
  else outer?.addEventListener('abort', forward, { once: true })
  return {
    signal: controller.signal,
    timedOut: () => expired,
    cancelled: () => !expired && !!outer?.aborted,
    done: () => {
      clearTimeout(timer)
      outer?.removeEventListener('abort', forward)
    },
  }
}

/** Any failure as an ApiError, except a cancellation, rethrown as is. */
function failure(error: unknown, call: Deadline): unknown {
  if (error instanceof ApiError) return error
  if (call.cancelled()) return error
  if (call.timedOut()) {
    return new ApiError(0, connectionMessage('timeout'), { kind: 'timeout' })
  }
  // fetch rejects with a TypeError when no answer came back (no network, DNS,
  // connection reset); a body cut short is the same.
  if (error instanceof TypeError || isAbort(error)) {
    return navigator.onLine === false
      ? new ApiError(0, connectionMessage('offline'), { kind: 'offline' })
      : new ApiError(0, connectionMessage('network'), { kind: 'network' })
  }
  return error
}

const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError'

interface ErrorBody {
  code?: unknown
  detail?: unknown
  params?: unknown
  request_id?: unknown
  errors?: unknown
}

/** The server's answer as an ApiError whose message is in the user's
 *  language: chosen from its `code`, else from the status. */
async function httpError(res: Response): Promise<ApiError> {
  let data: ErrorBody | null = null
  try {
    data = await res.json()
  } catch {
    // Not JSON: a proxy's page while the backend is down or restarting.
  }
  const code = typeof data?.code === 'string' ? data.code : undefined
  const params = isParams(data?.params) ? data.params : undefined
  const fieldErrors = Array.isArray(data?.errors)
    ? (data.errors as FieldError[])
    : []
  const requestId =
    (typeof data?.request_id === 'string' && data.request_id) ||
    res.headers.get('x-request-id') ||
    undefined
  const [only] = fieldErrors
  const message =
    (fieldErrors.length === 1 && apiErrorMessage(only.code, only.params)) ||
    apiErrorMessage(code, params) ||
    statusMessage(res.status)
  return new ApiError(res.status, message, {
    code,
    params,
    detail: typeof data?.detail === 'string' ? data.detail : undefined,
    requestId,
    fieldErrors,
  })
}

const isParams = (value: unknown): value is Params =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
