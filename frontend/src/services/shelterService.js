/**
 * Shelter request service.
 *
 * When VITE_API_URL is set, every function calls the real Lambda endpoint.
 * Otherwise it falls back to the localStorage mock.
 */
import { isRemote, request } from './api.js'
import { KEYS } from './storageKeys.js'

// ── localStorage helpers (mock) ───────────────────────────────────────────────

function read() {
  return JSON.parse(localStorage.getItem(KEYS.SHELTER_REQUESTS) || '[]')
}
function write(data) {
  localStorage.setItem(KEYS.SHELTER_REQUESTS, JSON.stringify(data))
}
function uuid() {
  return 'req-' + Date.now() + '-' + Math.floor(Math.random() * 10000)
}

// ── Public API ────────────────────────────────────────────────────────────────

export function getAllRequests() {
  if (isRemote()) return request('GET', '/requests')
  return Promise.resolve(read())
}

export function getOpenRequests() {
  if (isRemote()) return request('GET', '/requests?status=OPEN')
  return Promise.resolve(read().filter(r => r.status === 'OPEN'))
}

export function getRequestsByShelterId(shelterId) {
  if (isRemote()) return request('GET', `/requests?shelterId=${shelterId}`)
  return Promise.resolve(read().filter(r => r.shelterId === shelterId))
}

export function getRequestById(id) {
  if (isRemote()) return request('GET', `/requests/${id}`)
  const r = read().find(r => r.id === id)
  return r ? Promise.resolve(r) : Promise.reject(new Error('Request not found'))
}

/**
 * Create a new shelter request.
 * @param {{ shelterId, shelterName, location, itemType, requestedQuantity, notes }} payload
 */
export function createRequest(payload) {
  if (isRemote()) return request('POST', '/requests', payload)

  // Mock implementation
  const all = read()
  const qty = Number(payload.requestedQuantity)
  if (!qty || qty <= 0) return Promise.reject(new Error('Quantity must be positive'))
  if (!payload.itemType)    return Promise.reject(new Error('Item type is required'))
  if (!payload.shelterName) return Promise.reject(new Error('Shelter name is required'))

  const newReq = {
    id: uuid(),
    shelterId:         payload.shelterId,
    shelterName:       payload.shelterName,
    location:          payload.location || '',
    itemType:          payload.itemType,
    requestedQuantity: qty,
    fulfilledQuantity: 0,
    remainingQuantity: qty,
    status:            'OPEN',
    notes:             payload.notes || '',
    createdAt:         new Date().toISOString(),
    updatedAt:         new Date().toISOString(),
  }
  write([...all, newReq])
  return Promise.resolve(newReq)
}

/**
 * Fulfill `quantity` units against a shelter request.
 * @internal – used by mock claimPickup only; real backend handles this via Lambda transaction.
 */
export function _fulfillRequest(requestId, quantity) {
  const all = read()
  const idx = all.findIndex(r => r.id === requestId)
  if (idx === -1) throw new Error('Shelter request not found')
  const req = all[idx]
  if (req.remainingQuantity < quantity) throw new Error('Quantity exceeds remaining requirement')
  const newRemaining = req.remainingQuantity - quantity
  all[idx] = {
    ...req,
    fulfilledQuantity: req.fulfilledQuantity + quantity,
    remainingQuantity: newRemaining,
    status:            newRemaining === 0 ? 'FULFILLED' : 'OPEN',
    updatedAt:         new Date().toISOString(),
  }
  write(all)
  return all[idx]
}
