import { islandSets, subjects as originalSubjects } from './content';
import type { Island, SubjectId } from './types';

// Additional authored lessons extend the original island sets without changing
// existing island IDs, unlocks, or saved progress.
const newLessons: Record<SubjectId, Island[]> = {
  science: [
    { id: 'energy-estuary', name: 'Energy Estuary', subtitle: 'Energy transfer', emoji: '⚡', x: 58, y: 78, requiredXp: 260, lessonTitle: 'Energy changes around us', lessonIntro: 'Trace energy as sunlight powers a pump for the island garden.', question: 'What energy change happens in a solar panel?', options: ['Light energy becomes electrical energy', 'Sound becomes matter', 'Electricity becomes sunlight'], answer: 0, explanation: 'Solar cells transfer energy from sunlight into electrical energy that can power devices.' },
    { id: 'ecosystem-lagoon', name: 'Ecosystem Lagoon', subtitle: 'Ecosystems & conservation', emoji: '🌿', x: 28, y: 18, requiredXp: 340, lessonTitle: 'Food webs and balance', lessonIntro: 'Help rangers protect a coastal habitat by tracing connections in its food web.', question: 'What may happen if insects sharply decrease in a food web?', options: ['Animals that eat insects may have less food', 'All plants become consumers', 'The Sun stops supplying energy'], answer: 0, explanation: 'Food webs connect organisms, so a change in one population can affect others that depend on it.' }
  ],
  maths: [
    { id: 'ratio-reef', name: 'Ratio Reef', subtitle: 'Ratio & proportion', emoji: '⚖️', x: 58, y: 78, requiredXp: 260, lessonTitle: 'Scaling a recipe', lessonIntro: 'Adjust a drink recipe while keeping its taste balanced.', question: 'A drink uses 2 cups concentrate for 5 cups water. How much water for 4 cups concentrate?', options: ['10 cups', '7 cups', '12 cups'], answer: 0, explanation: 'The concentrate doubles, so double the water too: 5 × 2 = 10 cups.' },
    { id: 'algebra-atoll', name: 'Algebra Atoll', subtitle: 'Expressions & equations', emoji: '🧮', x: 28, y: 18, requiredXp: 340, lessonTitle: 'Finding an unknown', lessonIntro: 'Balance supply crates by solving a one-step equation.', question: 'If 3x + 4 = 19, what is x?', options: ['5', '7', '15'], answer: 0, explanation: 'Subtract 4 from both sides to get 3x = 15, then divide by 3. Therefore x = 5.' }
  ],
  english: [
    { id: 'writers-bay', name: 'Writers’ Bay', subtitle: 'Evidence & inference', emoji: '📚', x: 58, y: 78, requiredXp: 260, lessonTitle: 'Reading between the lines', lessonIntro: 'Use clues from a passage to infer how a character feels.', question: 'A character packs a raincoat after seeing dark clouds. What can you infer?', options: ['The character expects rain', 'The character is going swimming', 'The clouds are smoke'], answer: 0, explanation: 'An inference combines a text clue with what you know, even when the author does not state the idea directly.' },
    { id: 'media-mangrove', name: 'Media Mangrove', subtitle: 'Audience & purpose', emoji: '📰', x: 28, y: 18, requiredXp: 340, lessonTitle: 'Evaluating information', lessonIntro: 'Help the island council choose a reliable source for a health notice.', question: 'Which source is most suitable for current public health guidance?', options: ['A recent publication from an official health agency', 'An anonymous post with no evidence', 'A decade-old advert'], answer: 0, explanation: 'Reliable information has an appropriate, identifiable source, evidence, and a current date.' }
  ],
  kiswahili: [
    { id: 'ngano-grove', name: 'Kichaka cha Ngano', subtitle: 'Ufahamu na dhamira', emoji: '📖', x: 58, y: 78, requiredXp: 260, lessonTitle: 'Dhamira katika hadithi', lessonIntro: 'Soma dalili katika hadithi ili kubaini ujumbe wa mwandishi.', question: 'Hadithi inaonyesha watoto wakishirikiana kusafisha mto. Dhamira kuu ni ipi?', options: ['Ushirikiano na utunzaji wa mazingira', 'Ushindani wa michezo', 'Safari ya baharini'], answer: 0, explanation: 'Dhamira ni wazo kuu linalojitokeza kupitia matukio na matendo ya wahusika.' },
    { id: 'sarufi-sands', name: 'Matuta ya Sarufi', subtitle: 'Vitenzi na nyakati', emoji: '✍️', x: 28, y: 18, requiredXp: 340, lessonTitle: 'Nyakati za vitenzi', lessonIntro: 'Chagua kitenzi kinachoonyesha kitendo kilichopita.', question: 'Ni sentensi ipi inayoonyesha wakati uliopita?', options: ['Asha alisoma kitabu jana', 'Asha anasoma kitabu sasa', 'Asha atasoma kesho'], answer: 0, explanation: 'Kiambishi “-li-” katika “alisoma” huonyesha kitendo kilichotokea wakati uliopita.' }
  ],
  social: [
    { id: 'mapmaker-cove', name: 'Mapmaker Cove', subtitle: 'Scale & direction', emoji: '🧭', x: 58, y: 78, requiredXp: 260, lessonTitle: 'Using map scales', lessonIntro: 'Plan a route between two coastal communities using a map scale.', question: 'On a map, 1 cm represents 5 km. What distance does 4 cm represent?', options: ['20 km', '9 km', '25 km'], answer: 0, explanation: 'Multiply the map distance by the scale: 4 × 5 = 20 km.' },
    { id: 'heritage-hills', name: 'Heritage Hills', subtitle: 'Sources & heritage', emoji: '🏺', x: 28, y: 18, requiredXp: 340, lessonTitle: 'Learning from historical sources', lessonIntro: 'Compare evidence to learn how people lived in the past.', question: 'Which is a primary source for studying a past community?', options: ['A tool made and used by that community', 'A recent fictional story', 'An unrelated weather forecast'], answer: 0, explanation: 'A primary source comes directly from the period or people being studied, such as an artefact, letter or oral testimony.' }
  ],
  agriculture: [
    { id: 'soil-garden', name: 'Soil Garden', subtitle: 'Soil & crops', emoji: '🌱', x: 58, y: 78, requiredXp: 0, lessonTitle: 'Healthy soil for healthy crops', lessonIntro: 'Choose practices that protect the soil in a community garden.', question: 'Which practice adds organic matter to soil?', options: ['Adding compost', 'Removing all crop residue', 'Walking repeatedly on wet beds'], answer: 0, explanation: 'Compost adds decomposed organic matter that improves soil structure and supports plant growth.' },
    { id: 'waterwise-farm', name: 'Waterwise Farm', subtitle: 'Water conservation', emoji: '💧', x: 28, y: 18, requiredXp: 120, lessonTitle: 'Using water carefully', lessonIntro: 'Help a farm save water during a dry season.', question: 'Which method delivers water close to plant roots?', options: ['Drip irrigation', 'Flooding the whole field', 'Leaving a hose running'], answer: 0, explanation: 'Drip irrigation delivers water near roots and reduces loss through evaporation and runoff.' },
    { id: 'seedling-slope', name: 'Seedling Slope', subtitle: 'Plant growth & propagation', emoji: '🌿', x: 47, y: 46, requiredXp: 240, lessonTitle: 'Starting healthy seedlings', lessonIntro: 'Prepare seedlings for transplanting into a school garden.', question: 'Why should seedlings be hardened before transplanting?', options: ['To help them adjust gradually to outdoor conditions', 'To stop them from needing water', 'To make their roots disappear'], answer: 0, explanation: 'Gradually exposing seedlings to outdoor light and wind reduces transplant shock.' },
    { id: 'harvest-hill', name: 'Harvest Hill', subtitle: 'Post-harvest handling', emoji: '🧺', x: 73, y: 27, requiredXp: 360, lessonTitle: 'Reducing food spoilage', lessonIntro: 'Help a group store its harvested vegetables safely.', question: 'Which action helps reduce spoilage after harvest?', options: ['Sort damaged produce and store the rest in a clean, cool place', 'Leave produce in direct sun', 'Pack wet produce tightly in a dirty container'], answer: 0, explanation: 'Sorting, cleanliness, shade and suitable storage reduce damage and slow spoilage.' }
  ],
  pretech: [
    { id: 'design-dock', name: 'Design Dock', subtitle: 'Design process', emoji: '🛠️', x: 58, y: 78, requiredXp: 0, lessonTitle: 'Plan, build and improve', lessonIntro: 'Design a bridge for a stream crossing and test it safely.', question: 'What should you do before building a solution?', options: ['Identify the need and design criteria', 'Choose materials without a plan', 'Ignore who will use it'], answer: 0, explanation: 'Understanding the need and criteria helps guide a useful design that can be tested and improved.' },
    { id: 'maker-works', name: 'Maker Works', subtitle: 'Materials & safety', emoji: '🔧', x: 28, y: 18, requiredXp: 120, lessonTitle: 'Choosing materials safely', lessonIntro: 'Select suitable materials for a strong classroom storage box.', question: 'Which property matters most for a box that must hold heavy books?', options: ['Strength and suitable thickness', 'Bright colour alone', 'A pleasant smell'], answer: 0, explanation: 'The material must withstand the expected load; appearance alone does not make a structure strong.' },
    { id: 'tool-trail', name: 'Tool Trail', subtitle: 'Tools & safe practice', emoji: '🪚', x: 47, y: 46, requiredXp: 240, lessonTitle: 'Choosing the right tool', lessonIntro: 'Prepare to cut a piece of card for a model. Think about the material, tool and safe workspace.', question: 'What is the safest first step before using a hand tool?', options: ['Check the tool, workspace and instructions with a responsible adult', 'Use a damaged tool quickly', 'Cut toward your hand'], answer: 0, explanation: 'Inspect tools, follow instructions and use adult supervision and appropriate protective equipment.' },
    { id: 'bridge-bay', name: 'Bridge Bay', subtitle: 'Structures & testing', emoji: '🌉', x: 73, y: 27, requiredXp: 360, lessonTitle: 'Testing a stronger structure', lessonIntro: 'Improve a model bridge by testing one design change at a time.', question: 'Why change one feature at a time during a fair test?', options: ['To see which change caused the result', 'To make the test confusing', 'To avoid recording results'], answer: 0, explanation: 'Changing one variable at a time makes it easier to connect the result to the design change.' }
  ],
  creative: [
    { id: 'rhythm-cove', name: 'Rhythm Cove', subtitle: 'Music & patterns', emoji: '🎵', x: 58, y: 78, requiredXp: 0, lessonTitle: 'Patterns in rhythm', lessonIntro: 'Create a short rhythm pattern for a class performance.', question: 'What makes a rhythm pattern easier for a group to perform together?', options: ['A steady pulse everyone can follow', 'Changing tempo without signals', 'Starting at unrelated times'], answer: 0, explanation: 'A steady pulse gives performers a shared timing reference.' },
    { id: 'color-cliff', name: 'Colour Cliff', subtitle: 'Visual arts', emoji: '🎨', x: 28, y: 18, requiredXp: 120, lessonTitle: 'Colour and visual communication', lessonIntro: 'Choose colours and shapes that make a safety poster clear.', question: 'What helps important poster text stand out?', options: ['Strong contrast between text and background', 'Using identical colours for both', 'Making every word very small'], answer: 0, explanation: 'Good contrast improves readability and helps viewers notice key information.' },
    { id: 'movement-meadow', name: 'Movement Meadow', subtitle: 'Movement & expression', emoji: '💃', x: 47, y: 46, requiredXp: 240, lessonTitle: 'Communicating through movement', lessonIntro: 'Create a short movement sequence to show a journey from storm to sunshine.', question: 'What can help an audience understand a movement sequence?', options: ['Clear changes in shape, level or direction', 'Repeating one hidden movement', 'Turning away for the entire performance'], answer: 0, explanation: 'Purposeful changes in movement qualities help communicate ideas to an audience.' },
    { id: 'story-stage', name: 'Story Stage', subtitle: 'Performance & storytelling', emoji: '🎭', x: 73, y: 27, requiredXp: 360, lessonTitle: 'Building a short performance', lessonIntro: 'Plan a short scene about solving a problem together.', question: 'What gives a short scene a clear structure?', options: ['A beginning, a problem and a resolution', 'Unrelated actions with no connection', 'Only a list of character names'], answer: 0, explanation: 'A simple sequence helps the audience follow what happens and how the problem is resolved.' }
  ],
  health: [
    { id: 'wellbeing-bay', name: 'Wellbeing Bay', subtitle: 'Healthy choices', emoji: '🍎', x: 58, y: 78, requiredXp: 0, lessonTitle: 'Everyday wellbeing', lessonIntro: 'Plan a balanced day that includes food, movement, rest and learning.', question: 'Which choice supports overall wellbeing?', options: ['A varied diet, activity and enough rest', 'Skipping sleep to study every night', 'Avoiding water during exercise'], answer: 0, explanation: 'Wellbeing is supported by balanced habits, including nutrition, movement, hydration and rest.' },
    { id: 'safe-harbour', name: 'Safe Harbour', subtitle: 'Safety & first response', emoji: '🛟', x: 28, y: 18, requiredXp: 120, lessonTitle: 'Responding safely', lessonIntro: 'Decide what to do when someone is hurt during a school activity.', question: 'What is a safe first response to an injury?', options: ['Get a trusted adult and follow their guidance', 'Move the injured person quickly without checking', 'Give unknown medicine'], answer: 0, explanation: 'Get a responsible adult or emergency help, keep the area safe and do not take risky action.' },
    { id: 'mindful-mangrove', name: 'Mindful Mangrove', subtitle: 'Emotions & coping', emoji: '🌳', x: 47, y: 46, requiredXp: 240, lessonTitle: 'Naming feelings and seeking support', lessonIntro: 'A learner feels worried before a presentation. Explore a healthy way to respond.', question: 'What is a helpful first step when a strong feeling is difficult to manage?', options: ['Name the feeling and talk with a trusted person', 'Hide every feeling and avoid all support', 'Blame someone without asking for help'], answer: 0, explanation: 'Noticing and naming feelings can help someone choose a helpful response and seek trusted support.' },
    { id: 'active-island', name: 'Active Island', subtitle: 'Movement & daily habits', emoji: '🏃', x: 73, y: 27, requiredXp: 360, lessonTitle: 'Making movement part of the day', lessonIntro: 'Help a class plan enjoyable movement breaks during a busy school day.', question: 'Which plan is a realistic way to build more movement into the day?', options: ['Choose regular, enjoyable activity breaks', 'Sit without breaks all day', 'Exercise only when already exhausted'], answer: 0, explanation: 'Regular, enjoyable movement can fit into daily routines and support wellbeing.' }
  ]
};

