'use strict'

/**
 * GET /inventory
 *
 * Returns all inventory items.
 * Supports optional query params: itemType, collectionPointId
 *
 * Query params are applied as a client-side filter after a full table scan.
 * For production at scale, add a GSI on itemType + collectionPointId.
 */

const { ScanCommand }  = require('@aws-sdk/lib-dynamodb')
const { docClient }    = require('../../shared/dynamodb/client')
const { ok, serverError, preflight } = require('../../shared/utils/response')

const TABLE = process.env.INVENTORY_TABLE

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return preflight()

  try {
    const result = await docClient.send(new ScanCommand({ TableName: TABLE }))
    let items = result.Items || []

    // Optional filters via query string
    const qs = event.queryStringParameters || {}
    if (qs.itemType)          items = items.filter(i => i.itemType          === qs.itemType)
    if (qs.collectionPointId) items = items.filter(i => i.collectionPointId === qs.collectionPointId)

    // Sort newest first
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

    return ok(items)
  } catch (err) {
    console.error('getInventory error', err)
    return serverError(err.message)
  }
}
