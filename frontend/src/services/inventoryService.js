/**
 * Inventory service – mock implementation backed by localStorage.
 *
 * Future: replace each function body with a call to request() from api.js
 * pointing at the corresponding AWS Lambda endpoint.
 */
import { KEYS } from './storageKeys.js'

function read() {
  return JSON.parse(localStorage.getItem(KEYS.INVENTORY) || '[]')
}
function write(data) {
  localStorage.setItem(KEYS.INVENTORY, JSON.stringify(data))
}

function uuid() {
  return 'inv-' + Date.now() + '-' + Math.floor(Math.random() * 10000)
}

/** Return all inventory items. */
export function getAllInventory() {
  return Promise.resolve(read())
}

/** Return items for a specific collection point. */
export function getInventoryByCollectionPoint(collectionPointId) {
  return Promise.resolve(read().filter(i => i.collectionPointId === collectionPointId))
}

/** Return a single item by id. */
export function getInventoryById(id) {
  const item = read().find(i => i.id === id)
  return item ? Promise.resolve(item) : Promise.reject(new Error('Inventory item not found'))
}

/**
 * Add a new donation (inventory record).
 * @param {{ itemType, quantity, collectionPointId, collectionPointName, location, addedBy }} payload
 */
export function addDonation(payload) {
  const all = read()
  const qty = Number(payload.quantity)
  if (!qty || qty <= 0) return Promise.reject(new Error('Quantity must be a positive number'))
  if (!payload.itemType) return Promise.reject(new Error('Item type is required'))

  const newItem = {
    id: uuid(),
    itemType: payload.itemType,
    totalQuantity: qty,
    availableQuantity: qty,
    collectionPointId: payload.collectionPointId,
    collectionPointName: payload.collectionPointName,
    location: payload.location,
    addedBy: payload.addedBy || 'Unknown',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  write([...all, newItem])
  return Promise.resolve(newItem)
}

/**
 * Deduct `quantity` from availableQuantity.
 * Called only from pickupService as part of an atomic claim operation.
 * @internal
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

/** Search + filter inventory. */
export function searchInventory({ query = '', itemType = '', collectionPointId = '' } = {}) {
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
  if (itemType) items = items.filter(i => i.itemType === itemType)
  if (collectionPointId) items = items.filter(i => i.collectionPointId === collectionPointId)
  return Promise.resolve(items)
}
