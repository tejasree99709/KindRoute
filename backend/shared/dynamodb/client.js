'use strict'

/**
 * Shared DynamoDB Document Client.
 *
 * When DYNAMODB_ENDPOINT is set (local dev / CI) the client points there.
 * In Lambda (AWS) it uses the default SDK endpoint resolution.
 */

const { DynamoDBClient }         = require('@aws-sdk/client-dynamodb')
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb')

const clientConfig = {
  region: process.env.AWS_REGION || 'ap-south-1',
}

if (process.env.DYNAMODB_ENDPOINT) {
  clientConfig.endpoint = process.env.DYNAMODB_ENDPOINT
  clientConfig.credentials = {
    accessKeyId:     'local',
    secretAccessKey: 'local',
  }
}

const raw = new DynamoDBClient(clientConfig)

const docClient = DynamoDBDocumentClient.from(raw, {
  marshallOptions: {
    removeUndefinedValues: true,
    convertEmptyValues:    false,
  },
})

module.exports = { docClient }
