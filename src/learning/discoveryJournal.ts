import type { IslandQuestProgress, Language, QuestCheckpointId, SubjectId } from '../types';

export interface JournalCardDef {
  id: string;
  checkpointId: QuestCheckpointId;
  emoji: string;
  titleEn: string;
  titleSw: string;
  keyIdeaEn: string;
  keyIdeaSw: string;
  kenyaExampleEn: string;
  kenyaExampleSw: string;
  quickCheckQuestionEn: string;
  quickCheckQuestionSw: string;
  quickCheckOptionsEn: string[];
  quickCheckOptionsSw: string[];
  quickCheckAnswer: number;
}

export const DISCOVERY_HARBOUR_JOURNAL: JournalCardDef[] = [
  {
    id: 'dh-j-1',
    checkpointId: 'trail-gate',
    emoji: '🏮',
    titleEn: 'Complete Circuits',
    titleSw: 'Sakiti Kamili',
    keyIdeaEn: 'Electric current only flows when the battery, wires, and bulb form one unbroken closed loop.',
    keyIdeaSw: 'Umeme hutiririka tu wakati betri, waya, na balbu zinaunda mduara mmoja uliofungwa bila kukatika.',
    kenyaExampleEn: 'A solar lantern in a rural Kenyan home stays lit all evening because the battery connects to the LED through a closed switch.',
    kenyaExampleSw: 'Taa ya sola nyumbani Kenya huwaka jioni yote kwa sababu betri imeunganishwa na taa kupitia swichi iliyofungwa.',
    quickCheckQuestionEn: 'If a wire snaps inside a torch, what happens to the closed loop?',
    quickCheckQuestionSw: 'Waya ukikatika ndani ya tochi, nini hutokea kwa mduara uliofungwa?',
    quickCheckOptionsEn: ['It breaks and the light turns off', 'The light gets brighter', 'The battery gains charge'],
    quickCheckOptionsSw: ['Unakatika na taa inazima', 'Taa inang’aa zaidi', 'Betri inajaa zaidi'],
    quickCheckAnswer: 0,
  },
  {
    id: 'dh-j-2',
    checkpointId: 'puzzle-ruins',
    emoji: '🧱',
    titleEn: 'Conductors & Insulators',
    titleSw: 'Vipitishi na Vihami',
    keyIdeaEn: 'Metals like copper and iron carry current (conductors). Plastic, rubber, and dry wood block it (insulators).',
    keyIdeaSw: 'Metali kama shaba na chuma hupitisha umeme (vipitishi). Plastiki, mpira na mbao kavu huzuia (vihami).',
    kenyaExampleEn: 'Overhead Kenya Power lines use metal cables to carry electricity across counties, supported by ceramic insulators on poles.',
    kenyaExampleSw: 'Nyaya za Kenya Power hutumia metali kusafirisha umeme, zikishikiliwa na vihami vya kauri kwenye nguzo.',
    quickCheckQuestionEn: 'Why are copper wires wrapped in plastic sleeves?',
    quickCheckQuestionSw: 'Kwa nini waya za shaba hufunikwa na plastiki?',
    quickCheckOptionsEn: ['To stop electric shocks safely', 'To make the copper heavier', 'To help electricity leak out'],
    quickCheckOptionsSw: ['Kuzuia shoti ya umeme kwa usalama', 'Kufanya shaba iwe nzito', 'Kusaidia umeme kuvuja'],
    quickCheckAnswer: 0,
  },
  {
    id: 'dh-j-3',
    checkpointId: 'guardian-bridge',
    emoji: '🛡️',
    titleEn: 'Cell Alignment & Safety',
    titleSw: 'Mpangilio wa Betri na Usalama',
    keyIdeaEn: 'Multiple cells in series must connect head-to-tail (+ to −), and electrical switches should never be touched with wet hands.',
    keyIdeaSw: 'Betri mbili au zaidi lazima ziunganishwe + kwa −, na usiguse swichi ya umeme ukiwa na mikono yenye maji.',
    kenyaExampleEn: 'School radio torches and matatu indicator lamps use series cells aligned + to − so they stay bright and reliable.',
    kenyaExampleSw: 'Tochi za shule na taa za redio hutumia betri zilizopangwa + kwa − ili ziwake vizuri.',
    quickCheckQuestionEn: 'Two cells are placed + to + in a torch. How do you fix it?',
    quickCheckQuestionSw: 'Betri mbili zimewekwa + kwa + kwenye tochi. Urekebisheje?',
    quickCheckOptionsEn: ['Flip one cell so + touches −', 'Wrap the torch in wet cloth', 'Remove the bulb'],
    quickCheckOptionsSw: ['Geuza betri moja ili + iguse −', 'Funga tochi kwa kitambaa chenye maji', 'Ondoa balbu'],
    quickCheckAnswer: 0,
  },
  {
    id: 'dh-j-4',
    checkpointId: 'final-crate',
    emoji: '🎁',
    titleEn: 'Solar & Clean Energy',
    titleSw: 'Nishati ya Jua na Usafi',
    keyIdeaEn: 'Solar panels capture sunlight, store it in a battery, and power lights at night by turning electrical energy into light.',
    keyIdeaSw: 'Paneli za sola hupokea mwanga wa jua, kuuhifadhi kwenye betri, na kuwasha taa usiku.',
    kenyaExampleEn: 'In Marsabit, Garissa, and coastal Kenyan schools, solar mini-grids bring clean electricity for evening study and computers.',
    kenyaExampleSw: 'Katika Marsabit, Garissa na shule za pwani Kenya, mifumo ya sola huleta umeme safi wa kusomea usiku.',
    quickCheckQuestionEn: 'Which energy change happens inside a glowing solar LED bulb?',
    quickCheckQuestionSw: 'Ni mabadiliko gani ya nishati hutokea ndani ya balbu ya sola inayowaka?',
    quickCheckOptionsEn: ['Electrical → light (and some heat)', 'Sound → wind', 'Light → plastic'],
    quickCheckOptionsSw: ['Umeme → mwanga (na joto kidogo)', 'Sauti → upepo', 'Mwanga → plastiki'],
    quickCheckAnswer: 0,
  },
];

