import { defineStorage } from '@aws-amplify/backend';

export const storage = defineStorage({
  name: 'learnQuestLearningAssets',
  access: allow => ({
    'lesson-packages/*': [
      allow.authenticated.to(['read'])
    ],
    'game-assets/*': [
      allow.authenticated.to(['read'])
    ],
    'student-uploads/{entity_id}/*': [
      allow.entity('identity').to(['read', 'write', 'delete'])
    ]
  })
});
