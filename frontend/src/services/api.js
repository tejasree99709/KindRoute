/**
 * API gateway shim.
 *
 * All service modules call through here. When VITE_API_URL is set, requests
 * will be forwarded to AWS Lambda via API Gateway. Until then every call
 * resolves against localStorage (see inventoryService, shelterService,
 * pickupService).
 *
 * Future integration: replace each `localImpl` with a fetch() call to
 *   `${import.meta.env.VITE_API_URL}/<path>`
 */

const API_URL = import.meta.env.VITE_API_URL || null

export function isRemote() {
  return !!API_URL
}

/**
 * Generic wrapper – reserved for future remote calls.
 * @param {string} method  HTTP method
 * @param {string} path    API path e.g. '/inventory'
 * @param {object} body    Request body (for POST/PUT/PATCH)
 */
export async function request(method, path, body = null) {
  if (!API_URL) {
    throw new Error('Remote API not configured. Use mock service implementations.')
  }
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body) opts.body = JSON.stringify(body)
  const res = await fetch(`${API_URL}${path}`, opts)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }))
    throw new Error(err.message || 'API error')
  }
  return res.json()
}
