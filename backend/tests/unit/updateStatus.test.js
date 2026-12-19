'use strict'

jest.mock('../../shared/dynamodb/client', () => ({
  docClient: { send: jest.fn() },
}))

const { docClient } = require('../../shared/dynamodb/client')
const { handler }   = require('../../functions/pickups/updateStatus')

function event(id, status) {
  return {
    httpMethod:          'PATCH',
    pathParameters:      { id },
    body:                JSON.stringify({ status }),
    queryStringParameters: null,
  }
}

test('OPTIONS returns 200', async () => {
  const res = await handler({ httpMethod: 'OPTIONS', pathParameters: null, body: null })
  expect(res.statusCode).toBe(200)
})

test('missing id returns 400', async () => {
  const res = await handler({ httpMethod: 'PATCH', pathParameters: {}, body: '{"status":"PICKED_UP"}' })
  expect(res.statusCode).toBe(400)
})

test('missing status body returns 400', async () => {
  const res = await handler({ httpMethod: 'PATCH', pathParameters: { id: 'pick-1' }, body: '{}' })
  expect(res.statusCode).toBe(400)
})

test('invalid status target returns 400', async () => {
  const res = await handler(event('pick-1', 'CANCELLED'))
  expect(res.statusCode).toBe(400)
})

test('valid CLAIMED→PICKED_UP transition returns 200', async () => {
  docClient.send.mockResolvedValueOnce({ Attributes: { id: 'pick-1', status: 'PICKED_UP' } })
  const res = await handler(event('pick-1', 'PICKED_UP'))
  expect(res.statusCode).toBe(200)
  expect(JSON.parse(res.body).status).toBe('PICKED_UP')
})

test('ConditionalCheckFailedException returns 409', async () => {
  const err = new Error('check failed')
  err.name  = 'ConditionalCheckFailedException'
  docClient.send.mockRejectedValueOnce(err)
  const res = await handler(event('pick-1', 'PICKED_UP'))
  expect(res.statusCode).toBe(409)
})
