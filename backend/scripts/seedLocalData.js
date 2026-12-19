'use strict'

/**
 * Seeds DynamoDB Local with the same sample data used by the frontend mock layer.
 * Run after createLocalTables.js:
 *   npm run seed
 */

const { DynamoDBClient }         = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb')

const raw = new DynamoDBClient({
  region:   'ap-south-1',
  endpoint: 'http://localhost:8000',
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
})
const db = DynamoDBDocumentClient.from(raw, {
  marshallOptions: { removeUndefinedValues: true },
})

const STAGE = process.env.STAGE || 'local'
const INV   = `KindRoute-Inventory-${STAGE}`
const REQ   = `KindRoute-ShelterRequests-${STAGE}`
const PCK   = `KindRoute-Pickups-${STAGE}`

const inventory = [
  {
    id: 'inv-001', itemType: 'blanket',
    totalQuantity: 20, availableQuantity: 20,
    collectionPointId: 'cp-001', collectionPointName: 'Community Collection Center',
    location: 'Bhimavaram, Andhra Pradesh', addedBy: 'Ramesh Kumar',
    createdAt: '2024-12-01T09:00:00Z', updatedAt: '2024-12-01T09:00:00Z',
  },
  {
    id: 'inv-002', itemType: 'jacket',
    totalQuantity: 15, availableQuantity: 15,
    collectionPointId: 'cp-002', collectionPointName: 'Helping Hands Collection Point',
    location: 'Vijayawada, Andhra Pradesh', addedBy: 'Priya Sharma',
    createdAt: '2024-12-02T10:30:00Z', updatedAt: '2024-12-02T10:30:00Z',
  },
  {
    id: 'inv-003', itemType: 'blanket',
    totalQuantity: 30, availableQuantity: 30,
    collectionPointId: 'cp-003', collectionPointName: 'Hope Donation Center',
    location: 'Hyderabad, Telangana', addedBy: 'Suresh Reddy',
    createdAt: '2024-12-03T08:15:00Z', updatedAt: '2024-12-03T08:15:00Z',
  },
  {
    id: 'inv-004', itemType: 'jacket',
    totalQuantity: 25, availableQuantity: 25,
    collectionPointId: 'cp-001', collectionPointName: 'Community Collection Center',
    location: 'Bhimavaram, Andhra Pradesh', addedBy: 'Ramesh Kumar',
    createdAt: '2024-12-04T11:00:00Z', updatedAt: '2024-12-04T11:00:00Z',
  },
]

const requests = [
  {
    id: 'req-001', shelterId: 'sh-001', shelterName: 'Shelter A – New Life Home',
    location: 'Bhimavaram, Andhra Pradesh', itemType: 'blanket',
    requestedQuantity: 15, fulfilledQuantity: 0, remainingQuantity: 15,
    status: 'OPEN', notes: 'Urgent need for winter season – families with children',
    createdAt: '2024-12-05T07:00:00Z', updatedAt: '2024-12-05T07:00:00Z',
  },
  {
    id: 'req-002', shelterId: 'sh-002', shelterName: 'Shelter B – Aasha Kendra',
    location: 'Vijayawada, Andhra Pradesh', itemType: 'jacket',
    requestedQuantity: 10, fulfilledQuantity: 0, remainingQuantity: 10,
    status: 'OPEN', notes: 'Need warm jackets for elderly residents',
    createdAt: '2024-12-06T09:30:00Z', updatedAt: '2024-12-06T09:30:00Z',
  },
  {
    id: 'req-003', shelterId: 'sh-003', shelterName: 'Shelter C – Sai Seva Mandir',
    location: 'Hyderabad, Telangana', itemType: 'blanket',
    requestedQuantity: 12, fulfilledQuantity: 0, remainingQuantity: 12,
    status: 'OPEN', notes: 'Winter relief camp for migrant workers',
    createdAt: '2024-12-07T06:45:00Z', updatedAt: '2024-12-07T06:45:00Z',
  },
]

const pickups = [
  {
    id: 'pick-001', volunteerId: 'vol-001', volunteerName: 'Anjali Nair',
    inventoryId: 'inv-003', collectionPointName: 'Hope Donation Center',
    collectionPointLocation: 'Hyderabad, Telangana',
    requestId: 'req-003', shelterName: 'Shelter C – Sai Seva Mandir',
    shelterLocation: 'Hyderabad, Telangana', itemType: 'blanket', quantity: 5,
    status: 'DELIVERED', claimedAt: '2024-12-08T10:00:00Z', updatedAt: '2024-12-09T16:00:00Z',
  },
]

async function putAll(tableName, items) {
  for (const item of items) {
    await db.send(new PutCommand({ TableName: tableName, Item: item }))
    console.log(`  ✓ seeded ${tableName}: ${item.id}`)
  }
}

async function main() {
  await putAll(INV, inventory)
  await putAll(REQ, requests)
  await putAll(PCK, pickups)
  console.log('\nSeed complete.')
}

main().catch(err => { console.error(err); process.exit(1) })
