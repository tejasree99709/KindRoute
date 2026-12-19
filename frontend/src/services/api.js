/**
 * API gateway shim.
 *
 * When VITE_API_URL is defined in .env, every service call goes to the real
 * AWS Lambda / API Gateway backend. Without it, the mock localStorage
 * implementations are used automatically (the service files fall back).
 *
 * To switch to AWS:
 *   1. Deploy the SAM template (infrastructure/templates/template.yaml)
 *   2. Copy the ApiUrl from the CloudFormation output
 *   3. Create frontend/.env:
 *        VITE_API_URL=https://<id>.execute-api.ap-south-1.amazonaws.com/dev
 *   4. Restart the Vite dev server
 */

export const API_URL = import.meta.env.VITE_API_URL || null

export function isRemote() {
  return !!API_URL
}

/**
 * Make an authenticated request to the API Gateway.
 * @param {string} method  'GET' | 'POST' | 'PATCH' | 'DELETE'
 * @param {string} path    e.g. '/inventory'
 * @param {object} [body]  JSON body for POST / PATCH
 * @returns {Promise<any>} Parsed response body
 * @throws {Error} with a readable message on 4xx / 5xx
 */
export async function request(method, path, body = null) {
  if (!API_URL) {
    throw new Error(
      'Remote API not configured. Set VITE_API_URL in your .env file.'
    )
  }

  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body) opts.body = JSON.stringify(body)

  const res = await fetch(`${API_URL}${path}`, opts)

  if (!res.ok) {
    let message = `HTTP ${res.status}`
    try {
      const json = await res.json()
      message = json.error || json.message || message
    } catch { /* non-JSON error body */ }
    throw new Error(message)
  }

  // 204 No Content
  if (res.status === 204) return null

  return res.json()
}
