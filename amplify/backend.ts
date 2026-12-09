import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { validateCombat } from './functions/validate-combat/resource';

defineBackend({
  auth,
  data,
  storage,
  validateCombat,
});
