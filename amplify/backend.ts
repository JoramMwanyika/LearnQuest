import { defineBackend } from '@aws-amplify/backend';
import { Rule, Schedule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { validateCombat } from './functions/validate-combat/resource';
import { kitoTutor } from './functions/kito-tutor/resource';
import { dailyMathsGenerator } from './functions/daily-maths-generator/resource';

const backend = defineBackend({
  auth,
  data,
  storage,
  validateCombat,
  kitoTutor,
  dailyMathsGenerator,
});

// Wire persistent DynamoDB table for idempotent one-time reward writes
const rewardTable = backend.data.resources.tables.RewardTransaction;
if (rewardTable) {
  backend.validateCombat.addEnvironment('REWARD_TABLE_NAME', rewardTable.tableName);
  rewardTable.grantWriteData(backend.validateCombat.resources.lambda);
}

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

// Daily maths generator: reuse Bedrock IAM permissions + write validated batches to S3
const storageBucket = backend.storage.resources.bucket;
backend.dailyMathsGenerator.addEnvironment('DAILY_BATCH_BUCKET_NAME', storageBucket.bucketName);
backend.dailyMathsGenerator.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ['bedrock:InvokeModel'],
    resources: [
      'arn:aws:bedrock:*::foundation-model/*',
      'arn:aws:bedrock:*:*:inference-profile/*',
    ],
  })
);
backend.dailyMathsGenerator.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ['s3:PutObject'],
    resources: [`${storageBucket.bucketArn}/lesson-packages/maths/*`],
  })
);

// Daily EventBridge schedule (02:00 UTC / 05:00 EAT) — disable via DAILY_GEN_ENABLED="false"
new Rule(backend.dailyMathsGenerator.resources.lambda.stack, 'DailyMathsBatchSchedule', {
  schedule: Schedule.cron({ minute: '0', hour: '2' }),
  targets: [new LambdaFunction(backend.dailyMathsGenerator.resources.lambda)],
});
