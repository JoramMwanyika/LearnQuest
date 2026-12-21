import { defineFunction } from '@aws-amplify/backend';

export const kitoTutor = defineFunction({
  name: 'kito-tutor',
  entry: './handler.ts',
  timeoutSeconds: 25,
  memoryMB: 256,
  runtime: 22,
  resourceGroupName: 'data',
  environment: {
    // EU cross-region inference profile for eu-north-1 (override with any Bedrock model/profile ID)
    BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID ?? 'eu.anthropic.claude-sonnet-4-5-20250929-v1:0',
    BEDROCK_FALLBACK_MODEL_ID: process.env.BEDROCK_FALLBACK_MODEL_ID ?? 'eu.amazon.nova-pro-v1:0',
    BEDROCK_REGION: process.env.BEDROCK_REGION ?? 'eu-north-1',
  },
});
