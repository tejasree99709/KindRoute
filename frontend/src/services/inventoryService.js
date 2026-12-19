/**
 * Inventory service.
 *
 * When VITE_API_URL is set, every function calls the real Lambda endpoint.
 * Otherwise it falls back to the localStorage mock — no other code changes.
 */
import { isRemote, request } from './api.js'
import { KEYS } from './storageKeys.js'

// ── localStorage helpers (mock) ───────────────────────────────────────────────

function read() {
  return JSON.parse(localStorage.getItem(KEYS.INVENTORY) || '[]')
}
function write(data) {
  localStorage.setItem(KEYS.INVENTORY, JSON.stringify(data))
}
function uuid() {
  return 'inv-' + Date.now() + '-' + Math.floor(Math.random() * 10000)
}

// ── Public API ────────────────────────────────────────────────────────────────

/** Return all inventory items. */
export function getAllInventory() {
  if (isRemote()) return request('GET', '/inventory')
  return Promise.resolve(read())
}

/** Return items for a specific collection point. */
export function getInventoryByCollectionPoint(collectionPointId) {
  if (isRemote()) return request('GET', `/inventory?collectionPointId=${collectionPointId}`)
  return Promise.resolve(read().filter(i => i.collectionPointId === collectionPointId))
}

/** Return a single item by id. */
export function getInventoryById(id) {
  if (isRemote()) return request('GET', `/inventory/${id}`)
  const item = read().find(i => i.id === id)
  return item ? Promise.resolve(item) : Promise.reject(new Error('Inventory item not found'))
}

/**
 * Add a new donation (inventory record).
 * @param {{ itemType, quantity, collectionPointId, collectionPointName, location, addedBy }} payload
 */
export function addDonation(payload) {
  if (isRemote()) return request('POST', '/inventory', payload)

  // Mock implementation
  const all = read()
  const qty = Number(payload.quantity)
  if (!qty || qty <= 0) return Promise.reject(new Error('Quantity must be a positive number'))
  if (!payload.itemType) return Promise.reject(new Error('Item type is required'))

  const newItem = {
    id: uuid(),
    itemType: payload.itemType,
    totalQuantity: qty,
    availableQuantity: qty,
    collectionPointId:   payload.collectionPointId,
    collectionPointName: payload.collectionPointName,
    location:            payload.location,
    addedBy:             payload.addedBy || 'Unknown',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  write([...all, newItem])
  return Promise.resolve(newItem)
}

/**
 * Deduct `quantity` from availableQuantity.
 * Called only from pickupService as part of an atomic claim operation.
 * @internal – used by mock only; real backend handles this in the Lambda transaction.
 */
export function _deductInventory(inventoryId, quantity) {
  const all = read()
  const idx = all.findIndex(i => i.id === inventoryId)
  if (idx === -1) throw new Error('Inventory item not found')
  const item = all[idx]
  if (item.availableQuantity < quantity) throw new Error('Not enough available inventory')
  all[idx] = {
    ...item,
    availableQuantity: item.availableQuantity - quantity,
    updatedAt: new Date().toISOString(),
  }
  write(all)
  return all[idx]
}

/** Search + filter inventory (mock only; real backend filters via query params). */
export function searchInventory({ query = '', itemType = '', collectionPointId = '' } = {}) {
  if (isRemote()) {
    const params = new URLSearchParams()
    if (itemType)          params.set('itemType',          itemType)
    if (collectionPointId) params.set('collectionPointId', collectionPointId)
    return request('GET', `/inventory?${params.toString()}`)
  }

  let items = read()
  if (query) {
    const q = query.toLowerCase()
    items = items.filter(
      i =>
        i.collectionPointName.toLowerCase().includes(q) ||
        i.location.toLowerCase().includes(q) ||
        i.itemType.toLowerCase().includes(q)
    )
  }
  if (itemType)          items = items.filter(i => i.itemType          === itemType)
  if (collectionPointId) items = items.filter(i => i.collectionPointId === collectionPointId)
  return Promise.resolve(items)
}
