'use strict'

/**
 * GET /pickups
 *
 * Returns all pickup records.
 * Optional query param: volunteerId
 */

const { ScanCommand }  = require('@aws-sdk/lib-dynamodb')
const { docClient }    = require('../../shared/dynamodb/client')
const { ok, serverError, preflight } = require('../../shared/utils/response')

const TABLE = process.env.PICKUPS_TABLE

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return preflight()

  try {
    const result = await docClient.send(new ScanCommand({ TableName: TABLE }))
    let items = result.Items || []

    const qs = event.queryStringParameters || {}
    if (qs.volunteerId) items = items.filter(p => p.volunteerId === qs.volunteerId)

    items.sort((a, b) => new Date(b.claimedAt) - new Date(a.claimedAt))

    return ok(items)
  } catch (err) {
    console.error('getPickups error', err)
    return serverError(err.message)
  }
}
