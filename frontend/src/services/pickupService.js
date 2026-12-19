/**
 * Pickup service – the central authority for claim logic.
 *
 * MOCK MODE  (no VITE_API_URL):
 *   claimPickup() performs a synchronous "transaction" across all three
 *   localStorage stores — inventory, shelter requests, and pickup records
 *   are always consistent within the same call stack.
 *
 * REAL MODE  (VITE_API_URL set):
 *   Every function delegates to the Lambda endpoint which uses a DynamoDB
 *   TransactWriteItems — the real atomic guarantee.
 *
 * Valid status transitions:
 *   CLAIMED → PICKED_UP → DELIVERED
 */
import { isRemote, request } from './api.js'
import { KEYS } from './storageKeys.js'
import { _deductInventory } from './inventoryService.js'
import { _fulfillRequest }  from './shelterService.js'

// ── localStorage helpers (mock) ───────────────────────────────────────────────

function read() {
  return JSON.parse(localStorage.getItem(KEYS.PICKUPS) || '[]')
}
function write(data) {
  localStorage.setItem(KEYS.PICKUPS, JSON.stringify(data))
}
function uuid() {
  return 'pick-' + Date.now() + '-' + Math.floor(Math.random() * 10000)
}

const VALID_TRANSITIONS = {
  CLAIMED:   ['PICKED_UP'],
  PICKED_UP: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
}

// ── Public API ────────────────────────────────────────────────────────────────

export function getAllPickups() {
  if (isRemote()) return request('GET', '/pickups')
  return Promise.resolve(read())
}

export function getPickupsByVolunteer(volunteerId) {
  if (isRemote()) return request('GET', `/pickups?volunteerId=${volunteerId}`)
  return Promise.resolve(read().filter(p => p.volunteerId === volunteerId))
}

/**
 * Claim a pickup.
 *
 * Business rules enforced (both in mock and by the Lambda):
 *  1. quantity > 0
 *  2. quantity ≤ availableInventory
 *  3. quantity ≤ remainingRequestQuantity
 *  4. Inventory item must have available stock
 *  5. Shelter request must be OPEN
 *
 * @param {{
 *   volunteerId, volunteerName,
 *   inventoryId, requestId,
 *   itemType, quantity,
 *   collectionPointName, collectionPointLocation,
 *   shelterName, shelterLocation
 * }} payload
 */
export function claimPickup(payload) {
  if (isRemote()) return request('POST', '/pickups', payload)

  // ── Mock implementation (localStorage) ──────────────────────────────────────
  const qty = Number(payload.quantity)

  if (!qty || qty <= 0)
    return Promise.reject(new Error('Quantity must be a positive number'))
  if (!payload.volunteerId)  return Promise.reject(new Error('Volunteer ID is required'))
  if (!payload.inventoryId)  return Promise.reject(new Error('Inventory item is required'))
  if (!payload.requestId)    return Promise.reject(new Error('Shelter request is required'))

  const inventory = JSON.parse(localStorage.getItem(KEYS.INVENTORY)        || '[]')
  const requests  = JSON.parse(localStorage.getItem(KEYS.SHELTER_REQUESTS) || '[]')

  const invItem = inventory.find(i => i.id === payload.inventoryId)
  const reqItem = requests.find(r  => r.id === payload.requestId)

  if (!invItem) return Promise.reject(new Error('Inventory item not found'))
  if (!reqItem) return Promise.reject(new Error('Shelter request not found'))

  if (invItem.availableQuantity <= 0)
    return Promise.reject(new Error('Selected inventory has no available stock'))
  if (reqItem.status !== 'OPEN')
    return Promise.reject(new Error('Shelter request is already fulfilled'))
  if (qty > invItem.availableQuantity)
    return Promise.reject(new Error(
      `Quantity (${qty}) exceeds available inventory (${invItem.availableQuantity})`
    ))
  if (qty > reqItem.remainingQuantity)
    return Promise.reject(new Error(
      `Quantity (${qty}) exceeds shelter's remaining requirement (${reqItem.remainingQuantity})`
    ))

  // Atomic update — both throw synchronously if limits are exceeded
  try {
    _deductInventory(payload.inventoryId, qty)
    _fulfillRequest(payload.requestId, qty)
  } catch (e) {
    return Promise.reject(e)
  }

  const pickup = {
    id:                      uuid(),
    volunteerId:             payload.volunteerId,
    volunteerName:           payload.volunteerName,
    inventoryId:             payload.inventoryId,
    collectionPointName:     payload.collectionPointName,
    collectionPointLocation: payload.collectionPointLocation,
    requestId:               payload.requestId,
    shelterName:             payload.shelterName,
    shelterLocation:         payload.shelterLocation,
    itemType:                payload.itemType,
    quantity:                qty,
    status:                  'CLAIMED',
    claimedAt:               new Date().toISOString(),
    updatedAt:               new Date().toISOString(),
  }

  write([...read(), pickup])
  return Promise.resolve(pickup)
}

/**
 * Update pickup status.
 * Only allows forward transitions (CLAIMED → PICKED_UP → DELIVERED).
 */
export function updatePickupStatus(pickupId, newStatus) {
  if (isRemote()) return request('PATCH', `/pickups/${pickupId}`, { status: newStatus })

  // Mock implementation
  const all = read()
  const idx = all.findIndex(p => p.id === pickupId)
  if (idx === -1) return Promise.reject(new Error('Pickup not found'))

  const pickup  = all[idx]
  const allowed = VALID_TRANSITIONS[pickup.status] || []
  if (!allowed.includes(newStatus)) {
    return Promise.reject(new Error(
      `Cannot transition from ${pickup.status} to ${newStatus}`
    ))
  }

  all[idx] = { ...pickup, status: newStatus, updatedAt: new Date().toISOString() }
  write(all)
  return Promise.resolve(all[idx])
}
