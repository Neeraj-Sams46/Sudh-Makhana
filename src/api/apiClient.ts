import { API_CONFIG, type ApiEndpoint, type ApiModule, type ApiOperation } from '../config/api.config'

export type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export class ApiConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiConfigurationError'
  }
}

export function isMockMode(): boolean {
  return API_CONFIG.MODE === 'MOCK'
}

export function getSynchronousModeValue<Result>(mockValue: () => Result, serverFallback: Result): Result {
  return isMockMode() ? mockValue() : serverFallback
}

export async function runApiOperation<Module extends ApiModule, Operation extends ApiOperation<Module>, Result>(
  module: Module,
  operation: Operation,
  mockImplementation: () => Result | Promise<Result>,
  options: ApiRequestOptions = {},
): Promise<Result> {
  if (isMockMode()) return mockImplementation()

  const endpoint: ApiEndpoint = API_CONFIG.ENDPOINTS[module][operation] as ApiEndpoint
  if (!API_CONFIG.SERVER_BASE_URL.trim()) {
    throw new ApiConfigurationError(`SERVER_BASE_URL is not configured for ${module}.${String(operation)}.`)
  }
  if (!endpoint?.trim()) {
    throw new ApiConfigurationError(`No server endpoint is configured for ${module}.${String(operation)}.`)
  }

  const baseUrl = API_CONFIG.SERVER_BASE_URL.replace(/\/+$/, '')
  const path = endpoint.replace(/^\/+/, '')
  const headers = new Headers()
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch(`${baseUrl}/${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })

  if (!response.ok) {
    const responseText = await response.text()
    throw new Error(`Request for ${module}.${String(operation)} failed (${response.status}): ${responseText || response.statusText}`)
  }
  if (response.status === 204) return undefined as Result
  return await response.json() as Result
}
