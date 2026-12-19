'use strict'

/**
 * Creates all three DynamoDB tables in DynamoDB Local.
 * Run once after starting the DynamoDB Local container:
 *   npm run dynamo:local   # starts the container
 *   npm run dynamo:tables  # runs this script
 */

const { DynamoDBClient, CreateTableCommand, ListTablesCommand } = require('@aws-sdk/client-dynamodb')

const client = new DynamoDBClient({
  region:   'ap-south-1',
  endpoint: 'http://localhost:8000',
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
})

const STAGE = process.env.STAGE || 'local'

const tables = [
  {
    TableName:   `KindRoute-Inventory-${STAGE}`,
    BillingMode: 'PAY_PER_REQUEST',
    AttributeDefinitions: [
      { AttributeName: 'id',                AttributeType: 'S' },
      { AttributeName: 'collectionPointId', AttributeType: 'S' },
      { AttributeName: 'itemType',          AttributeType: 'S' },
    ],
    KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'collectionPointId-index',
        KeySchema: [{ AttributeName: 'collectionPointId', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
      {
        IndexName: 'itemType-index',
        KeySchema: [{ AttributeName: 'itemType', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
  {
    TableName:   `KindRoute-ShelterRequests-${STAGE}`,
    BillingMode: 'PAY_PER_REQUEST',
    AttributeDefinitions: [
      { AttributeName: 'id',        AttributeType: 'S' },
      { AttributeName: 'shelterId', AttributeType: 'S' },
      { AttributeName: 'status',    AttributeType: 'S' },
    ],
    KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'shelterId-index',
        KeySchema: [{ AttributeName: 'shelterId', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
      {
        IndexName: 'status-index',
        KeySchema: [{ AttributeName: 'status', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
  {
    TableName:   `KindRoute-Pickups-${STAGE}`,
    BillingMode: 'PAY_PER_REQUEST',
    AttributeDefinitions: [
      { AttributeName: 'id',          AttributeType: 'S' },
      { AttributeName: 'volunteerId', AttributeType: 'S' },
    ],
    KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'volunteerId-index',
        KeySchema: [{ AttributeName: 'volunteerId', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  },
]

async function main() {
  const existing = await client.send(new ListTablesCommand({}))
  for (const table of tables) {
    if (existing.TableNames.includes(table.TableName)) {
      console.log(`  ✓ already exists: ${table.TableName}`)
      continue
    }
    await client.send(new CreateTableCommand(table))
    console.log(`  ✓ created: ${table.TableName}`)
  }
  console.log('\nAll tables ready.')
}

main().catch(err => { console.error(err); process.exit(1) })
