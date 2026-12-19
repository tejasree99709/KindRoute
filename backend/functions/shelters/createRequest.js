'use strict'

/**
 * POST /requests
 *
 * Body: { shelterId, shelterName, location, itemType, requestedQuantity, notes }
 *
 * Creates a new shelter requirement record with status OPEN.
 */

const { PutCommand }   = require('@aws-sdk/lib-dynamodb')
const { docClient }    = require('../../shared/dynamodb/client')
const { ok, badRequest, serverError, preflight } = require('../../shared/utils/response')
const { requiredString, positiveInteger, oneOf, collect } = require('../../shared/utils/validate')
const { shelterRequestId } = require('../../shared/utils/id')

const TABLE      = process.env.SHELTER_REQUESTS_TABLE
const ITEM_TYPES = ['blanket', 'jacket']

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return preflight()

  let body
  try {
    body = JSON.parse(event.body || '{}')
  } catch {
    return badRequest('Invalid JSON body')
  }

  const { shelterId, shelterName, location, itemType, requestedQuantity, notes } = body

  const err = collect(
    requiredString(shelterId,   'shelterId'),
    requiredString(shelterName, 'shelterName'),
    oneOf(itemType, ITEM_TYPES, 'itemType'),
    positiveInteger(requestedQuantity, 'requestedQuantity'),
  )
  if (err) return badRequest(err)

  const qty = Number(requestedQuantity)
  const now = new Date().toISOString()
  const item = {
    id:                shelterRequestId(),
    shelterId,
    shelterName,
    location:          location || '',
    itemType,
    requestedQuantity: qty,
    fulfilledQuantity: 0,
    remainingQuantity: qty,
    status:            'OPEN',
    notes:             notes || '',
    createdAt:         now,
    updatedAt:         now,
  }

  try {
    await docClient.send(new PutCommand({ TableName: TABLE, Item: item }))
    return ok(item)
  } catch (err) {
    console.error('createRequest error', err)
    return serverError(err.message)
  }
}
