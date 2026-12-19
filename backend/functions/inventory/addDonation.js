'use strict'

/**
 * POST /inventory
 *
 * Body: { itemType, quantity, collectionPointId, collectionPointName, location, addedBy }
 *
 * Creates a new inventory record. Both totalQuantity and availableQuantity
 * are set to the submitted quantity — no pickups have happened yet.
 */

const { PutCommand }   = require('@aws-sdk/lib-dynamodb')
const { docClient }    = require('../../shared/dynamodb/client')
const { ok, badRequest, serverError, preflight } = require('../../shared/utils/response')
const { requiredString, positiveInteger, oneOf, collect } = require('../../shared/utils/validate')
const { inventoryId }  = require('../../shared/utils/id')

const TABLE      = process.env.INVENTORY_TABLE
const ITEM_TYPES = ['blanket', 'jacket']

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return preflight()

  let body
  try {
    body = JSON.parse(event.body || '{}')
  } catch {
    return badRequest('Invalid JSON body')
  }

  const { itemType, quantity, collectionPointId, collectionPointName, location, addedBy } = body

  const err = collect(
    oneOf(itemType, ITEM_TYPES, 'itemType'),
    positiveInteger(quantity, 'quantity'),
    requiredString(collectionPointId,   'collectionPointId'),
    requiredString(collectionPointName, 'collectionPointName'),
    requiredString(location,            'location'),
  )
  if (err) return badRequest(err)

  const qty  = Number(quantity)
  const now  = new Date().toISOString()
  const item = {
    id:                  inventoryId(),
    itemType,
    totalQuantity:       qty,
    availableQuantity:   qty,
    collectionPointId,
    collectionPointName,
    location,
    addedBy:             addedBy || 'Unknown',
    createdAt:           now,
    updatedAt:           now,
  }

  try {
    await docClient.send(new PutCommand({ TableName: TABLE, Item: item }))
    return ok(item)
  } catch (err) {
    console.error('addDonation error', err)
    return serverError(err.message)
  }
}