export function getJournalCardsForIsland(subjectId: SubjectId, islandId: string): JournalCardDef[] {
  if (subjectId === 'science' && islandId === 'harbour') {
    return DISCOVERY_HARBOUR_JOURNAL;
  }
  return DISCOVERY_HARBOUR_JOURNAL;
}

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Returns true if the learner has practiced before and at least 3 days have passed
 * since their most recent quest activity — triggering the optional "Lost Treasure" comeback.
 */
export function hasComebackTreasure(progressMap: Record<string, IslandQuestProgress>): {
  available: boolean;
  daysAway: number;
  topics: string[];
} {
  const rows = Object.values(progressMap);
  if (rows.length === 0) return { available: false, daysAway: 0, topics: [] };

  let latestMs = 0;
  const struggledTopics = new Set<string>();
  for (const row of rows) {
    const t = Date.parse(row.updatedAt);
    if (Number.isFinite(t) && t > latestMs) latestMs = t;
    for (const topic of row.crateMissedTopics ?? []) {
      struggledTopics.add(topic);
    }
    for (const topic of row.requeuedTopics ?? []) {
      struggledTopics.add(topic);
    }
  }

  if (!latestMs) return { available: false, daysAway: 0, topics: [] };
  const elapsed = Date.now() - latestMs;
  const daysAway = Math.floor(elapsed / (24 * 60 * 60 * 1000));
  if (elapsed >= THREE_DAYS_MS) {
    return {
      available: true,
      daysAway,
      topics: [...struggledTopics],
    };
  }
  return { available: false, daysAway, topics: [...struggledTopics] };
}

export function getJournalText(card: JournalCardDef, lang: Language) {
  const sw = lang === 'sw';
  return {
    title: sw ? card.titleSw : card.titleEn,
    keyIdea: sw ? card.keyIdeaSw : card.keyIdeaEn,
    kenyaExample: sw ? card.kenyaExampleSw : card.kenyaExampleEn,
    question: sw ? card.quickCheckQuestionSw : card.quickCheckQuestionEn,
    options: sw ? card.quickCheckOptionsSw : card.quickCheckOptionsEn,
  };
}
