'use strict'

/**
 * PATCH /pickups/{id}
 *
 * Body: { status }
 *
 * Valid transitions:
 *   CLAIMED → PICKED_UP → DELIVERED
 *
 * Uses a condition expression to enforce the state machine — concurrent
 * updates that try to skip a step are rejected.
 */

const { UpdateCommand } = require('@aws-sdk/lib-dynamodb')
const { docClient }     = require('../../shared/dynamodb/client')
const { ok, badRequest, notFound, conflict, serverError, preflight } = require('../../shared/utils/response')

const TABLE = process.env.PICKUPS_TABLE

// Map of allowed forward transitions
const VALID_TRANSITIONS = {
  CLAIMED:   'PICKED_UP',
  PICKED_UP: 'DELIVERED',
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return preflight()

  const pickupId = event.pathParameters?.id
  if (!pickupId) return badRequest('Missing pickup id in path')

  let body
  try {
    body = JSON.parse(event.body || '{}')
  } catch {
    return badRequest('Invalid JSON body')
  }

  const { status: newStatus } = body
  if (!newStatus) return badRequest('status is required in the request body')

  // Determine which prior status is required for this transition
  const requiredCurrentStatus = Object.entries(VALID_TRANSITIONS)
    .find(([, next]) => next === newStatus)?.[0]

  if (!requiredCurrentStatus) {
    return badRequest(
      `Invalid status transition to "${newStatus}". Allowed targets: PICKED_UP, DELIVERED`
    )
  }

  const now = new Date().toISOString()

  try {
    const result = await docClient.send(new UpdateCommand({
      TableName:                TABLE,
      Key:                      { id: pickupId },
      UpdateExpression:         'SET #s = :newStatus, updatedAt = :now',
      ConditionExpression:      'attribute_exists(id) AND #s = :currentStatus',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: {
        ':newStatus':     newStatus,
        ':currentStatus': requiredCurrentStatus,
        ':now':           now,
      },
      ReturnValues: 'ALL_NEW',
    }))

    return ok(result.Attributes)
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') {
      // Could be "not found" or "wrong current status" — distinguish with a get
      return conflict(
        `Cannot transition to "${newStatus}". The pickup either does not exist or is not in the "${requiredCurrentStatus}" state.`
      )
    }
    console.error('updateStatus error', err)
    return serverError(err.message)
  }
}