const addedSubjects = [
  { id: 'agriculture', name: 'Agriculture', sw: 'Kilimo', icon: '🌱', color: '#5b9b42', accent: '#37632b', description: 'Grow food and care for the land.', swDescription: 'Lima chakula na tunza ardhi.', islandTitle: 'Harvest Isles', swIslandTitle: 'Visiwa vya Mavuno', aboutIsland: 'Explore soils, crops, water and sustainable farming.', swAboutIsland: 'Chunguza udongo, mazao, maji na kilimo endelevu.', badgeName: 'Grower Badge', rewardXp: 120, rewardGems: 50 },
  { id: 'pretech', name: 'Pre-Technical Studies', sw: 'Masomo ya Awali ya Ufundi', icon: '🛠️', color: '#d67a31', accent: '#94501f', description: 'Design, build and solve practical problems.', swDescription: 'Buni, jenga na tatua matatizo.', islandTitle: 'Maker Archipelago', swIslandTitle: 'Visiwa vya Ufundi', aboutIsland: 'Practice design, materials, tools and safe making.', swAboutIsland: 'Jifunze usanifu, vifaa, zana na utengenezaji salama.', badgeName: 'Maker Badge', rewardXp: 120, rewardGems: 50 },
  { id: 'creative', name: 'Creative Arts', sw: 'Sanaa Bunifu', icon: '🎨', color: '#b44ea0', accent: '#78376c', description: 'Explore music, movement and visual arts.', swDescription: 'Chunguza muziki, mwendo na sanaa za kuona.', islandTitle: 'Creative Coast', swIslandTitle: 'Pwani ya Ubunifu', aboutIsland: 'Create, perform and communicate ideas through the arts.', swAboutIsland: 'Buni, onesha na wasilisha mawazo kupitia sanaa.', badgeName: 'Creator Badge', rewardXp: 120, rewardGems: 50 },
  { id: 'health', name: 'Health & Wellbeing', sw: 'Afya na Ustawi', icon: '💚', color: '#2b9b8c', accent: '#17665e', description: 'Build healthy, safe everyday habits.', swDescription: 'Jenga mazoea ya afya na usalama.', islandTitle: 'Wellbeing Waters', swIslandTitle: 'Maji ya Ustawi', aboutIsland: 'Learn about nutrition, activity, rest and personal safety.', swAboutIsland: 'Jifunze lishe, shughuli, mapumziko na usalama.', badgeName: 'Wellbeing Badge', rewardXp: 120, rewardGems: 50 }
] satisfies Omit<(typeof originalSubjects)[number], 'id'>[] & { id: SubjectId }[];

