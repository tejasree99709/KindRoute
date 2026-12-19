'use strict'

/**
 * Unit tests for claimPickup Lambda handler.
 * DynamoDB is fully mocked — no network calls are made.
 */

// Mock the shared DynamoDB client before requiring the handler
jest.mock('../../shared/dynamodb/client', () => ({
  docClient: {
    send: jest.fn(),
  },
}))

const { docClient } = require('../../shared/dynamodb/client')
const { handler }   = require('../../functions/pickups/claimPickup')

// Helpers to build mock DynamoDB responses
const mockGet = (item) => ({ Item: item })
const OPTIONS = { httpMethod: 'OPTIONS', pathParameters: null, queryStringParameters: null }

describe('claimPickup – OPTIONS pre-flight', () => {
  test('returns 200 for OPTIONS', async () => {
    const res = await handler(OPTIONS)
    expect(res.statusCode).toBe(200)
    expect(res.body).toBe('')
  })
})

describe('claimPickup – input validation', () => {
  const BASE_BODY = {
    volunteerId: 'vol-1', volunteerName: 'Test User',
    inventoryId: 'inv-1', requestId: 'req-1',
    itemType: 'blanket', quantity: 5,
    collectionPointName: 'CP1', shelterName: 'Shelter1',
  }

  function event(overrides = {}) {
    return {
      httpMethod: 'POST',
      body: JSON.stringify({ ...BASE_BODY, ...overrides }),
      pathParameters: null,
      queryStringParameters: null,
    }
  }

  test('rejects missing volunteerId', async () => {
    const res = await handler(event({ volunteerId: '' }))
    expect(res.statusCode).toBe(400)
    expect(JSON.parse(res.body).error).toMatch(/volunteerId/)
  })

  test('rejects quantity 0', async () => {
    const res = await handler(event({ quantity: 0 }))
    expect(res.statusCode).toBe(400)
  })

  test('rejects negative quantity', async () => {
    const res = await handler(event({ quantity: -3 }))
    expect(res.statusCode).toBe(400)
  })

  test('rejects invalid JSON body', async () => {
    const res = await handler({
      httpMethod: 'POST',
      body: '{invalid json',
      pathParameters: null,
      queryStringParameters: null,
    })
    expect(res.statusCode).toBe(400)
  })
})

describe('claimPickup – business logic', () => {
  const VALID_BODY = {
    volunteerId: 'vol-1', volunteerName: 'Anjali Nair',
    inventoryId: 'inv-1', requestId: 'req-1',
    itemType: 'blanket', quantity: 10,
    collectionPointName: 'Hope Center', collectionPointLocation: 'Hyderabad',
    shelterName: 'Shelter A', shelterLocation: 'Bhimavaram',
  }

  function event(body = VALID_BODY) {
    return { httpMethod: 'POST', body: JSON.stringify(body), pathParameters: null, queryStringParameters: null }
  }

  const INV_ITEM = {
    id: 'inv-1', itemType: 'blanket',
    totalQuantity: 20, availableQuantity: 20,
    collectionPointId: 'cp-1', collectionPointName: 'Hope Center',
    location: 'Hyderabad',
  }

  const REQ_ITEM = {
    id: 'req-1', shelterId: 'sh-1', shelterName: 'Shelter A',
    itemType: 'blanket', requestedQuantity: 15,
    fulfilledQuantity: 0, remainingQuantity: 15,
    status: 'OPEN',
  }

  test('returns 404 when inventory item not found', async () => {
    docClient.send
      .mockResolvedValueOnce({ Item: undefined })  // inventory get
      .mockResolvedValueOnce({ Item: REQ_ITEM })   // request get
    const res = await handler(event())
    expect(res.statusCode).toBe(404)
  })

  test('returns 404 when request not found', async () => {
    docClient.send
      .mockResolvedValueOnce({ Item: INV_ITEM })
      .mockResolvedValueOnce({ Item: undefined })
    const res = await handler(event())
    expect(res.statusCode).toBe(404)
  })

  test('returns 409 when quantity exceeds inventory', async () => {
    docClient.send
      .mockResolvedValueOnce({ Item: { ...INV_ITEM, availableQuantity: 3 } })
      .mockResolvedValueOnce({ Item: REQ_ITEM })
    const res = await handler(event({ ...VALID_BODY, quantity: 10 }))
    expect(res.statusCode).toBe(409)
    expect(JSON.parse(res.body).error).toMatch(/inventory/)
  })

  test('returns 409 when quantity exceeds shelter remaining', async () => {
    docClient.send
      .mockResolvedValueOnce({ Item: INV_ITEM })
      .mockResolvedValueOnce({ Item: { ...REQ_ITEM, remainingQuantity: 4 } })
    const res = await handler(event({ ...VALID_BODY, quantity: 10 }))
    expect(res.statusCode).toBe(409)
    expect(JSON.parse(res.body).error).toMatch(/requirement/)
  })

  test('returns 409 when request is already fulfilled', async () => {
    docClient.send
      .mockResolvedValueOnce({ Item: INV_ITEM })
      .mockResolvedValueOnce({ Item: { ...REQ_ITEM, status: 'FULFILLED' } })
    const res = await handler(event())
    expect(res.statusCode).toBe(409)
  })

  test('returns 200 and pickup record on success', async () => {
    docClient.send
      .mockResolvedValueOnce({ Item: INV_ITEM })   // GetCommand inv
      .mockResolvedValueOnce({ Item: REQ_ITEM })   // GetCommand req
      .mockResolvedValueOnce({})                   // TransactWriteCommand
    const res = await handler(event())
    expect(res.statusCode).toBe(200)
    const pickup = JSON.parse(res.body)
    expect(pickup.status).toBe('CLAIMED')
    expect(pickup.quantity).toBe(10)
    expect(pickup.volunteerId).toBe('vol-1')
  })

  test('returns 409 on TransactionCanceledException (concurrent claim)', async () => {
    const txError = new Error('Transaction cancelled')
    txError.name  = 'TransactionCanceledException'
    docClient.send
      .mockResolvedValueOnce({ Item: INV_ITEM })
      .mockResolvedValueOnce({ Item: REQ_ITEM })
      .mockRejectedValueOnce(txError)
    const res = await handler(event())
    expect(res.statusCode).toBe(409)
    expect(JSON.parse(res.body).error).toMatch(/concurrent/)
  })
})
