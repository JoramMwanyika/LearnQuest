import { defineFunction } from '@aws-amplify/backend';

export const validateCombat = defineFunction({
  name: 'validate-combat',
  entry: './handler.ts',
  timeoutSeconds: 20,
  memoryMB: 256,
  runtime: 22,
  resourceGroupName: 'data',
});
