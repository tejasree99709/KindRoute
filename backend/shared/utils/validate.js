'use strict'

/**
 * Lightweight input validation helpers.
 * Each validator returns null on success or a string error message on failure.
 */

function requiredString(value, fieldName) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return `${fieldName} is required`
  }
  return null
}

function positiveInteger(value, fieldName) {
  const n = Number(value)
  if (isNaN(n) || n <= 0 || !Number.isInteger(n)) {
    return `${fieldName} must be a positive whole number`
  }
  return null
}

function oneOf(value, allowed, fieldName) {
  if (!allowed.includes(value)) {
    return `${fieldName} must be one of: ${allowed.join(', ')}`
  }
  return null
}

/**
 * Collect multiple validation errors into one message.
 * @param  {...(string|null)} checks  Results of individual validators
 * @returns {string|null}  Joined error string or null if all pass
 */
function collect(...checks) {
  const errors = checks.filter(Boolean)
  return errors.length ? errors.join('; ') : null
}

module.exports = { requiredString, positiveInteger, oneOf, collect }
