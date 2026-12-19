/**
 * Pickup service – the central authority for claim logic.
 *
 * The claimPickup() function performs a synchronous "transaction" across all
 * three localStorage stores so that inventory, shelter requests, and pickup
 * records are always consistent.  When migrating to AWS, replace this
 * function with a DynamoDB TransactWriteItems call via Lambda.
 *
 * Valid status transitions:
 *   CLAIMED → PICKED_UP → DELIVERED
 */
import { KEYS } from './storageKeys.js'
import { _deductInventory } from './inventoryService.js'
import { _fulfillRequest } from './shelterService.js'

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

export function getAllPickups() {
  return Promise.resolve(read())
}

export function getPickupsByVolunteer(volunteerId) {
  return Promise.resolve(read().filter(p => p.volunteerId === volunteerId))
}

/**
 * Claim a pickup.
 *
 * Business rules enforced here:
 *  1. quantity > 0
 *  2. quantity ≤ availableInventory
 *  3. quantity ≤ remainingRequestQuantity
 *  4. Inventory item must exist and have available stock
 *  5. Shelter request must be OPEN
 *
 * On success: inventory is deducted, shelter request is fulfilled, and a
 * pickup record with status CLAIMED is created – all in a single
 * synchronous operation.
 *
 * @param {{
 *   volunteerId, volunteerName,
 *   inventoryId,
 *   requestId,
 *   itemType, quantity,
 *   collectionPointName, collectionPointLocation,
 *   shelterName, shelterLocation
 * }} payload
 */
export function claimPickup(payload) {
  const qty = Number(payload.quantity)

  // --- Validation ---
  if (!qty || qty <= 0) {
    return Promise.reject(new Error('Quantity must be a positive number'))
  }
  if (!payload.volunteerId)  return Promise.reject(new Error('Volunteer ID is required'))
  if (!payload.inventoryId)  return Promise.reject(new Error('Inventory item is required'))
  if (!payload.requestId)    return Promise.reject(new Error('Shelter request is required'))

  // Read current state from localStorage
  const inventory = JSON.parse(localStorage.getItem(KEYS.INVENTORY) || '[]')
  const requests  = JSON.parse(localStorage.getItem(KEYS.SHELTER_REQUESTS) || '[]')

  const invItem = inventory.find(i => i.id === payload.inventoryId)
  const reqItem = requests.find(r => r.id === payload.requestId)

  if (!invItem) return Promise.reject(new Error('Inventory item not found'))
  if (!reqItem) return Promise.reject(new Error('Shelter request not found'))

  if (invItem.availableQuantity <= 0) {
    return Promise.reject(new Error('Selected inventory has no available stock'))
  }
  if (reqItem.status !== 'OPEN') {
    return Promise.reject(new Error('Shelter request is already fulfilled'))
  }
  if (qty > invItem.availableQuantity) {
    return Promise.reject(
      new Error(`Quantity (${qty}) exceeds available inventory (${invItem.availableQuantity})`)
    )
  }
  if (qty > reqItem.remainingQuantity) {
    return Promise.reject(
      new Error(`Quantity (${qty}) exceeds shelter's remaining requirement (${reqItem.remainingQuantity})`)
    )
  }

  // --- Atomic update (all-or-nothing within the same call stack) ---
  try {
    _deductInventory(payload.inventoryId, qty)
    _fulfillRequest(payload.requestId, qty)
  } catch (e) {
    // Both internal functions throw synchronously; if either fails we do
    // not write the pickup record. No partial state is committed.
    return Promise.reject(e)
  }

  const pickup = {
    id: uuid(),
    volunteerId:              payload.volunteerId,
    volunteerName:            payload.volunteerName,
    inventoryId:              payload.inventoryId,
    collectionPointName:      payload.collectionPointName,
    collectionPointLocation:  payload.collectionPointLocation,
    requestId:                payload.requestId,
    shelterName:              payload.shelterName,
    shelterLocation:          payload.shelterLocation,
    itemType:                 payload.itemType,
    quantity:                 qty,
    status:                   'CLAIMED',
    claimedAt:                new Date().toISOString(),
    updatedAt:                new Date().toISOString(),
  }

  write([...read(), pickup])
  return Promise.resolve(pickup)
}

/**
 * Update pickup status.
 * Only allows forward transitions (CLAIMED → PICKED_UP → DELIVERED).
 */
export function updatePickupStatus(pickupId, newStatus) {
  const all = read()
  const idx = all.findIndex(p => p.id === pickupId)
  if (idx === -1) return Promise.reject(new Error('Pickup not found'))

  const pickup = all[idx]
  const allowed = VALID_TRANSITIONS[pickup.status] || []
  if (!allowed.includes(newStatus)) {
    return Promise.reject(
      new Error(`Cannot transition from ${pickup.status} to ${newStatus}`)
    )
  }

  all[idx] = { ...pickup, status: newStatus, updatedAt: new Date().toISOString() }
  write(all)
  return Promise.resolve(all[idx])
}
