'use strict'

const { requiredString, positiveInteger, oneOf, collect } = require('../../shared/utils/validate')

describe('requiredString', () => {
  test('passes for a non-empty string', () => {
    expect(requiredString('hello', 'name')).toBeNull()
  })
  test('fails for empty string', () => {
    expect(requiredString('', 'name')).toMatch(/required/)
  })
  test('fails for undefined', () => {
    expect(requiredString(undefined, 'name')).toMatch(/required/)
  })
  test('fails for whitespace-only string', () => {
    expect(requiredString('   ', 'name')).toMatch(/required/)
  })
})

describe('positiveInteger', () => {
  test('passes for 1', () => {
    expect(positiveInteger(1, 'qty')).toBeNull()
  })
  test('passes for string "10"', () => {
    expect(positiveInteger('10', 'qty')).toBeNull()
  })
  test('fails for 0', () => {
    expect(positiveInteger(0, 'qty')).toMatch(/positive/)
  })
  test('fails for negative', () => {
    expect(positiveInteger(-5, 'qty')).toMatch(/positive/)
  })
  test('fails for decimal', () => {
    expect(positiveInteger(1.5, 'qty')).toMatch(/whole/)
  })
  test('fails for NaN', () => {
    expect(positiveInteger('abc', 'qty')).toMatch(/positive/)
  })
})

describe('oneOf', () => {
  test('passes for valid value', () => {
    expect(oneOf('blanket', ['blanket', 'jacket'], 'itemType')).toBeNull()
  })
  test('fails for invalid value', () => {
    expect(oneOf('shirt', ['blanket', 'jacket'], 'itemType')).toMatch(/must be one of/)
  })
})

describe('collect', () => {
  test('returns null when all checks pass', () => {
    expect(collect(null, null, null)).toBeNull()
  })
  test('joins multiple errors', () => {
    const result = collect('error one', null, 'error two')
    expect(result).toContain('error one')
    expect(result).toContain('error two')
  })
})
