import { defineBackend } from '@aws-amplify/backend';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { validateCombat } from './functions/validate-combat/resource';
import { kitoTutor } from './functions/kito-tutor/resource';

const backend = defineBackend({
  auth,
  data,
  storage,
  validateCombat,
  kitoTutor,
});

// Least-privilege IAM policy allowing Kito to invoke Amazon Bedrock foundation models & inference profiles
backend.kitoTutor.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ['bedrock:InvokeModel', 'bedrock:InvokeModelWithResponseStream'],
    resources: [
      'arn:aws:bedrock:*::foundation-model/*',
      'arn:aws:bedrock:*:*:inference-profile/*',
    ],
  })
);
