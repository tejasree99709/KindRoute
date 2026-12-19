'use strict'

/**
 * Standard HTTP response helpers for Lambda + API Gateway.
 * All responses include CORS headers so the React frontend can call directly.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Api-Key',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  'Content-Type':                 'application/json',
}

function ok(body) {
  return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(body) }
}

function created(body) {
  return { statusCode: 201, headers: CORS_HEADERS, body: JSON.stringify(body) }
}

function noContent() {
  return { statusCode: 204, headers: CORS_HEADERS, body: '' }
}

function badRequest(message) {
  return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: message }) }
}

function notFound(message = 'Not found') {
  return { statusCode: 404, headers: CORS_HEADERS, body: JSON.stringify({ error: message }) }
}

function conflict(message) {
  return { statusCode: 409, headers: CORS_HEADERS, body: JSON.stringify({ error: message }) }
}

function serverError(message = 'Internal server error') {
  return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: message }) }
}

/** Pre-flight OPTIONS response for CORS */
function preflight() {
  return { statusCode: 200, headers: CORS_HEADERS, body: '' }
}

module.exports = { ok, created, noContent, badRequest, notFound, conflict, serverError, preflight }
