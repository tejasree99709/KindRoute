'use strict'

/**
 * Simple ID generators.
 * Uses crypto.randomUUID when available (Node 14.17+), otherwise falls back
 * to a timestamp + random suffix. Replace with UUID v4 lib if preferred.
 */

const crypto = require('crypto')

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function inventoryId()       { return `inv-${uuid()}` }
function shelterRequestId()  { return `req-${uuid()}` }
function pickupId()          { return `pick-${uuid()}` }

module.exports = { uuid, inventoryId, shelterRequestId, pickupId }