export const expandedSubjects = [...originalSubjects, ...addedSubjects];

export const expandedIslandSets: Record<SubjectId, Island[]> = {
  science: [...islandSets.science, ...newLessons.science],
  maths: [...islandSets.maths, ...newLessons.maths],
  english: [...islandSets.english, ...newLessons.english],
  kiswahili: [...islandSets.kiswahili, ...newLessons.kiswahili],
  social: [...islandSets.social, ...newLessons.social],
  agriculture: newLessons.agriculture,
  pretech: newLessons.pretech,
  creative: newLessons.creative,
  health: newLessons.health
};

export interface LocalLesson {
  id: string;
  subjectId: SubjectId;
  title: string;
  subtitle: string;
  intro: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  objective: string;
  practice: string;
  vocabulary: string[];
  gradeBand: number[];
}

export const localLessons: LocalLesson[] = (Object.entries(expandedIslandSets) as [SubjectId, Island[]][])
  .flatMap(([subjectId, islands]) => islands.map(island => ({
    id: island.id,
    subjectId,
    title: island.lessonTitle,
    subtitle: island.subtitle,
    intro: island.lessonIntro,
    question: island.question,
    options: island.options,
    answer: island.answer,
    explanation: island.explanation,
    objective: `Explain and apply the key idea in “${island.lessonTitle}” to a practical situation.`,
    practice: `Give one new example of ${island.lessonTitle.toLowerCase()} from your school or community, and explain how the lesson helps you understand it.`,
    vocabulary: [island.subtitle.split(/[&·]/)[0].trim(), 'evidence', 'application'],
    gradeBand: [7, 8, 9]
  })));
