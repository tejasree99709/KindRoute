# Integration Tests

These tests run against **DynamoDB Local** and require the container to be running.

## Setup

```bash
# 1. Start DynamoDB Local (Docker required)
npm run dynamo:local

# 2. Create tables
npm run dynamo:tables

# 3. Run integration tests
STAGE=local npm run test:integration
```

The tests in this folder invoke Lambda handlers directly with real DynamoDB operations — no SAM or API Gateway layer is involved. Each test suite recreates the tables it needs and cleans up afterwards.

## Files

- `pickup.integration.test.js` – Full claim + status update flow against a real DynamoDB table
