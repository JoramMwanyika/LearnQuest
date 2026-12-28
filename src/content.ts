import type { Island, Language, SubjectId } from './types';

export const subjects: {
  id: SubjectId;
  name: string;
  sw: string;
  icon: string;
  color: string;
  accent: string;
  description: string;
  swDescription: string;
  islandTitle: string;
  swIslandTitle: string;
  aboutIsland: string;
  swAboutIsland: string;
  badgeName: string;
  rewardXp: number;
  rewardGems: number;
}[] = [
  {
    id: 'maths',
    name: 'Mathematics',
    sw: 'Hisabati',
    icon: '🧮',
    color: '#8d3be8',
    accent: '#561ca8',
    description: 'Solve, calculate, and explore!',
    swDescription: 'Tatua, hesabu, na uvumbue!',
    islandTitle: 'Number Citadel',
    swIslandTitle: 'Ngome ya Hesabu',
    aboutIsland: 'Master patterns, fractions, geometry and data puzzles across the Number Citadel.',
    swAboutIsland: 'Imarisha mifumo ya namba, sehemu, jiometri na takwimu katika Ngome ya Hesabu.',
    badgeName: 'Maths Badge',
    rewardXp: 120,
    rewardGems: 50
  },
  {
    id: 'science',
    name: 'Integrated Science',
    sw: 'Sayansi Jumuishi',
    icon: '⚛️',
    color: '#1b6be6',
    accent: '#0d47ab',
    description: 'Discover the wonders of our world!',
    swDescription: 'Gundua maajabu ya dunia yetu!',
    islandTitle: 'Discovery Island',
    swIslandTitle: 'Kisiwa cha Ugunduzi',
    aboutIsland: 'Discover the wonders of science! Learn about energy, electricity and the environment.',
    swAboutIsland: 'Gundua maajabu ya sayansi! Jifunze kuhusu nishati, umeme na mazingira.',
    badgeName: 'Science Badge',
    rewardXp: 120,
    rewardGems: 50
  },
  {
    id: 'english',
    name: 'English',
    sw: 'Kiingereza',
    icon: '📖',
    color: '#33a83d',
    accent: '#1b7022',
    description: 'Read, write, and communicate!',
    swDescription: 'Soma, andika, na uwasiliane!',
    islandTitle: 'Storybook Isle',
    swIslandTitle: 'Kisiwa cha Hadithi',
    aboutIsland: 'Explore vocabulary, reading comprehension, grammar and creative writing challenges.',
    swAboutIsland: 'Chunguza msamiati, ufahamu wa kusoma, sarufi na uandishi wa ubunifu.',
    badgeName: 'Story Badge',
    rewardXp: 120,
    rewardGems: 50
  },
  {
    id: 'kiswahili',
    name: 'Kiswahili',
    sw: 'Kiswahili',
    icon: '🥁',
    color: '#f48418',
    accent: '#c55008',
    description: 'Jifunze lugha yetu ya taifa!',
    swDescription: 'Jifunze lugha yetu ya taifa!',
    islandTitle: 'Kisiwa cha Maarifa',
    swIslandTitle: 'Kisiwa cha Maarifa',
    aboutIsland: 'Furahia methali, hadithi, ngeli za sarufi na mashairi ya Kiswahili.',
    swAboutIsland: 'Furahia methali, hadithi, ngeli za sarufi na mashairi ya Kiswahili.',
    badgeName: 'Lugha Badge',
    rewardXp: 120,
    rewardGems: 50
  },
  {
    id: 'social',
    name: 'Social Studies',
    sw: 'Masomo ya Jamii',
    icon: '🌍',
    color: '#1396a7',
    accent: '#0a616f',
    description: 'Explore our history and communities!',
    swDescription: 'Chunguza historia na jamii zetu!',
    islandTitle: 'Heritage Island',
    swIslandTitle: 'Kisiwa cha Urithi',
    aboutIsland: 'Journey through map skills, civic leadership, coastal trade and conservation.',
    swAboutIsland: 'Safiri kupitia ramani, uongozi wa jamii, biashara ya pwani na uhifadhi.',
    badgeName: 'Explorer Badge',
    rewardXp: 120,
    rewardGems: 50
  }
];

