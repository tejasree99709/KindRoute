/**
 * Seed localStorage with initial mock data on first load.
 * Subsequent page loads skip seeding so user changes persist.
 */
import { KEYS } from './storageKeys.js'
import {
  INITIAL_INVENTORY,
  INITIAL_SHELTER_REQUESTS,
  INITIAL_PICKUPS,
} from '../data/mockData.js'

export function seedIfNeeded() {
  if (localStorage.getItem(KEYS.SEEDED)) return
  localStorage.setItem(KEYS.INVENTORY,        JSON.stringify(INITIAL_INVENTORY))
  localStorage.setItem(KEYS.SHELTER_REQUESTS, JSON.stringify(INITIAL_SHELTER_REQUESTS))
  localStorage.setItem(KEYS.PICKUPS,          JSON.stringify(INITIAL_PICKUPS))
  localStorage.setItem(KEYS.SEEDED,           'true')
}

export function resetData() {
  Object.values(KEYS).forEach(k => localStorage.removeItem(k))
  seedIfNeeded()
}
