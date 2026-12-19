'use strict'

/**
 * GET /requests
 *
 * Returns all shelter requests.
 * Optional query params: status, shelterId
 */

const { ScanCommand }  = require('@aws-sdk/lib-dynamodb')
const { docClient }    = require('../../shared/dynamodb/client')
const { ok, serverError, preflight } = require('../../shared/utils/response')

const TABLE = process.env.SHELTER_REQUESTS_TABLE

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return preflight()

  try {
    const result = await docClient.send(new ScanCommand({ TableName: TABLE }))
    let items = result.Items || []

    const qs = event.queryStringParameters || {}
    if (qs.status)    items = items.filter(r => r.status    === qs.status)
    if (qs.shelterId) items = items.filter(r => r.shelterId === qs.shelterId)

    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

    return ok(items)
  } catch (err) {
    console.error('getRequests error', err)
    return serverError(err.message)
  }
}
