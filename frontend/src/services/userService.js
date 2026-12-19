/**
 * User service – stores registered accounts in localStorage.
 *
 * Each account has:
 *   id, email, password (plain-text, demo only), name, role,
 *   plus role-specific fields:
 *     collection-point → collectionPointId, collectionPointName, location
 *     volunteer        → location
 *     shelter          → shelterId, shelterName, location
 *
 * Replace with real API calls (POST /auth/register, POST /auth/login)
 * when moving to AWS Cognito.
 */
import { KEYS } from './storageKeys.js'

function readUsers() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.USERS) || '[]')
  } catch {
    return []
  }
}

function writeUsers(users) {
  localStorage.setItem(KEYS.USERS, JSON.stringify(users))
}

function makeAvatar(name) {
  return name
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function uuid() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2)
}

/** Register a new user. Returns the created user object (without password). */
export function registerUser(fields) {
  const { email, password, name, role, ...extra } = fields

  if (!email || !password || !name || !role)
    throw new Error('Email, password, name, and role are required')
  if (password.length < 6)
    throw new Error('Password must be at least 6 characters')

  const users = readUsers()
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase()))
    throw new Error('An account with this email already exists')

  const base = {
    id:        uuid(),
    email:     email.toLowerCase().trim(),
    password,          // demo only — never do this in production
    name:      name.trim(),
    role,
    avatar:    makeAvatar(name),
    createdAt: new Date().toISOString(),
  }

  // Role-specific fields
  let roleFields = {}
  if (role === 'collection-point') {
    if (!extra.collectionPointName)
      throw new Error('Collection point name is required')
    roleFields = {
      collectionPointId:   `cp-${uuid().slice(0, 8)}`,
      collectionPointName: extra.collectionPointName.trim(),
      location:            (extra.location || '').trim(),
    }
  } else if (role === 'volunteer') {
    roleFields = { location: (extra.location || '').trim() }
  } else if (role === 'shelter') {
    if (!extra.shelterName)
      throw new Error('Shelter name is required')
    const shelterId = `sh-${uuid().slice(0, 8)}`
    roleFields = {
      shelterId,
      shelterName: extra.shelterName.trim(),
      // override name so the sidebar shows the shelter name
      name:        extra.shelterName.trim(),
      location:    (extra.location || '').trim(),
    }
  }

  const newUser = { ...base, ...roleFields }
  writeUsers([...users, newUser])

  // Return without password
  const { password: _pw, ...safeUser } = newUser
  return safeUser
}

/** Sign in. Returns the user object (without password) or throws. */
export function loginUser(email, password) {
  if (!email || !password) throw new Error('Email and password are required')
  const users = readUsers()
  const found = users.find(u => u.email === email.toLowerCase().trim())
  if (!found) throw new Error('No account found with this email')
  if (found.password !== password) throw new Error('Incorrect password')
  const { password: _pw, ...safeUser } = found
  return safeUser
}
