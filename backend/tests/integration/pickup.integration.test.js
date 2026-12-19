'use strict'

/**
 * Integration test – runs against DynamoDB Local.
 * Requires the container on localhost:8000 and all three tables to exist.
 *
 * Run with: STAGE=local npm run test:integration
 */

const { DynamoDBClient }         = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, PutCommand, GetCommand } = require('@aws-sdk/lib-dynamodb')

// Point all three Lambda env vars at the local tables
const STAGE = process.env.STAGE || 'local'
process.env.INVENTORY_TABLE        = `KindRoute-Inventory-${STAGE}`
process.env.SHELTER_REQUESTS_TABLE = `KindRoute-ShelterRequests-${STAGE}`
process.env.PICKUPS_TABLE          = `KindRoute-Pickups-${STAGE}`
process.env.DYNAMODB_ENDPOINT      = 'http://localhost:8000'
process.env.AWS_REGION             = 'ap-south-1'

const { handler: claimHandler }  = require('../../functions/pickups/claimPickup')
const { handler: statusHandler } = require('../../functions/pickups/updateStatus')

const raw = new DynamoDBClient({
  region:   'ap-south-1',
  endpoint: 'http://localhost:8000',
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
})
const db = DynamoDBDocumentClient.from(raw, { marshallOptions: { removeUndefinedValues: true } })

// ── Helpers ──────────────────────────────────────────────────────────────────

async function putItem(tableName, item) {
  await db.send(new PutCommand({ TableName: tableName, Item: item }))
}

function claimEvent(body) {
  return { httpMethod: 'POST', body: JSON.stringify(body), pathParameters: null, queryStringParameters: null }
}

function statusEvent(id, status) {
  return { httpMethod: 'PATCH', pathParameters: { id }, body: JSON.stringify({ status }), queryStringParameters: null }
}

// ── Test data ─────────────────────────────────────────────────────────────────

const INV = {
  id: 'integ-inv-001', itemType: 'blanket',
  totalQuantity: 20, availableQuantity: 20,
  collectionPointId: 'cp-1', collectionPointName: 'Test CP', location: 'Test City',
  addedBy: 'tester', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
}

const REQ = {
  id: 'integ-req-001', shelterId: 'sh-1', shelterName: 'Test Shelter',
  location: 'Test City', itemType: 'blanket',
  requestedQuantity: 15, fulfilledQuantity: 0, remainingQuantity: 15,
  status: 'OPEN', notes: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
}

const CLAIM_BODY = {
  volunteerId: 'vol-integ-1', volunteerName: 'Integration Tester',
  inventoryId: INV.id, requestId: REQ.id,
  itemType: 'blanket', quantity: 10,
  collectionPointName: INV.collectionPointName, collectionPointLocation: INV.location,
  shelterName: REQ.shelterName, shelterLocation: REQ.location,
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('Full claim + status flow (DynamoDB Local)', () => {
  let createdPickupId

  beforeAll(async () => {
    await putItem(process.env.INVENTORY_TABLE,        INV)
    await putItem(process.env.SHELTER_REQUESTS_TABLE, REQ)
  })

  test('1. Successful claim – returns CLAIMED pickup', async () => {
    const res    = await claimHandler(claimEvent(CLAIM_BODY))
    expect(res.statusCode).toBe(200)
    const pickup = JSON.parse(res.body)
    expect(pickup.status).toBe('CLAIMED')
    expect(pickup.quantity).toBe(10)
    createdPickupId = pickup.id

    // Verify inventory was decremented
    const invResult = await db.send(new GetCommand({
      TableName: process.env.INVENTORY_TABLE,
      Key: { id: INV.id },
    }))
    expect(invResult.Item.availableQuantity).toBe(10) // 20 - 10

    // Verify shelter request was updated
    const reqResult = await db.send(new GetCommand({
      TableName: process.env.SHELTER_REQUESTS_TABLE,
      Key: { id: REQ.id },
    }))
    expect(reqResult.Item.remainingQuantity).toBe(5)   // 15 - 10
    expect(reqResult.Item.fulfilledQuantity).toBe(10)
    expect(reqResult.Item.status).toBe('OPEN')         // still open (5 remaining)
  })

  test('2. Duplicate over-claim rejected', async () => {
    // Try to claim 15 more from the same inv — only 10 remain
    const res = await claimHandler(claimEvent({ ...CLAIM_BODY, quantity: 15 }))
    expect(res.statusCode).toBe(409)
  })

  test('3. CLAIMED → PICKED_UP transition', async () => {
    const res = await statusHandler(statusEvent(createdPickupId, 'PICKED_UP'))
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.body).status).toBe('PICKED_UP')
  })

  test('4. PICKED_UP → DELIVERED transition', async () => {
    const res = await statusHandler(statusEvent(createdPickupId, 'DELIVERED'))
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.body).status).toBe('DELIVERED')
  })

  test('5. Cannot re-transition DELIVERED → PICKED_UP', async () => {
    const res = await statusHandler(statusEvent(createdPickupId, 'PICKED_UP'))
    expect(res.statusCode).toBe(409)
  })
})
