'use strict'

const r = require('../../shared/utils/response')

function body(res) {
  return JSON.parse(res.body)
}

test('ok returns 200 with CORS headers', () => {
  const res = r.ok({ foo: 'bar' })
  expect(res.statusCode).toBe(200)
  expect(res.headers['Access-Control-Allow-Origin']).toBe('*')
  expect(body(res)).toEqual({ foo: 'bar' })
})

test('created returns 201', () => {
  const res = r.created({ id: '123' })
  expect(res.statusCode).toBe(201)
})

test('badRequest returns 400 with error field', () => {
  const res = r.badRequest('missing field')
  expect(res.statusCode).toBe(400)
  expect(body(res).error).toBe('missing field')
})

test('notFound returns 404', () => {
  const res = r.notFound('item not found')
  expect(res.statusCode).toBe(404)
  expect(body(res).error).toBe('item not found')
})

test('conflict returns 409', () => {
  const res = r.conflict('already claimed')
  expect(res.statusCode).toBe(409)
})

test('serverError returns 500', () => {
  const res = r.serverError('boom')
  expect(res.statusCode).toBe(500)
})

test('preflight returns 200 with CORS headers and empty body', () => {
  const res = r.preflight()
  expect(res.statusCode).toBe(200)
  expect(res.body).toBe('')
  expect(res.headers['Access-Control-Allow-Methods']).toContain('OPTIONS')
})
