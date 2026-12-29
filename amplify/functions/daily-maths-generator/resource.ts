import { defineFunction } from '@aws-amplify/backend';

export const dailyMathsGenerator = defineFunction({
  name: 'daily-maths-generator',
  entry: './handler.ts',
  timeoutSeconds: 60,
  memoryMB: 256,
  runtime: 22,
  environment: {
    // Reuses the same Bedrock model/region configuration as kito-tutor
    BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID ?? 'eu.anthropic.claude-sonnet-4-5-20250929-v1:0',
    BEDROCK_FALLBACK_MODEL_ID: process.env.BEDROCK_FALLBACK_MODEL_ID ?? 'eu.amazon.nova-pro-v1:0',
    BEDROCK_REGION: process.env.BEDROCK_REGION ?? 'eu-north-1',
    // Disabled by default until explicitly enabled (DAILY_GEN_ENABLED="true")
    DAILY_GEN_ENABLED: process.env.DAILY_GEN_ENABLED ?? 'false',
    DAILY_BATCH_LIMIT: process.env.DAILY_BATCH_LIMIT ?? '30',
  },
});