export const islandSets: Partial<Record<SubjectId, Island[]>> &
  Pick<Record<SubjectId, Island[]>, 'science' | 'maths' | 'english' | 'kiswahili' | 'social'> = {
  science: [
    { id: 'harbour', name: 'Discovery Harbour', subtitle: 'Your journey begins', emoji: '⚓', x: 18, y: 69, requiredXp: 0, lessonTitle: 'The mystery of a simple circuit', lessonIntro: 'A lamp in the island lighthouse has gone dark. Help the keeper understand what makes a complete electrical circuit.', question: 'Which set of components is needed to make a simple complete circuit?', options: ['A battery, wires and a bulb connected in a closed loop', 'A bulb and one loose wire', 'A battery placed next to a bulb'], answer: 0, explanation: 'A complete circuit needs a source of electrical energy, conducting paths and a component such as a bulb. The path must form a closed loop.' },
    { id: 'circuit-cove', name: 'Circuit Cove', subtitle: 'Electricity & energy', emoji: '💡', x: 47, y: 46, requiredXp: 40, lessonTitle: 'Build a working circuit', lessonIntro: 'Explore how a switch controls the flow of current in a simple circuit.', question: 'What happens when a switch is open?', options: ['The circuit is broken and current stops', 'The bulb becomes brighter', 'The battery creates more energy'], answer: 0, explanation: 'An open switch breaks the conducting path, so the circuit is incomplete and the bulb goes off.' },
    { id: 'green-lab', name: 'Green Lab Island', subtitle: 'Living things', emoji: '🌿', x: 73, y: 27, requiredXp: 100, lessonTitle: 'Plants and their needs', lessonIntro: 'Help restore the island garden by identifying what plants need to grow.', question: 'Which process allows green plants to make food using light?', options: ['Photosynthesis', 'Evaporation', 'Condensation'], answer: 0, explanation: 'Photosynthesis uses light energy, water and carbon dioxide to make glucose. Chlorophyll absorbs the light.' },
    { id: 'sky-observatory', name: 'Sky Observatory', subtitle: 'Earth & space', emoji: '🔭', x: 82, y: 67, requiredXp: 180, lessonTitle: 'Our changing sky', lessonIntro: 'Explore patterns in the sky and how Earth moves.', question: 'What causes day and night?', options: ['Earth rotating on its axis', 'The Moon moving around Earth', 'Clouds covering the Sun'], answer: 0, explanation: 'As Earth rotates, different places face towards or away from the Sun, producing day and night.' }
  ],
  maths: [
    { id: 'number-dock', name: 'Number Dock', subtitle: 'Your journey begins', emoji: '🔢', x: 18, y: 69, requiredXp: 0, lessonTitle: 'Patterns at the harbour', lessonIntro: 'The harbour keeper needs help spotting number patterns.', question: 'What is the next number in 3, 6, 9, 12, ...?', options: ['15', '14', '18'], answer: 0, explanation: 'The pattern increases by 3 each time. 12 + 3 = 15.' },
    { id: 'fraction-falls', name: 'Fraction Falls', subtitle: 'Fractions & ratios', emoji: '🍰', x: 47, y: 46, requiredXp: 40, lessonTitle: 'Sharing fairly', lessonIntro: 'Use fractions to share supplies between island explorers.', question: 'What is one half written as a decimal?', options: ['0.5', '0.2', '1.5'], answer: 0, explanation: 'One half is 1 divided by 2, which equals 0.5.' },
    { id: 'shape-shore', name: 'Shape Shore', subtitle: 'Geometry', emoji: '📐', x: 73, y: 27, requiredXp: 100, lessonTitle: 'Angles around us', lessonIntro: 'Help the builders measure the corners of a new bridge.', question: 'How many degrees are in a right angle?', options: ['90°', '45°', '180°'], answer: 0, explanation: 'A right angle measures exactly 90 degrees.' },
    { id: 'data-dunes', name: 'Data Dunes', subtitle: 'Statistics', emoji: '📊', x: 82, y: 67, requiredXp: 180, lessonTitle: 'Reading simple data', lessonIntro: 'Read the island weather records and interpret the information.', question: 'Which value appears most often in a data set?', options: ['The mode', 'The range', 'The mean'], answer: 0, explanation: 'The mode is the value that occurs most frequently.' }
  ],
  english: [
    { id: 'word-wharf', name: 'Word Wharf', subtitle: 'Your journey begins', emoji: '📖', x: 18, y: 69, requiredXp: 0, lessonTitle: 'Words tell stories', lessonIntro: 'Help the storyteller choose clear words to describe an adventure.', question: 'Which word is closest in meaning to “brave”?', options: ['Courageous', 'Careless', 'Silent'], answer: 0, explanation: 'Brave means showing courage when facing danger or difficulty.' },
    { id: 'story-grove', name: 'Story Grove', subtitle: 'Reading skills', emoji: '🌳', x: 47, y: 46, requiredXp: 40, lessonTitle: 'Finding the main idea', lessonIntro: 'A short story is missing its summary. Find the central message.', question: 'What does the main idea tell a reader?', options: ['What a passage is mostly about', 'The meaning of every difficult word', 'Only the final sentence'], answer: 0, explanation: 'The main idea is the central point or message of a text.' },
    { id: 'grammar-garden', name: 'Grammar Garden', subtitle: 'Sentence building', emoji: '✍️', x: 73, y: 27, requiredXp: 100, lessonTitle: 'Building sentences', lessonIntro: 'Arrange words to make clear sentences.', question: 'Which is a complete sentence?', options: ['The children played outside.', 'Because the rain.', 'Running very quickly.'], answer: 0, explanation: 'A complete sentence expresses a full thought and normally contains a subject and a predicate.' },
    { id: 'poetry-peak', name: 'Poetry Peak', subtitle: 'Creative expression', emoji: '🎭', x: 82, y: 67, requiredXp: 180, lessonTitle: 'Exploring imagery', lessonIntro: 'Discover how writers create pictures with words.', question: 'Which figure of speech compares two things using “like” or “as”?', options: ['Simile', 'Metaphor', 'Personification'], answer: 0, explanation: 'A simile makes a comparison using words such as “like” or “as”.' }
  ],
  kiswahili: [
    { id: 'bandari-maneno', name: 'Bandari ya Maneno', subtitle: 'Safari yako inaanza', emoji: '🥁', x: 18, y: 69, requiredXp: 0, lessonTitle: 'Methali na maana zake', lessonIntro: 'Msaidie msimulizi wa kisiwa kutumia methali sahihi katika mazungumzo.', question: 'Maana ya methali “Haraka haraka haina baraka” ni ipi?', options: ['Mambo yanayofanywa kwa pupa mara nyingi huharibika', 'Ni bora kukimbia kila wakati', 'Hakuna haja ya kupanga kazi'], answer: 0, explanation: 'Methali hii inatufundisha kufanya mambo kwa uangalifu na subira ili tufanikiwe.' },
    { id: 'msitu-hadithi', name: 'Msitu wa Hadithi', subtitle: 'Ufahamu wa kusoma', emoji: '🌴', x: 47, y: 46, requiredXp: 40, lessonTitle: 'Kutambua wazo kuu', lessonIntro: 'Soma hadithi fupi ya kijiji na utambue ujumbe wake mkuu.', question: 'Kisawe cha neno “rafiki” ni kipi?', options: ['Sahibu', 'Adui', 'Mgeni'], answer: 0, explanation: 'Sahibu au mwandani ni kisawe cha neno rafiki.' },
    { id: 'bustani-sarufi', name: 'Bustani ya Sarufi', subtitle: 'Ngeli na sentensi', emoji: '✍️', x: 73, y: 27, requiredXp: 100, lessonTitle: 'Ngeli za nomino', lessonIntro: 'Jifunze kuunganisha nomino na viambishi vyake sahihi.', question: 'Sentensi ipi iko katika wingi sahihi wa “Mti mrefu umeanguka”?', options: ['Miti mirefu imeanguka', 'Miti marefu yameanguka', 'Viti virefu vimeanguka'], answer: 0, explanation: 'Nomino “mti” iko katika ngeli ya M-MI, hivyo wingi wake ni “miti mirefu imeanguka”.' },
    { id: 'kilele-ushairi', name: 'Kilele cha Ushairi', subtitle: 'Ubunifu wa lugha', emoji: '🎭', x: 82, y: 67, requiredXp: 180, lessonTitle: 'Mapambo ya lugha', lessonIntro: 'Gundua jinsi washairi wanavyopamba mashairi ya Kiswahili.', question: 'Katika ushairi wa kimapokeo, kipande cha mstari huitwa nini?', options: ['Mshororo au ubeti', 'Kipande (ukwapi/utao)', 'Kitabu'], answer: 1, explanation: 'Mstari wa shairi (mshororo) hugawanywa katika vipande kama vile ukwapi na utao.' }
  ],
  social: [
    { id: 'heritage-harbour', name: 'Heritage Harbour', subtitle: 'Your journey begins', emoji: '🏛️', x: 18, y: 69, requiredXp: 0, lessonTitle: 'Reading maps & directions', lessonIntro: 'Help the island navigator chart a safe route across East Africa.', question: 'Which instrument shows the four cardinal directions (N, E, S, W)?', options: ['A compass', 'A thermometer', 'A barometer'], answer: 0, explanation: 'A compass uses a magnetic needle to point north so explorers can find all cardinal directions.' },
    { id: 'civic-citadel', name: 'Civic Citadel', subtitle: 'Communities & leadership', emoji: '🤝', x: 47, y: 46, requiredXp: 40, lessonTitle: 'Working together in a community', lessonIntro: 'Discover how citizens participate responsibly in local decision-making.', question: 'What is a key responsibility of active citizens in a community?', options: ['Respecting rules and caring for shared resources', 'Ignoring community challenges', 'Refusing to listen to others'], answer: 0, explanation: 'Responsible citizenship relies on cooperation, respect for shared rules, and caring for community resources.' },
    { id: 'trade-cove', name: 'Trade Winds Cove', subtitle: 'History & exchange', emoji: '⛵', x: 73, y: 27, requiredXp: 100, lessonTitle: 'Historic coastal trade', lessonIntro: 'Explore how seasonal monsoon winds connected East African coastal towns.', question: 'Why were seasonal monsoon winds important to early Indian Ocean sailors?', options: ['They helped sailing dhows travel reliably between coasts', 'They prevented ships from leaving harbour', 'They dried up coastal rivers'], answer: 0, explanation: 'Monsoon winds reversed direction seasonally, making round-trip sea trade predictable.' },
    { id: 'global-horizon', name: 'Global Horizon', subtitle: 'Earth & sustainability', emoji: '🌍', x: 82, y: 67, requiredXp: 180, lessonTitle: 'Protecting our environment', lessonIntro: 'Learn how communities balance resource use with conservation.', question: 'Which practice helps conserve soil on sloped farmland?', options: ['Terracing and planting cover crops', 'Clearing all vegetation on slopes', 'Burning crop residues every season'], answer: 0, explanation: 'Terracing slows water runoff and cover crops hold soil in place, preventing erosion.' }
  ]
};

