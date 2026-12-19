'use strict'

/**
 * POST /pickups
 *
 * The most critical backend operation. Atomically:
 *   1. Reads and validates the inventory item (availableQuantity >= qty)
 *   2. Reads and validates the shelter request (remainingQuantity >= qty, status=OPEN)
 *   3. Executes a DynamoDB TransactWriteItems that:
 *        a. Decrements inventory.availableQuantity  (with condition check)
 *        b. Decrements shelterRequest.remainingQuantity + updates status (with condition check)
 *        c. Puts the new Pickup record
 *
 * If any condition fails (race condition, over-claim attempt) DynamoDB rejects
 * the entire transaction — no partial state is ever written.
 *
 * Body: {
 *   volunteerId, volunteerName,
 *   inventoryId, requestId,
 *   itemType, quantity,
 *   collectionPointName, collectionPointLocation,
 *   shelterName, shelterLocation
 * }
 */

const { GetCommand, TransactWriteCommand } = require('@aws-sdk/lib-dynamodb')
const { TransactionCanceledException }     = require('@aws-sdk/client-dynamodb')
const { docClient }   = require('../../shared/dynamodb/client')
const { ok, badRequest, conflict, notFound, serverError, preflight } = require('../../shared/utils/response')
const { requiredString, positiveInteger, collect } = require('../../shared/utils/validate')
const { pickupId }    = require('../../shared/utils/id')

const INV_TABLE = process.env.INVENTORY_TABLE
const REQ_TABLE = process.env.SHELTER_REQUESTS_TABLE
const PCK_TABLE = process.env.PICKUPS_TABLE

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return preflight()

  let body
  try {
    body = JSON.parse(event.body || '{}')
  } catch {
    return badRequest('Invalid JSON body')
  }

  const {
    volunteerId, volunteerName,
    inventoryId, requestId,
    itemType, quantity,
    collectionPointName, collectionPointLocation,
    shelterName, shelterLocation,
  } = body

  // --- Validate inputs ---
  const err = collect(
    requiredString(volunteerId,   'volunteerId'),
    requiredString(volunteerName, 'volunteerName'),
    requiredString(inventoryId,   'inventoryId'),
    requiredString(requestId,     'requestId'),
    requiredString(itemType,      'itemType'),
    positiveInteger(quantity,     'quantity'),
    requiredString(collectionPointName, 'collectionPointName'),
    requiredString(shelterName,   'shelterName'),
  )
  if (err) return badRequest(err)

  const qty = Number(quantity)

  // --- Read current state to give meaningful errors before attempting the transaction ---
  const [invResult, reqResult] = await Promise.all([
    docClient.send(new GetCommand({ TableName: INV_TABLE, Key: { id: inventoryId } })),
    docClient.send(new GetCommand({ TableName: REQ_TABLE, Key: { id: requestId   } })),
  ])

  const invItem = invResult.Item
  const reqItem = reqResult.Item

  if (!invItem) return notFound('Inventory item not found')
  if (!reqItem) return notFound('Shelter request not found')

  if (invItem.availableQuantity <= 0)
    return conflict('Selected inventory has no available stock')
  if (reqItem.status !== 'OPEN')
    return conflict('Shelter request is already fulfilled')
  if (qty > invItem.availableQuantity)
    return conflict(`Quantity (${qty}) exceeds available inventory (${invItem.availableQuantity})`)
  if (qty > reqItem.remainingQuantity)
    return conflict(`Quantity (${qty}) exceeds shelter's remaining requirement (${reqItem.remainingQuantity})`)

  // --- Build the atomic transaction ---
  const now      = new Date().toISOString()
  const newPickup = {
    id:                      pickupId(),
    volunteerId,
    volunteerName,
    inventoryId,
    collectionPointName,
    collectionPointLocation: collectionPointLocation || '',
    requestId,
    shelterName,
    shelterLocation:         shelterLocation || '',
    itemType,
    quantity:                qty,
    status:                  'CLAIMED',
    claimedAt:               now,
    updatedAt:               now,
  }

  const newInvAvailable = invItem.availableQuantity - qty
  const newRemaining    = reqItem.remainingQuantity - qty
  const newReqStatus    = newRemaining === 0 ? 'FULFILLED' : 'OPEN'

  const transact = new TransactWriteCommand({
    TransactItems: [
      // 1. Decrement inventory availableQuantity
      {
        Update: {
          TableName:                 INV_TABLE,
          Key:                       { id: inventoryId },
          UpdateExpression:          'SET availableQuantity = :newAvail, updatedAt = :now',
          ConditionExpression:       'availableQuantity >= :qty',
          ExpressionAttributeValues: {
            ':newAvail': newInvAvailable,
            ':qty':      qty,
            ':now':      now,
          },
        },
      },
      // 2. Decrement shelter remainingQuantity and update status
      {
        Update: {
          TableName:                 REQ_TABLE,
          Key:                       { id: requestId },
          UpdateExpression:          'SET remainingQuantity = :newRemain, fulfilledQuantity = fulfilledQuantity + :qty, #s = :newStatus, updatedAt = :now',
          ConditionExpression:       'remainingQuantity >= :qty AND #s = :open',
          ExpressionAttributeNames:  { '#s': 'status' },
          ExpressionAttributeValues: {
            ':newRemain': newRemaining,
            ':qty':       qty,
            ':newStatus': newReqStatus,
            ':open':      'OPEN',
            ':now':       now,
          },
        },
      },
      // 3. Put the new pickup record
      {
        Put: {
          TableName:           PCK_TABLE,
          Item:                newPickup,
          ConditionExpression: 'attribute_not_exists(id)',
        },
      },
    ],
  })

  try {
    await docClient.send(transact)
    return ok(newPickup)
  } catch (txErr) {
    // TransactionCanceledException means one of the condition checks failed —
    // almost always a concurrent over-claim. Return 409 with a clear message.
    if (txErr instanceof TransactionCanceledException ||
        txErr.name === 'TransactionCanceledException') {
      console.warn('claimPickup transaction cancelled', txErr.CancellationReasons)
      return conflict(
        'Claim failed due to a concurrent update. The available quantity may have changed — please refresh and try again.'
      )
    }
    console.error('claimPickup error', txErr)
    return serverError(txErr.message)
  }
}