export const PHASE2_ACTIVE_SUBJECTS = new Set<SubjectId>(['maths']);
export const PHASE2_ACTIVE_ISLANDS = new Set<string>([
  'number-dock',
  'fraction-falls',
  'shape-shore',
  'data-dunes',
  'ratio-reef',
  'algebra-atoll',
]);

export function isSubjectAvailable(id: SubjectId): boolean {
  return PHASE2_ACTIVE_SUBJECTS.has(id);
}

export function isIslandAvailable(islandId: string): boolean {
  return PHASE2_ACTIVE_ISLANDS.has(islandId);
}

export const LESSON_TITLE_SW: Record<string, string> = {
  'number-dock': 'Mifumo ya namba bandarini',
  'fraction-falls': 'Sehemu, desimali na miraba',
  'shape-shore': 'Pembe na ujenzi wa jiometri',
  'data-dunes': 'Ukusanyaji na uchambuzi wa data',
  'ratio-reef': 'Vipimo na fedha',
  'algebra-atoll': 'Aljebra na milinganyo',
};

export const labels = {
  en: {
    choose: 'Choose your adventure', chooseSub: 'Every subject opens a new world of discovery.', grade: 'GRADE', welcome: 'Welcome back, Explorer!', map: 'THE KNOWLEDGE ARCHIPELAGO', mapSub: 'Sail, discover and master new skills.', xp: 'KNOWLEDGE XP', gems: 'GEMS', boat: 'YOUR BOAT', sail: 'SAIL TO ISLAND', locked: 'LOCKED', start: 'START EXPLORING', continue: 'CONTINUE JOURNEY', lesson: 'MISSION BRIEFING', ask: 'Ask Kito for a hint', check: 'Check answer', correct: 'Brilliant! You earned', next: 'Continue sailing', back: 'Change subject', online: 'Cloud connected', offline: 'Playing offline', download: 'Save learning journey', tutor: 'Kito’s learning hint',
    tagline: 'Explore • Learn • Grow', signIn: 'Sign In', kitoGreetingTitle: "Hi! I'm Kito!", kitoGreetingBody: "Let's embark on a learning adventure!", heroLine1: 'Your Adventure.', heroLine2: 'Your Knowledge.', heroLine3: 'Your World.', heroSubPrefix: 'An interactive learning game for', heroSubGrades: 'Grades 7–9', heroSubMid: 'in', heroSubSubjects: 'Mathematics, Science, Languages', heroSubEnd: 'and more!', startCtaTop: 'Start Your', startCtaBottom: 'Adventure', featOffline: 'Works Offline', featRewards: 'Earn Rewards', featProgress: 'Track Progress', featIslands: 'Unlock New Islands', poweredBy: 'Powered by', bottomMotto: 'Dream • Learn • Achieve',
    greatExplorer: 'Great Explorer!', chooseWorldPrompt: 'Choose a subject world to begin your learning adventure!', gradeWord: 'Grade', exploreBtn: 'Explore', yourProgress: 'Your Progress', chooseSubjectContinue: 'Choose a subject to continue your adventure!', backToMap: 'Back to Map', homeLabel: 'Home', cloudSyncLabel: 'Cloud Save & Sync',
    backBtn: 'Back', aboutIslandTitle: 'About This Island', challengesTitle: 'Challenges', islandRewardsLabel: 'Island Rewards:', exploreIslandBtn: 'Explore Island', unlocksAt: 'Unlocks at', levelWord: 'Level', kitoWelcomeSuffix: 'Complete the challenges to unlock more learning!',
    comingSoon: 'Coming soon', boardSailboat: 'Board Sailboat', alight: 'Alight', interact: 'Interact', journal: 'Journal', gift: 'Gift!', bonus: 'Bonus', mastery: 'Mastery', armory: 'Armory', sailMap: 'Sail Map', nextIsland: 'Next Island',
    nextBtn: 'Next', nextStrike: 'Next Strike', openCrate: 'Open Crate', nextCheckpoint: 'Next Checkpoint', answerExplained: 'Answer explained:', askKitoShort: 'Ask Kito',
    blockedTryHint: 'Blocked! Check Kito’s hint and try again — no HP lost!', notQuiteTryHint: 'Not quite — check Kito’s hint and try again!',
    studyMode: 'Study', practiceMode: 'Practice', revisionMode: 'Revision', listen: 'Listen', voyage: 'Voyage',
  },
  sw: {
    choose: 'Chagua safari yako', chooseSub: 'Kila somo linafungua ulimwengu mpya wa ugunduzi.', grade: 'DARASA', welcome: 'Karibu tena, Mvumbuzi!', map: 'VISIWA VYA MAARIFA', mapSub: 'Safiri, gundua na ujifunze ujuzi mpya.', xp: 'ALAMA ZA MAARIFA', gems: 'VITO', boat: 'MASHUA YAKO', sail: 'SAFIRI KISIWA HIKI', locked: 'KIMEFUNGWA', start: 'ANZA KUGUNDUA', continue: 'ENDELEA NA SAFARI', lesson: 'MAELEZO YA ZOEZI', ask: 'Muulize Kito akusaidie', check: 'Hakiki jibu', correct: 'Hongera! Umepata', next: 'Endelea kusafiri', back: 'Badili somo', online: 'Imeunganishwa', offline: 'Unajifunza bila intaneti', download: 'Hifadhi safari ya masomo', tutor: 'Dokezo la Kito',
    tagline: 'Chunguza • Jifunze • Kua', signIn: 'Ingia', kitoGreetingTitle: 'Hujambo! Mimi ni Kito!', kitoGreetingBody: 'Tuanze safari ya kujifunza pamoja!', heroLine1: 'Safari Yako.', heroLine2: 'Maarifa Yako.', heroLine3: 'Dunia Yako.', heroSubPrefix: 'Mchezo shirikishi wa kujifunza kwa', heroSubGrades: 'Darasa la 7–9', heroSubMid: 'katika', heroSubSubjects: 'Hisabati, Sayansi, Lugha', heroSubEnd: 'na zaidi!', startCtaTop: 'Anza Safari', startCtaBottom: 'Yako', featOffline: 'Inafanya Bila Intaneti', featRewards: 'Pata Zawadi', featProgress: 'Fuatilia Maendeleo', featIslands: 'Fungua Visiwa Vipya', poweredBy: 'Inaendeshwa na', bottomMotto: 'Ota • Jifunze • Fanikiwa',
    greatExplorer: 'Mvumbuzi Hodari!', chooseWorldPrompt: 'Chagua somo la kuanza safari yako ya kujifunza!', gradeWord: 'Darasa', exploreBtn: 'Chunguza', yourProgress: 'Maendeleo Yako', chooseSubjectContinue: 'Chagua somo ili uendelee na safari yako!', backToMap: 'Rudi Kwenye Ramani', homeLabel: 'Nyumbani', cloudSyncLabel: 'Hifadhi Wingu',
    backBtn: 'Rudi', aboutIslandTitle: 'Kuhusu Kisiwa Hiki', challengesTitle: 'Changamoto', islandRewardsLabel: 'Zawadi za Kisiwa:', exploreIslandBtn: 'Chunguza Kisiwa', unlocksAt: 'Inafunguka kwa', levelWord: 'Kiwango', kitoWelcomeSuffix: 'Kamilisha changamoto ili kufungua mafunzo zaidi!',
    comingSoon: 'Inakuja hivi karibuni', boardSailboat: 'Panda Mashua', alight: 'Shuka', interact: 'Gusa', journal: 'Daftari', gift: 'Zawadi!', bonus: 'Ziada', mastery: 'Umahiri', armory: 'Silaha', sailMap: 'Ramani', nextIsland: 'Kisiwa Kifuatacho',
    nextBtn: 'Endelea', nextStrike: 'Pigo Lifuatalo', openCrate: 'Fungua Sanduku', nextCheckpoint: 'Kituo Kifuatacho', answerExplained: 'Maelezo ya jibu:', askKitoShort: 'Muulize Kito',
    blockedTryHint: 'Imezuiwa! Angalia dokezo la Kito na ujaribu tena — hupotezi afya!', notQuiteTryHint: 'Si sahihi bado — angalia dokezo la Kito na ujaribu tena!',
    studyMode: 'Soma', practiceMode: 'Mazoezi', revisionMode: 'Marudio', listen: 'Sikiliza', voyage: 'Safari',
  }
} satisfies Record<Language, Record<string, string>>;
