import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Anchor, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Backpack, BarChart3, BookOpen, Check,
  ChevronDown, ChevronRight, Cloud, Gem, Globe, Hand, HelpCircle, Languages, Lock, Map,
  Maximize, Minimize, Mic, Music2, Plus, RotateCcw, Settings, Smartphone, Sparkles, Sprout, Star, Trophy, User, Volume2, VolumeX, Wifi, X
} from 'lucide-react';
import { getGen3Client, getGen3Session } from './cloud/gen3Client';
import { LESSON_TITLE_SW, isIslandAvailable, isSubjectAvailable, labels } from './content';
import { expandedIslandSets, expandedSubjects as subjects, localLessons } from './curriculum';
import { getOfflineHint, getQuestionTutorHint } from './ai/tutor';
import { applyVoiceToUtterance, primeSpeechVoices } from './ai/voiceHelper';
import {
  DEFAULT_INVENTORY,
  claimAdaptiveRecordKey,
  getLocalStats,
  loadAdaptiveProfile,
  loadAllAdaptiveProfiles,
  loadAllMastery,
  loadAllQuestProgress,
  loadInventory,
  loadSeenQuestionIds,
  loadUserProfile,
  markQuestionSeen,
  resetLocalProgress,
  saveAdaptiveProfile,
  saveBattleResult,
  saveInventory,
  saveIslandQuestProgress,
  saveProgress,
  saveUserProfile,
  seedLocalLessons,
} from './offline/db';
import { syncPendingProgress } from './cloud/sync';
import { fetchAndCacheDailyMathsBatch } from './cloud/dailyMathsClient';
import { syncImprovedOfflineHints } from './cloud/hintSync';
import { recordHintSignal } from './offline/hintMemory';
import type { CurriculumQuestion, Island, IslandQuestProgress, Language, LearningMode, LocalUserProfile, PlayerInventoryState, PostBattleSummary, QuestCheckpointId, StudentMasteryRecord, SubjectId } from './types';
import { computeLevelFromXp } from './game/combat/PlayerCombat';
import { SHIELD_REGISTRY, WEAPON_REGISTRY } from './game/combat/WeaponSystem';
import type { RewardGrantOutput } from './game/combat/RewardSystem';
import { generateAIQuestionsForIsland, getQuestionsForIsland, getQuestionExplanation } from './learning/engine';
import type { QuestionSource } from './ai/questionGenerator';
import ArmoryModal from './components/ArmoryModal';
import DiscoveryJournalModal from './components/DiscoveryJournalModal';
import SubjectFlashDeck from './components/SubjectFlashDeck';
import HiddenIslandGameModal from './components/HiddenIslandGameModal';
import IslandQuestBar from './components/IslandQuestBar';
import { hasComebackTreasure } from './learning/discoveryJournal';
import KitoTutorModal from './components/KitoTutorModal';
import MasterySummaryModal from './components/MasterySummaryModal';
import MatchPairsCard from './components/MatchPairsCard';
import OrderingPuzzleCard from './components/OrderingPuzzleCard';
import RegistrationModal from './components/RegistrationModal';
import TouchJoystick from './components/TouchJoystick';
import TreasureCrateCard from './components/TreasureCrateCard';
import type { KitoTutorContext } from './ai/kitoConversation';
import {
  applyAdaptiveOutcome,
  createDefaultAdaptiveProfile,
  createQuestAttemptId,
  getAdaptiveBadgeLabel,
  getReviewObjectiveIds,
  getTargetDifficultyForTier,
  makeAdaptiveRecordKey,
  selectRemainingTierActivities,
  type AdaptiveProfile,
} from './learning/adaptive';
import {
  buildQuestPackFromPool,
  getActivityText,
  isValidCheckpointSequence,
  matchesExactShortAnswer,
  restoreActivitiesByIds,
  shuffleActivityOptions,
  type QuestActivityItem,
} from './learning/discoveryHarbourQuest';
import {
  createInitialQuestProgress,
  getCrateLootForIsland,
  getGuardianForIsland,
  getNextCheckpoint,
  getOrderingPuzzleForIsland,
  getQuestionsForCheckpoint,
} from './learning/treasureQuest';
import PhaserCanvas, { type ActionSignal, type ControlInputState, type FlyToSignal } from './game/PhaserCanvas';
import type { InteractPrompt } from './game/scenes';
import landingBg from './assets/landing-bg.jpg';
import themeSong from './assets/learnquest-theme.mp3';
import subjectsBg from './assets/subjects-bg.jpg';
import islandScience from './assets/island-science.jpg';
import islandMaths from './assets/island-maths.jpg';
import islandEnglish from './assets/island-english.jpg';
import islandKiswahili from './assets/island-kiswahili.jpg';
import islandSocial from './assets/island-social.jpg';


type Screen = 'welcome' | 'subjects' | 'map';
const initialStats = { xp: 0, completed: 0, pending: 0, bySubject: {} as Record<string, string[]> };

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

function getFullscreenElement(): Element | null {
  const doc = document as FullscreenDoc;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function detectPhoneViewport(): boolean {
  const coarse =
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0;
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  return (coarse && minDim <= 820) || minDim <= 600;
}

const subjectArtwork: Partial<Record<SubjectId, { image: string; pos: string }>> = {
  science: { image: islandScience, pos: 'center 42%' },
  maths: { image: islandMaths, pos: 'center 46%' },
  english: { image: islandEnglish, pos: '36% 45%' },
  kiswahili: { image: islandKiswahili, pos: 'center 44%' },
  social: { image: islandSocial, pos: 'center 42%' },
};

function LearnQuestCrest({ tagline, onClick }: { tagline: string; onClick?: () => void }) {
  return (
    <button type="button" className="lq-crest" onClick={onClick} aria-label={`LearnQuest — ${tagline} — Explore, Learn, Grow`}>
      <img className="lq-crest-image" src="/learnquest-crest.png" alt="" />
    </button>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [subject, setSubject] = useState<SubjectId>('maths');
  const [grade, setGrade] = useState(7);
  const [language, setLanguage] = useState<Language>('en');
  const [selected, setSelected] = useState<Island | null>(null);
  const [showLesson, setShowLesson] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const [missionStep, setMissionStep] = useState(0);
  const [aiQuestions, setAiQuestions] = useState<CurriculumQuestion[] | null>(null);
  const [questionSource, setQuestionSource] = useState<QuestionSource>('bank');
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [questionRound, setQuestionRound] = useState(0);
  const [kitoAssistToken, setKitoAssistToken] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [stats, setStats] = useState(initialStats);
  const [hint, setHint] = useState('');
  const [showCloudAuth, setShowCloudAuth] = useState(false);
  const [cloudMessage, setCloudMessage] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [boatIsland, setBoatIsland] = useState('harbour');
  const [toast, setToast] = useState('');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [playMode, setPlayMode] = useState<'sailing' | 'island'>('sailing');
  const [activePlayIsland, setActivePlayIsland] = useState<Island>(expandedIslandSets.science[0]);
  const [nearPrompt, setNearPrompt] = useState<InteractPrompt | null>(null);
  const [collectibles, setCollectibles] = useState({ collected: 0, total: 3 });
  const [bonusGems, setBonusGems] = useState(0);
  const [boatPos, setBoatPos] = useState({ x: 0.2, y: 0.65 });
  const [showInventory, setShowInventory] = useState(false);
  const [inventory, setInventory] = useState<PlayerInventoryState>(DEFAULT_INVENTORY);
  const [masteryRecords, setMasteryRecords] = useState<StudentMasteryRecord[]>([]);
  const [showMasteryModal, setShowMasteryModal] = useState(false);
  const [showKitoTutor, setShowKitoTutor] = useState(false);
  const [questProgressMap, setQuestProgressMap] = useState<Record<string, IslandQuestProgress>>({});
  const [activeCheckpoint, setActiveCheckpoint] = useState<QuestCheckpointId>('trail-gate');
  const [puzzleSolvedFor, setPuzzleSolvedFor] = useState<string | null>(null);
  const [guardianHits, setGuardianHits] = useState(0);
  const [guardianShieldUp, setGuardianShieldUp] = useState(false);
  const [guardianShieldBroken, setGuardianShieldBroken] = useState(false);
  const [guardianCombo, setGuardianCombo] = useState(0);
  const [wrongAttemptsOnStep, setWrongAttemptsOnStep] = useState(0);
  const [stepSolved, setStepSolved] = useState(false);
  const [stepCorrectCount, setStepCorrectCount] = useState(0);
  const [missedTopicsThisRun, setMissedTopicsThisRun] = useState<string[]>([]);
  const [crateRetryRound, setCrateRetryRound] = useState(0);
  const [failedCrateIds, setFailedCrateIds] = useState<string[]>([]);
  const [seenQuestionIdsInQuest, setSeenQuestionIdsInQuest] = useState<string[]>([]);
  const [persistedSeenIds, setPersistedSeenIds] = useState<Set<string>>(() => new Set());
  const [seenIdsLoadedFor, setSeenIdsLoadedFor] = useState<string | null>(null);
  const [dailyBatchItems, setDailyBatchItems] = useState<QuestActivityItem[]>([]);
  const [lockedRetryActivities, setLockedRetryActivities] = useState<QuestActivityItem[] | null>(null);
  const [shortInput, setShortInput] = useState('');
  const [crateFailedSummary, setCrateFailedSummary] = useState<string[] | null>(null);
  const [crateReady, setCrateReady] = useState(false);
  const [showHiddenGames, setShowHiddenGames] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [adaptiveProfile, setAdaptiveProfile] = useState<AdaptiveProfile>(() => createDefaultAdaptiveProfile('science'));
  const [adaptivePlanProfile, setAdaptivePlanProfile] = useState<AdaptiveProfile>(() => createDefaultAdaptiveProfile('science'));
  const [adaptiveMap, setAdaptiveMap] = useState<Record<string, AdaptiveProfile>>({});
  const [activityOverrides, setActivityOverrides] = useState<Record<number, QuestActivityItem>>({});
  const adaptiveInFlightKeysRef = useRef<Set<string>>(new Set());
  const [userProfile, setUserProfile] = useState<LocalUserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);
  const [isCloudSignedIn, setIsCloudSignedIn] = useState(false);
  const [latestSummary, setLatestSummary] = useState<PostBattleSummary | null>(null);
  const pendingSummaryRef = useRef<PostBattleSummary | null>(null);
  const [inBattle, setInBattle] = useState(false);
  const [unlockedFightIds, setUnlockedFightIds] = useState<string[]>([]);
  const [studyMode, setStudyMode] = useState<LearningMode>('practice');
  const [themePlaying, setThemePlaying] = useState(false);
  const themeAudioRef = useRef<HTMLAudioElement | null>(null);
  const [controlInput, setControlInput] = useState<ControlInputState>({ left: false, right: false, up: false, down: false });
  const [actionSignal, setActionSignal] = useState<ActionSignal>({ id: 0, type: 'interact' });
  const [flyToSignal, setFlyToSignal] = useState<FlyToSignal>({ id: 0, islandId: '', autoAlight: false });
  const [isPhoneLayout, setIsPhoneLayout] = useState(false);
  const [isLandscape, setIsLandscape] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dismissLandscapePrompt, setDismissLandscapePrompt] = useState(false);
  const userExitedFullscreenRef = useRef(false);

  const enterGameFullscreen = useCallback(async () => {
    const page = document.documentElement as FullscreenEl;
    try {
      if (!getFullscreenElement()) {
        if (page.requestFullscreen) {
          await page.requestFullscreen({ navigationUI: 'hide' });
        } else if (page.webkitRequestFullscreen) {
          await page.webkitRequestFullscreen();
        }
      }
    } catch {
      // Some mobile browsers only allow fullscreen after a gesture or for installed PWAs.
    }
    try {
      const orientation = window.screen.orientation as ScreenOrientation & {
        lock?: (value: 'landscape') => Promise<void>;
      };
      if (orientation?.lock) await orientation.lock('landscape');
    } catch {
      // The rotate prompt remains visible when the browser requires manual rotation.
    }
  }, []);

  const toggleGameFullscreen = useCallback(async () => {
    const doc = document as FullscreenDoc;
    if (getFullscreenElement()) {
      userExitedFullscreenRef.current = true;
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        window.screen.orientation?.unlock?.();
      } catch {
        // Keep the fullscreen button available if exit is browser-controlled.
      }
      return;
    }
    userExitedFullscreenRef.current = false;
    await enterGameFullscreen();
  }, [enterGameFullscreen]);

  useEffect(() => {
    const updateViewport = () => {
      setIsPhoneLayout(detectPhoneViewport());
      setIsLandscape(window.innerWidth >= window.innerHeight);
      setIsFullscreen(Boolean(getFullscreenElement()));
    };
    updateViewport();
    if (detectPhoneViewport() && !userExitedFullscreenRef.current) {
      void enterGameFullscreen();
    }
    const orientation = window.screen.orientation;
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    orientation?.addEventListener?.('change', updateViewport);
    document.addEventListener('fullscreenchange', updateViewport);
    document.addEventListener('webkitfullscreenchange', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
      orientation?.removeEventListener?.('change', updateViewport);
      document.removeEventListener('fullscreenchange', updateViewport);
      document.removeEventListener('webkitfullscreenchange', updateViewport);
    };
  }, [enterGameFullscreen]);

  useEffect(() => {
    if (!isPhoneLayout || isFullscreen) return;
    const handleFirstPhoneTap = (event: MouseEvent) => {
      if (userExitedFullscreenRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('.game-fullscreen-button, .mobile-landscape-secondary')) return;
      void enterGameFullscreen();
    };
    window.addEventListener('click', handleFirstPhoneTap, true);
    return () => window.removeEventListener('click', handleFirstPhoneTap, true);
  }, [isPhoneLayout, isFullscreen, enterGameFullscreen]);

  useEffect(() => {
    const gameActive = screen === 'map';
    document.documentElement.classList.toggle('lq-game-active', gameActive);
    document.body.classList.toggle('lq-game-active', gameActive);
    return () => {
      document.documentElement.classList.remove('lq-game-active');
      document.body.classList.remove('lq-game-active');
    };
  }, [screen]);

  const t = labels[language];
  const currentSubject = subjects.find(s => s.id === subject)!;
  const islands = expandedIslandSets[subject];
  const selectedLesson = selected ? localLessons.find(lesson => lesson.id === selected.id) : undefined;
  const statsXpRef = useRef(stats.xp);
  statsXpRef.current = stats.xp;

  useEffect(() => {
    void (async () => {
      await seedLocalLessons(localLessons);
      const [loadedStats, loadedInv, loadedMastery, loadedProfile, loadedQuests, loadedAdaptive] = await Promise.all([
        getLocalStats(),
        loadInventory(),
        loadAllMastery(),
        loadUserProfile(),
        loadAllQuestProgress(),
        loadAllAdaptiveProfiles(),
      ]);
      setStats(loadedStats);
      setInventory(loadedInv);
      setMasteryRecords(loadedMastery);
      setQuestProgressMap(loadedQuests);
      setAdaptiveMap(loadedAdaptive);
      const sciProfile = loadedAdaptive.science ?? createDefaultAdaptiveProfile('science');
      setAdaptiveProfile(sciProfile);
      setAdaptivePlanProfile(sciProfile);

      const { user } = await getGen3Session();
      const signedIn = Boolean(user);
      setIsCloudSignedIn(signedIn);

      if (loadedProfile) {
        setUserProfile(loadedProfile);
        setGrade(loadedProfile.grade);
        setLanguage(loadedProfile.preferredLanguage);
      } else if (signedIn && navigator.onLine) {
        const res = await syncPendingProgress();
        await refreshStats();
        if (res.profile) {
          setUserProfile(res.profile);
          setGrade(res.profile.grade);
          setLanguage(res.profile.preferredLanguage);
        } else {
          setShowRegistration(true);
        }
      } else {
        setShowRegistration(true);
      }
      setProfileLoaded(true);
    })();
  }, []);

  // Refresh Gen 3 cloud session state whenever registration or cloud modals close
  useEffect(() => {
    void getGen3Session().then(({ user }) => setIsCloudSignedIn(Boolean(user)));
  }, [showCloudAuth, showRegistration]);

  useEffect(() => {
    const audio = new Audio(themeSong);
    audio.loop = true;
    audio.volume = 0.28;
    themeAudioRef.current = audio;
    const saved = window.localStorage.getItem('learnquest-theme-enabled') === 'true';
    setThemePlaying(saved);
    if (saved) void audio.play().catch(() => setThemePlaying(false));
    return () => {
      audio.pause();
      themeAudioRef.current = null;
    };
  }, []);

  async function toggleThemeSong() {
    const audio = themeAudioRef.current;
    if (!audio) return;
    if (themePlaying) {
      audio.pause();
      setThemePlaying(false);
      window.localStorage.setItem('learnquest-theme-enabled', 'false');
      return;
    }
    try {
      await audio.play();
      setThemePlaying(true);
      window.localStorage.setItem('learnquest-theme-enabled', 'true');
    } catch {
      setToast('Theme music could not start. Please try again.');
    }
  }

  useEffect(() => {
    const updateOnline = () => {
      setIsOnline(navigator.onLine);
      if (navigator.onLine) {
        void syncPendingProgress().then(res => {
          if (res.synced > 0) {
            setToast(res.message);
            void refreshStats();
          }
        });
      }
    };
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const unlockedCount = useMemo(() => islands.filter(i => i.requiredXp <= stats.xp || i.requiredXp === 0).length, [islands, stats.xp]);

  async function refreshStats() {
    setStats(await getLocalStats());
  }

  function chooseSubject(id: SubjectId) {
    if (!isSubjectAvailable(id)) {
      setToast(
        language === 'sw'
          ? 'Somo hili linakuja hivi karibuni! Kwa sasa jaribu Hisabati (Number Dock na Fraction Falls).'
          : 'This subject is coming soon! For now, explore Mathematics (Number Dock & Fraction Falls).'
      );
      return;
    }
    setDismissLandscapePrompt(false);
    userExitedFullscreenRef.current = false;
    if (detectPhoneViewport()) {
      void enterGameFullscreen();
    }
    setSubject(id);
    const subjProfile = adaptiveMap[id] ?? createDefaultAdaptiveProfile(id);
    setAdaptiveProfile(subjProfile);
    setAdaptivePlanProfile(subjProfile);
    void loadAdaptiveProfile(id).then(fresh => {
      setAdaptiveMap(prev => ({ ...prev, [id]: fresh }));
      setAdaptiveProfile(fresh);
      setAdaptivePlanProfile(fresh);
    });
    setBoatIsland(expandedIslandSets[id][0].id);
    setActivePlayIsland(expandedIslandSets[id][0]);
    setPlayMode('sailing');
    setNearPrompt(null);
    setCollectibles({ collected: 0, total: 3 });
    setSelected(null);
    setSettingsMenuOpen(false);
    setScreen('map');
  }

  const openIsland = useCallback((island: Island) => {
    if (!isIslandAvailable(island.id)) {
      setToast(
        language === 'sw'
          ? `${island.name}: Inakuja hivi karibuni!`
          : `${island.name}: Coming soon!`
      );
      return;
    }
    if (island.requiredXp > statsXpRef.current && island.requiredXp !== 0) {
      setToast(`Earn ${island.requiredXp - statsXpRef.current} more XP to unlock ${island.name}.`);
      return;
    }
    const existingQuest = questProgressMap[island.id];
    const startCp: QuestCheckpointId = existingQuest?.crateOpened
      ? 'final-crate'
      : existingQuest?.currentCheckpoint ?? 'trail-gate';
    const liveProf = adaptiveMap[subject] ?? adaptiveProfile;
    setAdaptivePlanProfile(liveProf);
    setSelected(island);
    setBoatIsland(island.id);
    setActivePlayIsland(island);
    setActiveCheckpoint(startCp);
    setActivityOverrides({});
    setGuardianHits(startCp === 'guardian-bridge' ? existingQuest?.checkpointCorrect ?? 0 : 0);
    setGuardianShieldBroken(Boolean(existingQuest?.guardianShieldBroken));
    setGuardianShieldUp(false);
    setGuardianCombo(existingQuest?.guardianCombo ?? 0);
    setWrongAttemptsOnStep(0);
    setStepSolved(false);
    setStepCorrectCount(existingQuest?.checkpointCorrect ?? 0);
    setMissedTopicsThisRun(existingQuest?.crateMissedTopics ?? []);
    setCrateFailedSummary(null);
    setCrateRetryRound(existingQuest?.lockedRetryIds?.length ? 1 : 0);
    setFailedCrateIds([]);
    setSeenQuestionIdsInQuest(existingQuest?.seenQuestionIds ?? []);
    setLockedRetryActivities(null);
    // Load persisted seen-question IDs only when starting fresh (step 0) so mid-checkpoint reloads
    // keep the exact same question order and show the same question.
    const resumingMidCheckpoint = Boolean(existingQuest && !existingQuest.crateOpened && (existingQuest.checkpointStep ?? 0) > 0);
    if (resumingMidCheckpoint) {
      setPersistedSeenIds(new Set());
      setSeenIdsLoadedFor(island.id);
    } else {
      setSeenIdsLoadedFor(null);
      void loadSeenQuestionIds(island.id)
        .then(ids => {
          setPersistedSeenIds(ids);
          setSeenIdsLoadedFor(island.id);
        })
        .catch(() => {
          setSeenIdsLoadedFor(island.id);
        });
    }
    if (subject === 'maths') {
      void fetchAndCacheDailyMathsBatch(island.id)
        .then(items => { if (items.length > 0) setDailyBatchItems(items); })
        .catch(() => undefined);
    } else {
      setDailyBatchItems([]);
    }
    setShortInput('');
    setCrateReady(Boolean(existingQuest?.crateOpened));
    setHint('');
    setAnswer(null);
    setMissionStep(existingQuest?.crateOpened ? 0 : existingQuest?.checkpointStep ?? 0);
    setAiQuestions(null);
    setQuestionSource('bank');
    setQuestionRound(r => r + 1);
    setShowLesson(true);
  }, [questProgressMap, adaptiveMap, adaptiveProfile, subject]);

  const handleModeChange = useCallback((mode: 'sailing' | 'island', island: Island) => {
    setPlayMode(mode);
    setActivePlayIsland(island);
    setBoatIsland(island.id);
    setNearPrompt(null);
    if (mode === 'island') {
      setCollectibles({ collected: 0, total: 3 });
    }
  }, []);

  const handleSailIslandChange = useCallback((island: Island) => {
    setActivePlayIsland(island);
    setBoatIsland(island.id);
  }, []);

  const handleNearInteractable = useCallback((prompt: InteractPrompt | null) => {
    setNearPrompt(prompt);
  }, []);

  const handleCollectibleChange = useCallback((collected: number, total: number, addGems: number, message?: string) => {
    setCollectibles({ collected, total });
    if (addGems > 0) {
      setInventory(prev => {
        const next = { ...prev, gems: prev.gems + addGems };
        void saveInventory(next);
        return next;
      });
    }
    if (message) setToast(message);
  }, []);

  const handlePositionUpdate = useCallback((nx: number, ny: number) => {
    setBoatPos(prev => (Math.abs(prev.x - nx) > 0.008 || Math.abs(prev.y - ny) > 0.008 ? { x: nx, y: ny } : prev));
  }, []);

  const handleBattleStateChange = useCallback((active: boolean) => {
    setInBattle(active);
    if (!active && pendingSummaryRef.current) {
      setLatestSummary(pendingSummaryRef.current);
      pendingSummaryRef.current = null;
      setShowMasteryModal(true);
    }
  }, []);

  const handleBattleCompleted = useCallback((result: RewardGrantOutput) => {
    void (async () => {
      await saveBattleResult(result.summary, result.updatedInventory, result.updatedMastery);
      setInventory(result.updatedInventory);
      const allMastery = await loadAllMastery();
      setMasteryRecords(allMastery);
      if (result.summary.victory) {
        setCompletedIds(prev => [...new Set([...prev, result.summary.islandId])]);
      }
      pendingSummaryRef.current = result.summary;
      await refreshStats();
      if (navigator.onLine) {
        void syncPendingProgress();
      }
    })();
  }, []);

  async function handleEquipWeapon(weaponId: string) {
    const next = { ...inventory, equippedWeaponId: weaponId };
    setInventory(next);
    await saveInventory(next);
    setToast('Weapon equipped for combat!');
  }

  async function handleUnlockOrUpgradeWeapon(weaponId: string) {
    const w = WEAPON_REGISTRY.find(x => x.id === weaponId);
    if (!w) return;
    const owned = inventory.ownedWeaponIds.includes(weaponId);
    const curLv = inventory.weaponLevels[weaponId] ?? 1;
    const cost = owned ? w.upgradeCostGems + (curLv - 1) * 15 : w.unlockCostGems;
    if (inventory.gems < cost) return;

    const next: PlayerInventoryState = {
      ...inventory,
      gems: inventory.gems - cost,
      ownedWeaponIds: owned ? inventory.ownedWeaponIds : [...inventory.ownedWeaponIds, weaponId],
      equippedWeaponId: weaponId,
      weaponLevels: { ...inventory.weaponLevels, [weaponId]: owned ? Math.min(5, curLv + 1) : 1 },
    };
    setInventory(next);
    await saveInventory(next);
    setToast(owned ? `${w.name} upgraded to Lv.${next.weaponLevels[weaponId]}!` : `${w.name} unlocked and equipped!`);
  }

  async function handleUpgradeShield() {
    const sh = SHIELD_REGISTRY.find(s => s.id === inventory.equippedShieldId) ?? SHIELD_REGISTRY[0];
    const cost = sh.upgradeCostGems + (inventory.shieldLevel - 1) * 15;
    if (inventory.gems < cost || inventory.shieldLevel >= 5) return;
    const next: PlayerInventoryState = {
      ...inventory,
      gems: inventory.gems - cost,
      shieldLevel: inventory.shieldLevel + 1,
    };
    setInventory(next);
    await saveInventory(next);
    setToast(`${sh.name} upgraded to Lv.${next.shieldLevel}!`);
  }

  function launchStudyMode(islandId: string, mode: 'study' | 'practice' | 'revision') {
    const target = islands.find(i => i.id === islandId) ?? activePlayIsland;
    setShowMasteryModal(false);
    setStudyMode(mode);
    openIsland(target);
  }

  function triggerAction(type: ActionSignal['type']) {
    setActionSignal(prev => ({ id: prev.id + 1, type }));
  }

  function triggerFlyTo(island: Island, autoAlight = true) {
    if (island.requiredXp > stats.xp && island.requiredXp !== 0) {
      setToast(`Earn ${island.requiredXp - stats.xp} more XP to unlock ${island.name}.`);
    }
    setFlyToSignal(prev => ({ id: prev.id + 1, islandId: island.id, autoAlight }));
  }

  function setDir(dir: keyof ControlInputState, pressed: boolean) {
    setControlInput(prev => (prev[dir] === pressed ? prev : { ...prev, [dir]: pressed }));
  }

  function speak(text: string) {
    if (!('speechSynthesis' in window)) {
      setToast('Audio guidance is not supported by this browser.');
      return;
    }
    primeSpeechVoices();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const hasRequestedVoice = applyVoiceToUtterance(utterance, language, {
      rate: language === 'sw' ? 0.92 : 0.94,
      pitch: language === 'sw' ? 1.0 : 1.02,
    });
    if (!hasRequestedVoice) {
      setToast(language === 'sw'
        ? 'Hakuna sauti ya Kiswahili kwenye kifaa hiki. Ongeza sauti ya Kiswahili kwenye mipangilio ya usemi ya kifaa.'
        : 'No English voice is available in this browser. Add an English voice in your device speech settings.');
      return;
    }
    window.speechSynthesis.speak(utterance);
  }

  const baseQuestionList = useMemo(
    () => (selected ? getQuestionsForIsland(subject, selected.id, grade) : []),
    [selected, subject, grade, questionRound]
  );
  const fullIslandPool = aiQuestions ?? baseQuestionList;
  const missionQuestionList = useMemo(
    () => getQuestionsForCheckpoint(fullIslandPool, activeCheckpoint),
    [fullIslandPool, activeCheckpoint]
  );
  const questPack = useMemo(
    () => (selected ? buildQuestPackFromPool(subject, selected.id, fullIslandPool, {
      targetTier: adaptivePlanProfile.tier,
      targetDifficulty: getTargetDifficultyForTier(adaptivePlanProfile.tier),
      reviewObjectiveIds: getReviewObjectiveIds(adaptivePlanProfile),
      shuffleSeed: crateRetryRound + questionRound,
      excludeCrateIds: failedCrateIds,
      seenQuestionIds: persistedSeenIds,
      extraTierItems: dailyBatchItems,
    }) : null),
    // NOTE: intentionally exclude `seenQuestionIdsInQuest` so tapping an option never re-shuffles the active quest!
    [selected, subject, fullIslandPool, adaptivePlanProfile, crateRetryRound, questionRound, failedCrateIds, persistedSeenIds, dailyBatchItems]
  );

  // If the learner reloaded mid-retry, reconstruct the locked 5 retry items from Dexie IDs
  const resolvedRetryActivities = useMemo(() => {
    if (lockedRetryActivities && lockedRetryActivities.length > 0) return lockedRetryActivities;
    if (!questPack || !selected) return null;
    const savedIds = questProgressMap[selected.id]?.lockedRetryIds;
    if (!savedIds || savedIds.length === 0) return null;
    const allItems = [
      ...(questPack.tierPools?.[adaptivePlanProfile.tier] ?? []),
      ...questPack.retryPool,
      ...questPack.checkpoints['final-crate'],
    ];
    const matched = savedIds
      .map(id => allItems.find(item => item.id === id))
      .filter((x): x is QuestActivityItem => Boolean(x));
    return matched.length > 0 ? matched.slice(0, 5) : null;
  }, [lockedRetryActivities, questPack, selected, questProgressMap, adaptivePlanProfile.tier]);

  const baseActiveActivities: QuestActivityItem[] = useMemo(() => {
    if (!questPack) return [];
    if (activeCheckpoint === 'final-crate' && resolvedRetryActivities && resolvedRetryActivities.length > 0) {
      return resolvedRetryActivities.slice(0, 5);
    }
    if (activeCheckpoint === 'final-crate' && crateRetryRound > 0 && questPack.retryPool.length > 0) {
      return questPack.retryPool.slice(0, 5);
    }
    // Restore locked checkpoint question IDs on reload so the active question never shifts
    if (selected) {
      const lockedIds = questProgressMap[selected.id]?.lockedCheckpointIds?.[activeCheckpoint];
      if (lockedIds && lockedIds.length > 0) {
        const allPoolItems = [
          ...(questPack.tierPools?.[adaptivePlanProfile.tier] ?? []),
          ...Object.values(questPack.checkpoints).flat(),
          ...questPack.retryPool,
        ];
        const restored = restoreActivitiesByIds(lockedIds, allPoolItems, activeCheckpoint, questionRound);
        if (restored && isValidCheckpointSequence(activeCheckpoint, restored)) return restored;
      }
    }
    return questPack.checkpoints[activeCheckpoint] ?? [];
  }, [questPack, activeCheckpoint, crateRetryRound, resolvedRetryActivities, selected, questProgressMap, adaptivePlanProfile.tier, questionRound]);

  const activeActivities: QuestActivityItem[] = useMemo(
    () => baseActiveActivities.map((item, idx) => activityOverrides[idx] ?? item),
    [baseActiveActivities, activityOverrides]
  );

  const activeActivity: QuestActivityItem | null = activeActivities[missionStep] ?? null;

  // Save checkpoint question IDs immediately when a checkpoint starts (not only after pressing Next),
  // but wait for persisted seen-question IDs to finish loading first so restarts never lock stale items.
  useEffect(() => {
    if (!showLesson || !selected || crateReady || crateRetryRound > 0) return;
    if (seenIdsLoadedFor !== selected.id) return;
    if (activeActivities.length === 0) return;
    const existing = questProgressMap[selected.id]?.lockedCheckpointIds?.[activeCheckpoint];
    if (existing && existing.length > 0) return;
    const nextIds = activeActivities.map(a => a.id);
    const baseProgress = questProgressMap[selected.id] ?? createInitialQuestProgress(subject, selected.id);
    void updateQuestProgress({
      ...baseProgress,
      lockedCheckpointIds: {
        ...(baseProgress.lockedCheckpointIds ?? {}),
        [activeCheckpoint]: nextIds,
      },
      updatedAt: new Date().toISOString(),
    });
  }, [showLesson, selected, crateReady, crateRetryRound, seenIdsLoadedFor, activeCheckpoint, activeActivities, questProgressMap, subject]);
  const activeActivityText = useMemo(
    () => (activeActivity ? getActivityText(activeActivity, language) : null),
    [activeActivity, language]
  );

  const activeCurriculumQuestion = missionQuestionList[missionStep] ?? null;

  const nextIslandOption = useMemo(() => {
    if (!selected) return null;
    const idx = islands.findIndex(i => i.id === selected.id);
    if (idx < 0 || idx >= islands.length - 1) return null;
    return islands[idx + 1];
  }, [selected, islands]);

  const activeQuestProgress: IslandQuestProgress = useMemo(() => {
    if (!selected) return createInitialQuestProgress(subject, activePlayIsland.id);
    return questProgressMap[selected.id] ?? createInitialQuestProgress(subject, selected.id);
  }, [selected, subject, activePlayIsland.id, questProgressMap]);

  const activeGuardian = useMemo(
    () =>
      selected
        ? getGuardianForIsland(subject, selected, Math.max(1, missionQuestionList.length))
        : null,
    [selected, subject, missionQuestionList.length]
  );

  const activeOrderingPuzzle = useMemo(
    () => (selected ? getOrderingPuzzleForIsland(subject, selected) : null),
    [selected, subject]
  );

  const activeCrateLoot = useMemo(
    () =>
      selected
        ? getCrateLootForIsland(subject, selected, grade, activeQuestProgress.effortPoints)
        : null,
    [selected, subject, grade, activeQuestProgress.effortPoints]
  );

  async function updateQuestProgress(next: IslandQuestProgress) {
    setQuestProgressMap(prev => ({ ...prev, [next.islandId]: next }));
    await saveIslandQuestProgress(next);
  }

  function selectCheckpoint(id: QuestCheckpointId) {
    const liveProf = adaptiveMap[subject] ?? adaptiveProfile;
    setAdaptivePlanProfile(liveProf);
    setActiveCheckpoint(id);
    setQuestionRound(r => r + 1);
    setMissionStep(0);
    setAnswer(null);
    setHint('');
    setWrongAttemptsOnStep(0);
    setStepSolved(false);
    setStepCorrectCount(0);
    setMissedTopicsThisRun([]);
    setCrateFailedSummary(null);
    setCrateRetryRound(0);
    setFailedCrateIds([]);
    setSeenQuestionIdsInQuest([]);
    setLockedRetryActivities(null);
    // Load persisted seen-question IDs so new quests avoid repeats, and check for cached/live daily Bedrock batch
    if (selected) {
      if (activeQuestProgress.completedCheckpoints.includes(id)) {
        // Replaying a completed checkpoint: clear its lock immediately & keep current seen IDs synchronously
        const nextLocked = { ...(activeQuestProgress.lockedCheckpointIds ?? {}) };
        delete nextLocked[id];
        void updateQuestProgress({
          ...activeQuestProgress,
          lockedCheckpointIds: nextLocked,
          updatedAt: new Date().toISOString(),
        });
      }
      setPersistedSeenIds(prev => {
        const next = new Set(prev);
        for (const qid of seenQuestionIdsInQuest) {
          next.delete(qid);
          next.add(qid);
        }
        return next;
      });
      void loadSeenQuestionIds(selected.id).then(ids => setPersistedSeenIds(prev => {
        const merged = new Set(ids);
        for (const qid of prev) {
          merged.delete(qid);
          merged.add(qid);
        }
        return merged;
      })).catch(() => undefined);
      if (subject === 'maths') {
        void fetchAndCacheDailyMathsBatch(selected.id)
          .then(items => { if (items.length > 0) setDailyBatchItems(items); })
          .catch(() => undefined);
      } else {
        setDailyBatchItems([]);
      }
    }
    setShortInput('');
    setActivityOverrides({});
    if (id === 'guardian-bridge') {
      setGuardianHits(0);
      setGuardianShieldUp(false);
      setGuardianShieldBroken(false);
      setGuardianCombo(0);
    }
    setCrateReady(id === 'final-crate' && activeQuestProgress.crateOpened);
  }

  function recordStepResultInDexie(nextStep: number, nextCorrect: number, nextCombo: number, shieldBrokenNow: boolean, missed: string[]) {
    if (!selected) return;
    void updateQuestProgress({
      ...activeQuestProgress,
      currentCheckpoint: activeCheckpoint,
      checkpointStep: nextStep,
      checkpointCorrect: nextCorrect,
      lockedCheckpointIds: {
        ...(activeQuestProgress.lockedCheckpointIds ?? {}),
        [activeCheckpoint]: activeActivities.map(a => a.id),
      },
      guardianCombo: nextCombo,
      guardianShieldBroken: shieldBrokenNow,
      crateMissedTopics: missed,
      updatedAt: new Date().toISOString(),
    });
  }

  function recordEffortAttempt(autoShowHint = false, customHint?: string) {
    if (!selected) return;
    const updated: IslandQuestProgress = {
      ...activeQuestProgress,
      effortPoints: activeQuestProgress.effortPoints + 1,
      retriesCount: activeQuestProgress.retriesCount + 1,
      updatedAt: new Date().toISOString(),
    };
    void updateQuestProgress(updated);
    if (customHint) {
      setHint(customHint);
    } else if (autoShowHint && activeActivityText) {
      setHint(activeActivityText.hint);
    }
  }

  const openCheckpoint = useCallback((island: Island, checkpointId: QuestCheckpointId) => {
    const existingQuest = questProgressMap[island.id];
    const resumeSameActive =
      existingQuest?.currentCheckpoint === checkpointId &&
      !existingQuest.completedCheckpoints.includes(checkpointId);
    const liveProf = adaptiveMap[subject] ?? adaptiveProfile;
    setAdaptivePlanProfile(liveProf);
    setSelected(island);
    setBoatIsland(island.id);
    setActivePlayIsland(island);
    setActiveCheckpoint(checkpointId);
    setActivityOverrides({});
    setMissionStep(resumeSameActive ? existingQuest.checkpointStep ?? 0 : 0);
    setAnswer(null);
    setHint('');
    setWrongAttemptsOnStep(0);
    setStepSolved(false);
    setStepCorrectCount(resumeSameActive ? existingQuest.checkpointCorrect ?? 0 : 0);
    setMissedTopicsThisRun(resumeSameActive ? existingQuest.crateMissedTopics ?? [] : []);
    setCrateFailedSummary(null);
    setCrateRetryRound(existingQuest?.lockedRetryIds?.length ? 1 : 0);
    setFailedCrateIds([]);
    setSeenQuestionIdsInQuest(existingQuest?.seenQuestionIds ?? []);
    setLockedRetryActivities(null);
    // Load persisted seen-question IDs only when starting fresh (step 0) so mid-checkpoint reloads
    // keep the exact same question order and show the same question.
    const resumingMidCp = Boolean(resumeSameActive && (existingQuest.checkpointStep ?? 0) > 0);
    if (resumingMidCp) {
      setPersistedSeenIds(new Set());
      setSeenIdsLoadedFor(island.id);
    } else {
      setSeenIdsLoadedFor(null);
      void loadSeenQuestionIds(island.id)
        .then(ids => {
          setPersistedSeenIds(ids);
          setSeenIdsLoadedFor(island.id);
        })
        .catch(() => {
          setSeenIdsLoadedFor(island.id);
        });
    }
    if (subject === 'maths') {
      void fetchAndCacheDailyMathsBatch(island.id)
        .then(items => { if (items.length > 0) setDailyBatchItems(items); })
        .catch(() => undefined);
    } else {
      setDailyBatchItems([]);
    }
    setShortInput('');
    if (checkpointId === 'guardian-bridge') {
      setGuardianHits(resumeSameActive ? existingQuest.checkpointCorrect ?? 0 : 0);
      setGuardianShieldUp(false);
      setGuardianShieldBroken(resumeSameActive ? Boolean(existingQuest.guardianShieldBroken) : false);
      setGuardianCombo(resumeSameActive ? existingQuest.guardianCombo ?? 0 : 0);
    }
    setCrateReady(checkpointId === 'final-crate' && Boolean(existingQuest?.crateOpened));
    setShowLesson(true);
  }, [questProgressMap, adaptiveMap, adaptiveProfile, subject]);

  const handleLockedGateHit = useCallback((_island: Island, checkpointId: QuestCheckpointId) => {
    const names: Record<QuestCheckpointId, string> = {
      'trail-gate': 'Trail Gate',
      'puzzle-ruins': 'Puzzle Ruins',
      'guardian-bridge': 'Guardian Bridge',
      'final-crate': 'Treasure Crate',
    };
    setToast(
      language === 'sw'
        ? `Kamilisha ${names[checkpointId]} ili kufungua lango hili!`
        : `Complete ${names[checkpointId]} to open this gate!`
    );
  }, []);

  function recordAdaptiveDecisionOnce(params: {
    correct: boolean;
    attemptsUsed: number;
    activity: QuestActivityItem;
  }) {
    if (!selected) return;
    const { correct, attemptsUsed, activity } = params;
    const attemptId = activeQuestProgress.questAttemptId || `att-${subject}-${selected.id}-1`;
    const recordKey = makeAdaptiveRecordKey(attemptId, activeCheckpoint, activity.id);

    if (adaptiveInFlightKeysRef.current.has(recordKey)) return;
    adaptiveInFlightKeysRef.current.add(recordKey);

    const currentProf = adaptiveMap[subject] ?? adaptiveProfile;
    const prevTier = currentProf.tier;
    const difficulty =
      activity.difficulty ??
      ({ 'trail-gate': 1, 'puzzle-ruins': 2, 'guardian-bridge': 3, 'final-crate': 4 }[activeCheckpoint]);

    // Check local profile first for instant synchronous UI update (before Next is clicked)
    const { profile: updatedAdaptive, tierChanged, duplicate } = applyAdaptiveOutcome(currentProf, {
      correct,
      attemptsUsed,
      difficulty,
      objectiveId: activity.objectiveId,
      topic: activity.topic,
      kind: activity.kind,
      recordKey,
    });

    if (duplicate) return;

    setAdaptiveProfile(updatedAdaptive);
    setAdaptiveMap(prev => ({ ...prev, [subject]: updatedAdaptive }));

    // Replace ALL remaining unanswered questions when tier changes (drop OR promotion).
    // Keep every replacement strictly inside the same gate and activity type on ALL islands.
    const remainingCount = baseActiveActivities.length - (missionStep + 1);
    if (tierChanged && remainingCount > 0) {
      const answeredIds = activeActivities.slice(0, missionStep + 1).map(a => a.id);
      const remainingSlotKinds = baseActiveActivities.slice(missionStep + 1).map(a => a.kind);
      const swap = selectRemainingTierActivities({
        islandId: selected.id,
        tierPools: questPack?.tierPools,
        targetTier: updatedAdaptive.tier,
        objectiveId: activity.objectiveId,
        count: remainingCount,
        excludeIds: answeredIds,
        checkpointId: activeCheckpoint,
        slotKinds: remainingSlotKinds,
      });
      if (swap.adapted && swap.activities.length > 0) {
        setActivityOverrides(prev => {
          const next = { ...prev };
          swap.activities.forEach((item, offset) => {
            next[missionStep + 1 + offset] = shuffleActivityOptions(
              { ...item, checkpointId: activeCheckpoint },
              crateRetryRound + questionRound + missionStep + offset + 1
            );
          });
          return next;
        });
      }
    }

    if (updatedAdaptive.tier !== prevTier) {
      setToast(
        updatedAdaptive.tier === 'challenge'
          ? language === 'sw'
            ? 'Hongera! Umefungua Kiwango cha Juu!'
            : 'Level up! You moved up to Challenge Tier!'
          : updatedAdaptive.tier === 'gentle'
            ? language === 'sw'
              ? 'Tumerahisisha swali linalofuata kwa mwongozo zaidi.'
              : 'Switched to Guided Tier — next question includes extra support.'
            : language === 'sw'
              ? `Kiwango kimebadilika: ${getAdaptiveBadgeLabel(updatedAdaptive.tier, true)}`
              : `Pace adjusted to ${getAdaptiveBadgeLabel(updatedAdaptive.tier, false)}`
      );
    }

    // Persist once-only key and adaptive profile atomically in Dexie
    void (async () => {
      const claimed = await claimAdaptiveRecordKey(recordKey, subject, attemptId);
      if (claimed) {
        await saveAdaptiveProfile(updatedAdaptive);
      }
    })();
  }

  useEffect(() => {
    const runHintSync = () => {
      void syncImprovedOfflineHints(grade);
    };
    runHintSync();
    window.addEventListener('online', runHintSync);
    return () => window.removeEventListener('online', runHintSync);
  }, [grade]);

  function handleActivityMistake(activity: QuestActivityItem, nextWrongCount: number, customHint?: string) {
    setGuardianCombo(0);
    setSeenQuestionIdsInQuest(prev => (prev.includes(activity.id) ? prev : [...prev, activity.id]));
    if (selected) {
      void markQuestionSeen(selected.id, adaptivePlanProfile.tier, activity.id);
      const lastMisconception =
        answer !== null ? activity.wrongOptionFeedback?.[answer]?.misconceptionId : undefined;
      recordHintSignal({
        questionId: activity.id,
        islandId: selected.id,
        topic: activity.topic,
        topicSw: activity.topicSw,
        prompt: getActivityText(activity, language).prompt,
        kind: activity.kind,
        reason: 'wrong-answer',
        misconceptionId: lastMisconception,
      });
    }
    if (nextWrongCount === 1) {
      recordEffortAttempt(true, customHint);
      return;
    }
    // 2 wrong tries on one activity: IMMEDIATELY drop to Guided, record once, swap next question, show extra support!
    const topicName = getActivityText(activity, language).topic;
    const nextMissed = missedTopicsThisRun.includes(topicName)
      ? missedTopicsThisRun
      : [...missedTopicsThisRun, topicName];
    setMissedTopicsThisRun(nextMissed);
    setHint(customHint ?? getActivityText(activity, language).hint);
    recordEffortAttempt(false);
    recordStepResultInDexie(missionStep, stepCorrectCount, 0, guardianShieldBroken, nextMissed);
    recordAdaptiveDecisionOnce({
      correct: false,
      attemptsUsed: nextWrongCount,
      activity,
    });
  }

  function markCurrentActivityCorrect() {
    if (stepSolved || !activeActivity) return;
    setStepSolved(true);
    setSeenQuestionIdsInQuest(prev => (prev.includes(activeActivity.id) ? prev : [...prev, activeActivity.id]));
    if (selected) {
      void markQuestionSeen(selected.id, adaptivePlanProfile.tier, activeActivity.id);
    }
    const attemptsUsed = wrongAttemptsOnStep + 1;
    setWrongAttemptsOnStep(0);
    recordAdaptiveDecisionOnce({
      correct: true,
      attemptsUsed,
      activity: activeActivity,
    });
    const nextCorrect = stepCorrectCount + 1;
    setStepCorrectCount(nextCorrect);

    let nextCombo = guardianCombo;
    let shieldBrokenNow = guardianShieldBroken;
    if (activeCheckpoint === 'guardian-bridge') {
      nextCombo = guardianCombo + 1;
      setGuardianCombo(nextCombo);
      const shieldTriggerHit = Math.max(1, Math.floor(activeActivities.length / 2));
      const nextHits = Math.min(activeActivities.length, guardianHits + 1);
      setGuardianHits(nextHits);

      if (guardianShieldUp && !guardianShieldBroken) {
        shieldBrokenNow = true;
        setGuardianShieldBroken(true);
        setGuardianShieldUp(false);
        setToast(
          language === 'sw'
            ? 'Ngao imevunjika! Umempiga mlinzi!'
            : 'Shield broken! Direct hit!'
        );
      } else if (nextHits === shieldTriggerHit && !guardianShieldBroken) {
        setGuardianShieldUp(true);
        setToast(
          language === 'sw'
            ? 'Mlinzi ameinua ngao! Jibu sahihi lijalo litaivunja!'
            : 'Guardian raised a shield! Next right answer breaks it!'
        );
      }
    }

    recordStepResultInDexie(missionStep, nextCorrect, nextCombo, shieldBrokenNow, missedTopicsThisRun);
  }

  function handleSelectOption(i: number) {
    if (!activeActivity || stepSolved || wrongAttemptsOnStep >= 2) return;
    setAnswer(i);
    setSeenQuestionIdsInQuest(prev => (prev.includes(activeActivity.id) ? prev : [...prev, activeActivity.id]));
    if (selected) {
      void markQuestionSeen(selected.id, adaptivePlanProfile.tier, activeActivity.id);
    }
    if (i === activeActivity.correctAnswer) {
      markCurrentActivityCorrect();
    } else {
      const nextWrong = wrongAttemptsOnStep + 1;
      setWrongAttemptsOnStep(nextWrong);
      const misconceptionFb = activeActivity.wrongOptionFeedback?.[i];
      const specificHint = misconceptionFb
        ? language === 'sw'
          ? misconceptionFb.explanationSw
          : misconceptionFb.explanation
        : undefined;
      if (specificHint) {
        setHint(specificHint);
      }
      handleActivityMistake(activeActivity, nextWrong, specificHint);
    }
  }

  function handleCheckShortProblem() {
    if (!activeActivity || stepSolved || wrongAttemptsOnStep >= 2) return;
    const val = shortInput;
    const accepted = activeActivity.acceptedAnswers ?? [];
    if (matchesExactShortAnswer(val, accepted)) {
      setAnswer(activeActivity.correctAnswer ?? 0);
      markCurrentActivityCorrect();
    } else {
      const nextWrong = wrongAttemptsOnStep + 1;
      setWrongAttemptsOnStep(nextWrong);
      handleActivityMistake(activeActivity, nextWrong);
    }
  }

  const playerName = userProfile?.displayName || 'Explorer';
  const playerAvatar = userProfile?.avatar || '🧑🏽‍🎓';

  async function handleSaveRegistration(details: {
    displayName: string;
    email?: string;
    cloudLinked?: boolean;
    grade: number;
    preferredLanguage: Language;
    avatar: string;
    schoolOrTown?: string;
  }) {
    const saved = await saveUserProfile(details);
    setUserProfile(saved);
    setGrade(saved.grade);
    setLanguage(saved.preferredLanguage);
    setShowRegistration(false);
    setToast(
      saved.preferredLanguage === 'sw'
        ? `Karibu, ${saved.displayName}! Safari yako iko tayari.`
        : `Welcome aboard, ${saved.displayName}! Your adventure is ready.`
    );
  }

  async function handleCloudSynced() {
    setIsCloudSignedIn(true);
    const res = await syncPendingProgress();
    await refreshStats();
    if (res.profile) {
      setUserProfile(res.profile);
      setGrade(res.profile.grade);
      setLanguage(res.profile.preferredLanguage);
    }
    setShowRegistration(false);
    setToast(res.message);
  }

  const kitoTutorContext = useMemo<KitoTutorContext>(
    () => {
      const currentAct = showLesson && activeActivity && activeActivityText
        ? {
          id: activeActivity.id,
          kind: activeActivity.kind,
          topic: activeActivity.topic,
          topicSw: activeActivity.topicSw,
          prompt: activeActivityText.prompt,
          options: activeActivityText.options,
          correctAnswer: activeActivity.correctAnswer,
          hint: activeActivityText.hint,
          explanation: activeActivityText.explanation,
          orderSteps: activeActivityText.orderSteps,
          matchPairs: activeActivity.matchPairs?.map(p => ({
            left: language === 'sw' ? p.leftSw : p.left,
            right: language === 'sw' ? p.rightSw : p.right,
          })),
          acceptedAnswers: activeActivity.acceptedAnswers,
          wrongOptionFeedback: activeActivity.wrongOptionFeedback,
          wrongAttemptsOnStep,
          lastWrongOptionIndex:
            answer !== null &&
              typeof activeActivity.correctAnswer === 'number' &&
              answer !== activeActivity.correctAnswer
              ? answer
              : null,
        }
        : null;

      return {
        subjectId: subject,
        subjectName: language === 'sw' ? currentSubject.sw : currentSubject.name,
        island: showLesson && selected ? selected : activePlayIsland,
        grade,
        language,
        playMode: showLesson ? 'lesson' : playMode,
        activeQuestion: currentAct
          ? {
            questionId: currentAct.id,
            grade,
            subject,
            islandId: (selected ?? activePlayIsland).id,
            objectiveId: activeActivity?.objectiveId ?? '',
            learningObjective: selectedLesson?.objective ?? currentAct.topic,
            topic: currentAct.topic,
            difficulty: (activeActivity?.difficulty ?? 1) as 1 | 2 | 3 | 4,
            difficultyLabel:
              adaptiveProfile.tier === 'gentle'
                ? 'Recall'
                : adaptiveProfile.tier === 'challenge'
                  ? 'Application'
                  : 'Understanding',
            questionText: currentAct.prompt,
            options: currentAct.options ?? [],
            correctAnswer: currentAct.correctAnswer ?? 0,
            hint: currentAct.hint,
            hintSw: activeActivity?.hintSw,
            explanation: currentAct.explanation,
            explanationSw: activeActivity?.explanationSw,
            misconceptionTag: activeActivity?.topic ?? '',
            masteryClassification:
              activeCheckpoint === 'final-crate'
                ? 'synthesis'
                : activeCheckpoint === 'guardian-bridge'
                  ? 'applied'
                  : activeCheckpoint === 'puzzle-ruins'
                    ? 'conceptual'
                    : 'foundational',
          }
          : showLesson
            ? activeCurriculumQuestion
            : null,
        activeActivity: currentAct,
        lessonObjective: selectedLesson?.objective,
        vocabulary: selectedLesson?.vocabulary,
        playerName,
      };
    },
    [
      subject,
      language,
      currentSubject,
      showLesson,
      selected,
      activePlayIsland,
      grade,
      playMode,
      activeActivity,
      activeActivityText,
      activeCurriculumQuestion,
      adaptiveProfile.tier,
      wrongAttemptsOnStep,
      answer,
      selectedLesson,
      playerName,
    ]
  );

  async function refreshWithAIQuestions() {
    if (!selected || isGeneratingQuestions) return;
    setIsGeneratingQuestions(true);
    try {
      const batch = await generateAIQuestionsForIsland({
        subjectId: subject,
        islandId: selected.id,
        grade,
        language,
        count: 4,
        excludeTexts: missionQuestionList.map(q => q.questionText),
      });
      setAiQuestions(batch.questions);
      setQuestionSource(batch.source);
      setMissionStep(0);
      setStepCorrectCount(0);
      setWrongAttemptsOnStep(0);
      setStepSolved(false);
      setMissedTopicsThisRun([]);
      setActivityOverrides({});
      setShortInput('');
      setAnswer(null);
      setHint('');
      setToast(
        batch.source === 'ai-live'
          ? language === 'sw'
            ? 'Maswali mapya ya AI yako tayari!'
            : 'Fresh AI questions ready! Answers shuffled.'
          : language === 'sw'
            ? 'Maswali mapya yako tayari!'
            : 'New randomized questions ready! Answers shuffled.'
      );
    } finally {
      setIsGeneratingQuestions(false);
    }
  }

  async function completeMission() {
    if (!selected || !activeActivity) return;
    const canAdvance = stepSolved || wrongAttemptsOnStep >= 2;
    if (!canAdvance) return;

    const total = Math.max(1, activeActivities.length);
    if (missionStep < total - 1) {
      const nextStep = missionStep + 1;
      setMissionStep(nextStep);
      setAnswer(null);
      setHint('');
      setWrongAttemptsOnStep(0);
      setStepSolved(false);
      setShortInput('');
      recordStepResultInDexie(nextStep, stepCorrectCount, guardianCombo, guardianShieldBroken, missedTopicsThisRun);
      return;
    }

    // Treasure Crate requires 4/5 correct to open!
    if (activeCheckpoint === 'final-crate' && stepCorrectCount < Math.min(4, total)) {
      const failedIds = activeActivities.map(a => a.id);
      setFailedCrateIds(failedIds);
      setSeenQuestionIdsInQuest(prev => [...new Set([...prev, ...failedIds])]);
      setCrateFailedSummary(
        missedTopicsThisRun.length > 0
          ? missedTopicsThisRun
          : activeActivities.map(a => getActivityText(a, language).topic).slice(0, 2)
      );
      setToast(
        language === 'sw'
          ? `Umepata ${stepCorrectCount}/${total}. Pitia vidokezo na ujaribu tena!`
          : `You got ${stepCorrectCount}/${total}. Review the tips and retry for the key!`
      );
      return;
    }

    const completedSet = new Set(activeQuestProgress.completedCheckpoints);
    completedSet.add(activeCheckpoint);
    const nextCp = getNextCheckpoint(activeCheckpoint);

    if (nextCp) {
      const nextLocked = { ...(activeQuestProgress.lockedCheckpointIds ?? {}) };
      delete nextLocked[activeCheckpoint];
      const updated: IslandQuestProgress = {
        ...activeQuestProgress,
        completedCheckpoints: [...completedSet],
        currentCheckpoint: nextCp,
        checkpointStep: 0,
        checkpointCorrect: 0,
        lockedCheckpointIds: nextLocked,
        guardianShieldBroken: false,
        guardianCombo: 0,
        updatedAt: new Date().toISOString(),
      };
      await updateQuestProgress(updated);
      if (selected) {
        for (const a of activeActivities) {
          void markQuestionSeen(selected.id, adaptivePlanProfile.tier, a.id);
        }
      }
      setPersistedSeenIds(prev => {
        const next = new Set(prev);
        for (const a of activeActivities) {
          next.delete(a.id);
          next.add(a.id);
        }
        return next;
      });
      setActiveCheckpoint(nextCp);
      setActivityOverrides({});
      setAdaptivePlanProfile(adaptiveMap[subject] ?? adaptiveProfile);
      setMissionStep(0);
      setAnswer(null);
      setHint('');
      setWrongAttemptsOnStep(0);
      setStepSolved(false);
      setStepCorrectCount(0);
      setMissedTopicsThisRun([]);
      setShortInput('');
      setGuardianHits(0);
      setGuardianShieldUp(false);
      setGuardianShieldBroken(false);
      setGuardianCombo(0);
      setCrateReady(false);
      setToast(
        language === 'sw'
          ? 'Kituo kimekamilika! Kituo kifuatacho kimefunguka.'
          : `Checkpoint cleared! Next stop unlocked.`
      );
      return;
    }

    // Final checkpoint passed (4/5 or better) -> reveal the Treasure Crate!
    await updateQuestProgress({
      ...activeQuestProgress,
      completedCheckpoints: [...completedSet],
      currentCheckpoint: 'final-crate',
      checkpointStep: 0,
      crateMissedTopics: [],
      updatedAt: new Date().toISOString(),
    });
    setCrateFailedSummary(null);
    setCrateReady(true);
    setToast(`You earned the key to ${selected.name}'s Treasure Crate!`);
  }

  async function handleOpenFinalCrate() {
    if (!selected || !activeCrateLoot) return;
    if (!activeQuestProgress.crateOpened) {
      const eventId = crypto.randomUUID();
      await saveProgress({
        eventId,
        subjectId: subject,
        islandId: selected.id,
        lessonId: selected.id,
        xpEarned: activeCrateLoot.xp,
        score: 100,
        completedAt: new Date().toISOString(),
      });
      const nextInv: PlayerInventoryState = {
        ...inventory,
        gems: inventory.gems + activeCrateLoot.gems,
        earnedBadges: [...new Set([...inventory.earnedBadges, activeCrateLoot.badgeName])],
      };
      setInventory(nextInv);
      await saveInventory(nextInv);
      setCompletedIds(prev => [...new Set([...prev, selected.id])]);
      setUnlockedFightIds(prev => [...new Set([...prev, selected.id])]);
      await refreshStats();

      await updateQuestProgress({
        ...activeQuestProgress,
        completedCheckpoints: ['trail-gate', 'puzzle-ruins', 'guardian-bridge', 'final-crate'],
        currentCheckpoint: 'final-crate',
        crateOpened: true,
        rewardClaimedAt: new Date().toISOString(),
        rewardBadge: activeCrateLoot.badgeName,
        updatedAt: new Date().toISOString(),
      });
      setToast(`Treasure opened! +${activeCrateLoot.xp} XP, +${activeCrateLoot.gems} Gems & ${activeCrateLoot.badgeName}!`);
      speak(`Treasure unlocked, ${playerName}! You earned ${activeCrateLoot.xp} XP and ${activeCrateLoot.gems} gems!`);
    }
  }

  async function syncNow() {
    if (!isOnline) {
      setCloudMessage('You are offline. Your progress is safely stored on this device.');
      return;
    }
    try {
      const result = await syncPendingProgress();
      setCloudMessage(result.message);
      await refreshStats();
    } catch {
      setCloudMessage('Cloud sync is not configured yet. Local progress is still safe.');
    }
  }

  const subjectCompletedIds = useMemo(
    () => [...new Set([...(stats.bySubject[subject] ?? []), ...completedIds])],
    [stats.bySubject, subject, completedIds]
  );

  const allUnlockedFightIds = useMemo(
    () => [...new Set([...subjectCompletedIds, ...unlockedFightIds])],
    [subjectCompletedIds, unlockedFightIds]
  );

  const questCompletedByIsland = useMemo(() => {
    const map: Record<string, QuestCheckpointId[]> = {};
    for (const [id, rec] of Object.entries(questProgressMap)) {
      map[id] = rec.completedCheckpoints ?? [];
    }
    return map;
  }, [questProgressMap]);

  const comebackInfo = useMemo(() => hasComebackTreasure(questProgressMap), [questProgressMap]);

  const worldData = useMemo(() => ({
    subject,
    islands,
    xp: stats.xp,
    grade,
    language,
    completedIds: subjectCompletedIds,
    unlockedFightIds: allUnlockedFightIds,
    questCompletedByIsland,
    boatIsland,
    inventory: {
      ...inventory,
      gems: inventory.gems + bonusGems,
    },
    masteryRecords,
    onIslandSelected: openIsland,
    onCheckpointReached: openCheckpoint,
    onLockedGateHit: handleLockedGateHit,
    onModeChange: handleModeChange,
    onSailIslandChange: handleSailIslandChange,
    onNearInteractable: handleNearInteractable,
    onCollectibleChange: handleCollectibleChange,
    onPositionUpdate: handlePositionUpdate,
    onBattleStateChange: handleBattleStateChange,
    onBattleCompleted: handleBattleCompleted,
    onSpeak: speak,
  }), [subject, islands, stats.xp, grade, language, subjectCompletedIds, allUnlockedFightIds, questCompletedByIsland, boatIsland, inventory, bonusGems, masteryRecords, openIsland, openCheckpoint, handleLockedGateHit, handleModeChange, handleSailIslandChange, handleNearInteractable, handleCollectibleChange, handlePositionUpdate, handleBattleStateChange, handleBattleCompleted]);

  const playerLevel = computeLevelFromXp(stats.xp);
  const totalGems = inventory.gems;
  const totalStarsEarned = useMemo(
    () => inventory.stars + Object.values(stats.bySubject).reduce((sum, ids) => sum + ids.length * 3, 0),
    [inventory.stars, stats.bySubject]
  );

  return (
    <>
      {screen === 'welcome' ? (
        <main className="landing-shell" onClick={() => langMenuOpen && setLangMenuOpen(false)}>
          <img className="landing-bg" src={landingBg} alt="" aria-hidden="true" />
          <div className="landing-vignette" aria-hidden="true" />

          <div className="landing-stage">
            <header className="landing-topbar">
              <LearnQuestCrest tagline={t.tagline} />

              <div className="landing-actions">
                <button type="button" className="glass-pill theme-music-toggle" onClick={() => void toggleThemeSong()} aria-pressed={themePlaying} aria-label={themePlaying ? 'Pause theme music' : 'Play theme music'} title={themePlaying ? 'Pause theme music' : 'Play theme music'}>
                  {themePlaying ? <VolumeX size={18} /> : <Music2 size={18} />}
                  <span>{themePlaying ? 'Music on' : 'Theme music'}</span>
                </button>
                <div className="lang-dropdown-wrap" onClick={e => e.stopPropagation()}>
                  <button
                    type="button"
                    className="glass-pill"
                    onClick={() => setLangMenuOpen(v => !v)}
                    aria-expanded={langMenuOpen}
                    aria-label="Choose language"
                  >
                    <Globe size={18} />
                    <span>{language === 'en' ? 'English' : 'Kiswahili'}</span>
                    <ChevronDown size={16} />
                  </button>
                  {langMenuOpen && (
                    <div className="lang-dropdown" role="menu">
                      <button type="button" className={language === 'en' ? 'active' : ''} onClick={() => { setLanguage('en'); setLangMenuOpen(false); }}>
                        English {language === 'en' && <Check size={14} />}
                      </button>
                      <button type="button" className={language === 'sw' ? 'active' : ''} onClick={() => { setLanguage('sw'); setLangMenuOpen(false); }}>
                        Kiswahili {language === 'sw' && <Check size={14} />}
                      </button>
                    </div>
                  )}
                </div>

                <button type="button" className="glass-pill" onClick={() => setShowCloudAuth(true)}>
                  <span className="signin-avatar"><User size={15} /></span>
                  <span>{t.signIn}</span>
                </button>
                <button
                  type="button"
                  className="game-fullscreen-button"
                  onClick={() => void toggleGameFullscreen()}
                  aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen and landscape'}
                  title={isFullscreen ? 'Exit full screen' : 'Full screen and landscape'}
                >
                  {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
                </button>
              </div>
            </header>

            <div className="landing-main">
              <div className="kito-zone">
                <div className="kito-bubble-card">
                  <div className="kito-bubble-text">
                    <strong>{t.kitoGreetingTitle}</strong>
                    <span>{t.kitoGreetingBody}</span>
                  </div>
                  <button
                    type="button"
                    className="kito-speak-btn"
                    onClick={() => speak(`${t.kitoGreetingTitle} ${t.kitoGreetingBody}`)}
                    aria-label="Listen to Kito"
                    title="Listen to Kito"
                  >
                    <Volume2 size={20} />
                  </button>
                </div>
              </div>

              <section className="landing-hero">
                <h1 className="landing-headline">
                  <span>{t.heroLine1}</span>
                  <span>{t.heroLine2}</span>
                  <span>{t.heroLine3}</span>
                </h1>

                <svg className="hero-swoosh" viewBox="0 0 540 34" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="heroSwooshGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#ffae19" stopOpacity="0" />
                      <stop offset="22%" stopColor="#ffd84d" />
                      <stop offset="55%" stopColor="#fff7b8" />
                      <stop offset="85%" stopColor="#ffaa18" />
                      <stop offset="100%" stopColor="#ff9100" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M10 22 C 150 4, 370 5, 530 16 C 365 18, 155 18, 10 22 Z" fill="url(#heroSwooshGrad)" />
                </svg>

                <p className="landing-subhead">
                  {t.heroSubPrefix} <strong>{t.heroSubGrades}</strong> {t.heroSubMid} <strong>{t.heroSubSubjects}</strong> {t.heroSubEnd}
                </p>

                <button
                  type="button"
                  className="adventure-cta"
                  onClick={() => {
                    if (isPhoneLayout && !userExitedFullscreenRef.current) {
                      void enterGameFullscreen();
                    }
                    setScreen('subjects');
                  }}
                >
                  <span className="cta-compass" aria-hidden="true">
                    <svg viewBox="0 0 80 80" width="66" height="66">
                      <defs>
                        <linearGradient id="ctaRing" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ffe88a" />
                          <stop offset="100%" stopColor="#b85a0b" />
                        </linearGradient>
                      </defs>
                      <circle cx="40" cy="40" r="37" fill="#5e2d0c" stroke="url(#ctaRing)" strokeWidth="4" />
                      <circle cx="40" cy="40" r="29" fill="#0d7fa8" stroke="#ffd86e" strokeWidth="2.5" />
                      <polygon points="40,12 45,35 68,40 45,45 40,68 35,45 12,40 35,35" fill="#fff0a6" stroke="#6c3913" strokeWidth="1.8" />
                      <polygon points="40,21 44,36 59,40 44,44 40,59 36,44 21,40 36,36" fill="#ff9e24" />
                      <circle cx="40" cy="40" r="5" fill="#fff9df" stroke="#6c3913" strokeWidth="1.8" />
                    </svg>
                  </span>
                  <span className="cta-label">
                    <span>{t.startCtaTop}</span>
                    <span>{t.startCtaBottom}</span>
                  </span>
                  <span className="cta-arrow" aria-hidden="true">
                    <ChevronRight size={30} strokeWidth={3.2} />
                  </span>
                </button>
              </section>
            </div>

            <footer className="landing-footer">
              <button
                type="button"
                className="wood-sign amplify-sign"
                onClick={() => setShowCloudAuth(true)}
                title="AWS Amplify Cloud Sync"
              >
                <span className="amplify-leaf"><Sprout size={22} /></span>
                <span className="amplify-copy">
                  <small>{t.poweredBy}</small>
                  <strong>AWS Amplify</strong>
                  <svg className="amplify-smile" viewBox="0 0 110 14" fill="none" aria-hidden="true">
                    <path d="M6 3 Q 55 14 102 3" stroke="#ffb830" strokeWidth="3" strokeLinecap="round" />
                    <path d="M96 1 L 104 3 L 99 9" stroke="#ffb830" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>

              <div className="feature-plaques">
                <button
                  type="button"
                  className="wood-plaque"
                  onClick={() => setToast(isOnline ? 'Ready offline too — all lessons work without internet.' : 'Playing offline — your progress saves safely on this device.')}
                >
                  <span className="plaque-icon icon-wifi"><Wifi size={28} strokeWidth={2.7} /></span>
                  <span className="plaque-title">{t.featOffline}</span>
                </button>
                <button
                  type="button"
                  className="wood-plaque"
                  onClick={() => setToast(`You have ${stats.xp} Knowledge XP and ${Math.floor(stats.xp / 10)} Gems!`)}
                >
                  <span className="plaque-icon icon-trophy"><Trophy size={27} strokeWidth={2.4} /></span>
                  <span className="plaque-title">{t.featRewards}</span>
                </button>
                <button
                  type="button"
                  className="wood-plaque"
                  onClick={() => setShowCloudAuth(true)}
                >
                  <span className="plaque-icon icon-chart"><BarChart3 size={27} strokeWidth={2.7} /></span>
                  <span className="plaque-title">{t.featProgress}</span>
                </button>
                <button
                  type="button"
                  className="wood-plaque"
                  onClick={() => setScreen('subjects')}
                >
                  <span className="plaque-icon icon-star"><Star size={28} fill="#ffd447" stroke="#b96d08" strokeWidth={2} /></span>
                  <span className="plaque-title">{t.featIslands}</span>
                </button>
              </div>

              <div className="wood-sign motto-sign" aria-label={t.bottomMotto}>
                <span>{t.bottomMotto}</span>
              </div>
            </footer>
          </div>
        </main>
      ) : screen === 'subjects' ? (
        <main className="subjects-shell" onClick={() => settingsMenuOpen && setSettingsMenuOpen(false)}>
          <img className="subjects-bg" src={subjectsBg} alt="" aria-hidden="true" />
          <div className="subjects-vignette" aria-hidden="true" />

          <div className="subjects-stage">
            <header className="subjects-topbar">
              <LearnQuestCrest tagline={t.tagline} onClick={() => setScreen('welcome')} />

              <div className="subjects-kito-area">
                <div className="subjects-speech-bubble">
                  <div className="subjects-speech-text">
                    <strong>{t.greatExplorer}</strong>
                    <span>{t.chooseWorldPrompt}</span>
                  </div>
                  <button
                    type="button"
                    className="kito-speak-btn"
                    onClick={() => speak(`${t.greatExplorer} ${t.chooseWorldPrompt}`)}
                    aria-label="Listen to Kito"
                  >
                    <Volume2 size={18} />
                  </button>
                </div>

                <div className="wood-grade-bar" role="group" aria-label="Grade selection">
                  {[7, 8, 9].map(g => (
                    <button
                      key={g}
                      type="button"
                      className={`wood-grade-pill ${grade === g ? 'active' : ''}`}
                      onClick={() => {
                        if (g > 7) {
                          setToast(
                            language === 'sw'
                              ? `Maudhui ya ${t.gradeWord} ${g}: Kipengele kinakuja hivi karibuni!`
                              : `${t.gradeWord} ${g} content: Feature coming soon!`
                          );
                          return;
                        }
                        setGrade(g);
                        setToast(language === 'sw' ? `${t.gradeWord} ${g} limechaguliwa!` : `${t.gradeWord} ${g} selected!`);
                      }}
                    >
                      {g > 7 && <Lock size={14} className="grade-lock-icon" />}
                      <span>{t.gradeWord} {g}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="subjects-hud">
                <button type="button" className="settings-gear-btn theme-music-game-toggle" onClick={() => void toggleThemeSong()} aria-pressed={themePlaying} aria-label={themePlaying ? 'Pause theme music' : 'Play theme music'} title={themePlaying ? 'Pause theme music' : 'Play theme music'}>
                  {themePlaying ? <VolumeX size={20} /> : <Music2 size={20} />}
                </button>
                <button type="button" className="profile-hud-pill" onClick={() => setShowRegistration(true)} title="Edit Explorer Profile">
                  <span className="hud-avatar-ring" aria-hidden="true">{playerAvatar}</span>
                  <span className="hud-name">{playerName}</span>
                  <span className="hud-stat">
                    <Star size={17} fill="#ffd543" stroke="#b56706" strokeWidth={2} />
                    <b>{stats.xp} XP</b>
                  </span>
                  <span className="hud-stat">
                    <Gem size={17} fill="#be6bff" stroke="#5b1c99" strokeWidth={2} />
                    <b>{Math.floor(stats.xp / 10)}</b>
                  </span>
                </button>

                <div className="settings-wrap" onClick={e => e.stopPropagation()}>
                  <button
                    type="button"
                    className="settings-gear-btn"
                    onClick={() => setSettingsMenuOpen(v => !v)}
                    aria-label="Settings"
                    aria-expanded={settingsMenuOpen}
                  >
                    <Settings size={21} />
                  </button>
                  {settingsMenuOpen && (
                    <div className="lang-dropdown" role="menu">
                      <button type="button" onClick={() => { setShowRegistration(true); setSettingsMenuOpen(false); }}>
                        <span>{language === 'sw' ? 'Wasifu Wangu' : 'Edit Profile'}</span>
                        <User size={14} />
                      </button>
                      <button type="button" onClick={() => { setLanguage(language === 'en' ? 'sw' : 'en'); setSettingsMenuOpen(false); }}>
                        <span>{language === 'en' ? 'Kiswahili' : 'English'}</span>
                        <Languages size={14} />
                      </button>
                      <button type="button" onClick={() => { setShowCloudAuth(true); setSettingsMenuOpen(false); }}>
                        <span>{t.cloudSyncLabel}</span>
                        <Cloud size={14} />
                      </button>
                      <button type="button" onClick={() => { setScreen('welcome'); setSettingsMenuOpen(false); }}>
                        <span>{t.homeLabel}</span>
                        <ArrowLeft size={14} />
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="game-fullscreen-button"
                  onClick={() => void toggleGameFullscreen()}
                  aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen and landscape'}
                  title={isFullscreen ? 'Exit full screen' : 'Full screen and landscape'}
                >
                  {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
                </button>
              </div>
            </header>

            <SubjectFlashDeck
              items={subjects}
              selectedSubject={subject}
              language={language}
              artworkMap={subjectArtwork}
              fallbackImage={islandScience}
              completedBySubject={stats.bySubject}
              isAvailable={isSubjectAvailable}
              exploreLabel={t.exploreBtn}
              comingSoonLabel={t.comingSoon}
              onSelect={chooseSubject}
            />

            <footer className="subjects-footer">
              <div className="wood-progress-plaque">
                <div className="progress-trophy-badge" aria-hidden="true">
                  <Trophy size={29} fill="#ffd54b" stroke="#9e5308" strokeWidth={2} />
                </div>
                <div className="progress-plaque-info">
                  <div className="progress-plaque-text">
                    <strong>{t.yourProgress}</strong>
                    <span>{stats.xp} / 480 XP</span>
                  </div>
                  <div className="wood-progress-track">
                    <i style={{ width: `${Math.min(100, Math.round((stats.xp / 480) * 100))}%` }} />
                  </div>
                </div>
              </div>

              <div className="wood-center-banner">
                <span className="banner-compass" aria-hidden="true">
                  <svg viewBox="0 0 80 80" width="44" height="44">
                    <circle cx="40" cy="40" r="35" fill="#5e2d0c" stroke="#f7c85c" strokeWidth="4" />
                    <circle cx="40" cy="40" r="27" fill="#0d7fa8" stroke="#ffe188" strokeWidth="2" />
                    <polygon points="40,12 45,35 68,40 45,45 40,68 35,45 12,40 35,35" fill="#fff0a6" stroke="#6c3913" strokeWidth="1.8" />
                    <polygon points="40,21 44,36 59,40 44,44 40,59 36,44 21,40 36,36" fill="#ff9e24" />
                    <circle cx="40" cy="40" r="4.5" fill="#fff9df" stroke="#6c3913" strokeWidth="1.6" />
                  </svg>
                </span>
                <span>{t.chooseSubjectContinue}</span>
              </div>

              <button type="button" className="back-to-map-btn" onClick={() => setScreen('map')}>
                <ArrowLeft size={18} strokeWidth={3} />
                <span>{t.backToMap}</span>
              </button>
            </footer>
          </div>
        </main>
      ) : (
        <main className="game-world-shell" onClick={() => settingsMenuOpen && setSettingsMenuOpen(false)}>
          <PhaserCanvas
            mode="map"
            className="game-world-canvas"
            world={worldData}
            controlInput={controlInput}
            actionSignal={actionSignal}
            flyToSignal={flyToSignal}
          />

          {!inBattle && <div className="game-hud-overlay">
            <header className="game-hud-top">
              <div className="hud-left-col">
                <div className="hud-left-bar">
                  <button type="button" className="overview-profile-card" onClick={() => setShowRegistration(true)} title="Edit Explorer Profile">
                    <span className="hud-avatar-ring" aria-hidden="true">{playerAvatar}</span>
                    <div className="overview-profile-meta">
                      <div className="overview-profile-row">
                        <strong>{playerName}</strong>
                        <span>{t.levelWord} {playerLevel}</span>
                      </div>
                      <div className="overview-xp-bar">
                        <i style={{ width: `${Math.min(100, Math.round(((stats.xp % 100) / 100) * 100))}%` }} />
                        <span>{stats.xp % 100} / 100 XP</span>
                      </div>
                    </div>
                  </button>
                  <button type="button" className="overview-back-btn" onClick={() => setScreen('subjects')}>
                    <ArrowLeft size={15} strokeWidth={3} />
                    <span>{t.backBtn}</span>
                  </button>
                </div>

                <div className="mission-hud-compact">
                  <span className="mission-hud-pill-label">
                    {playMode === 'sailing'
                      ? t.voyage
                      : `${Math.max(1, islands.findIndex(i => i.id === activePlayIsland.id) + 1)}/${islands.length}`}
                  </span>
                  <strong>{activePlayIsland.name}</strong>
                  {playMode === 'island' && (
                    <span className="mission-hud-stars">
                      <Star size={13} fill="#ffd543" stroke="#9e5308" strokeWidth={2} />
                      {collectibles.collected}/{collectibles.total}
                    </span>
                  )}
                </div>
              </div>

              <div className="overview-title-wrap">
                <div className="overview-title-banner">
                  <span className="overview-emblem" aria-hidden="true">{currentSubject.icon}</span>
                  <div className="overview-title-text">
                    <h1>{activePlayIsland.name}</h1>
                    <span>{language === 'sw' ? currentSubject.sw : currentSubject.name}</span>
                  </div>
                </div>
              </div>

              <div className="hud-right-col">
                <div className="subjects-hud">
                  <button type="button" className="hud-counter-pill" onClick={() => setToast(language === 'sw' ? `Una vito ${totalGems}!` : `You have ${totalGems} Gems!`)}>
                    <Gem size={20} fill="#be6bff" stroke="#5b1c99" strokeWidth={2} />
                    <b>{totalGems}</b>
                    <span className="hud-plus"><Plus size={13} strokeWidth={3} /></span>
                  </button>
                  <button type="button" className="hud-counter-pill" onClick={() => setToast(language === 'sw' ? `Umepata nyota ${totalStarsEarned}!` : `You have earned ${totalStarsEarned} Challenge Stars!`)}>
                    <Star size={20} fill="#ffd543" stroke="#b56706" strokeWidth={2} />
                    <b>{totalStarsEarned}</b>
                    <span className="hud-plus"><Plus size={13} strokeWidth={3} /></span>
                  </button>
                  <div className="settings-wrap" onClick={e => e.stopPropagation()}>
                    <button
                      type="button"
                      className="settings-gear-btn"
                      onClick={() => setSettingsMenuOpen(v => !v)}
                      aria-label="Settings"
                      aria-expanded={settingsMenuOpen}
                    >
                      <Settings size={21} />
                    </button>
                    {settingsMenuOpen && (
                      <div className="lang-dropdown" role="menu">
                        <button type="button" onClick={() => { setShowRegistration(true); setSettingsMenuOpen(false); }}>
                          <span>{language === 'sw' ? 'Wasifu Wangu' : 'Edit Profile'}</span>
                          <User size={14} />
                        </button>
                        <button type="button" onClick={() => { setLanguage(language === 'en' ? 'sw' : 'en'); setSettingsMenuOpen(false); }}>
                          <span>{language === 'en' ? 'Kiswahili' : 'English'}</span>
                          <Languages size={14} />
                        </button>
                        <button type="button" onClick={() => { setShowCloudAuth(true); setSettingsMenuOpen(false); }}>
                          <span>{t.cloudSyncLabel}</span>
                          <Cloud size={14} />
                        </button>
                        <button type="button" onClick={() => { setScreen('subjects'); setSettingsMenuOpen(false); }}>
                          <span>{t.back}</span>
                          <ArrowLeft size={14} />
                        </button>
                        <button type="button" onClick={async () => {
                          const ok = window.confirm(
                            language === 'sw'
                              ? 'Una uhakika unataka kufuta maendeleo yako yote, vito na tuzo kwenye kifaa hiki? Hatua hii haiwezi kutenduliwa.'
                              : 'Are you sure you want to erase all progress, gems, and badges on this device? This cannot be undone.'
                          );
                          if (!ok) return;
                          await resetLocalProgress();
                          setStats(initialStats);
                          setInventory(DEFAULT_INVENTORY);
                          setMasteryRecords([]);
                          setQuestProgressMap({});
                          setCompletedIds([]);
                          setSettingsMenuOpen(false);
                          setToast('Local adventure progress cleared.');
                        }}>
                          <span>Reset Progress</span>
                          <RotateCcw size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="game-fullscreen-button"
                    onClick={() => void toggleGameFullscreen()}
                    aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen and landscape'}
                    title={isFullscreen ? 'Exit full screen' : 'Full screen and landscape'}
                  >
                    {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
                  </button>
                </div>

                {/* Google-Earth style Interactive Archipelago Mini-Map */}
                <div className="minimap-frame" aria-label="Interactive Archipelago Mini-Map">
                  <span className="minimap-compass">N</span>
                  <div className="minimap-ocean">
                    {islands.map((isl, idx) => {
                      const pos = [
                        { left: '21%', top: '65%' },
                        { left: '41%', top: '44%' },
                        { left: '61%', top: '31%' },
                        { left: '80%', top: '57%' },
                        { left: '59%', top: '74%' },
                        { left: '27%', top: '28%' },
                      ][idx % 6];
                      const isDone = subjectCompletedIds.includes(isl.id);
                      const isLocked = isl.requiredXp > stats.xp && isl.requiredXp !== 0;
                      const isActive = activePlayIsland.id === isl.id;
                      return (
                        <button
                          key={isl.id}
                          type="button"
                          className={`minimap-pin ${isActive ? 'is-active' : ''} ${isLocked ? 'is-locked' : ''} ${isDone ? 'is-done' : ''}`}
                          style={{ left: pos.left, top: pos.top }}
                          onClick={() => triggerFlyTo(isl, true)}
                          title={`Fly to ${isl.name}`}
                        >
                          {isLocked ? <Lock size={10} /> : <Star size={11} fill={isDone ? '#ffd845' : '#ffffff'} stroke="#6e3a06" strokeWidth={2} />}
                        </button>
                      );
                    })}
                    {playMode === 'sailing' && (
                      <span
                        className="minimap-player-dot"
                        style={{ left: `${Math.round(boatPos.x * 100)}%`, top: `${Math.round(boatPos.y * 100)}%` }}
                        title="Your sailboat"
                      />
                    )}
                  </div>
                  <span className="minimap-hint">Tap an island to fly & alight</span>
                </div>
              </div>
            </header>

            <footer className="game-controls-bar">
              {isPhoneLayout ? (
                <TouchJoystick
                  mode={playMode}
                  onChange={next => setControlInput(next)}
                  onJump={playMode === 'island' ? () => triggerAction('jump') : undefined}
                />
              ) : (
                <div className="dpad-cluster">
                  <button
                    type="button"
                    className={`ctrl-round-btn ${controlInput.left ? 'is-pressed' : ''}`}
                    onPointerDown={() => setDir('left', true)}
                    onPointerUp={() => setDir('left', false)}
                    onPointerLeave={() => setDir('left', false)}
                    onPointerCancel={() => setDir('left', false)}
                    onContextMenu={e => e.preventDefault()}
                    aria-label="Move Left"
                  >
                    <ArrowLeft size={24} strokeWidth={3} />
                  </button>
                  {playMode === 'sailing' && (
                    <>
                      <button
                        type="button"
                        className={`ctrl-round-btn ${controlInput.up ? 'is-pressed' : ''}`}
                        onPointerDown={() => setDir('up', true)}
                        onPointerUp={() => setDir('up', false)}
                        onPointerLeave={() => setDir('up', false)}
                        onPointerCancel={() => setDir('up', false)}
                        onContextMenu={e => e.preventDefault()}
                        aria-label="Sail North"
                      >
                        <ArrowUp size={24} strokeWidth={3} />
                      </button>
                      <button
                        type="button"
                        className={`ctrl-round-btn ${controlInput.down ? 'is-pressed' : ''}`}
                        onPointerDown={() => setDir('down', true)}
                        onPointerUp={() => setDir('down', false)}
                        onPointerLeave={() => setDir('down', false)}
                        onPointerCancel={() => setDir('down', false)}
                        onContextMenu={e => e.preventDefault()}
                        aria-label="Sail South"
                      >
                        <ArrowDown size={24} strokeWidth={3} />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className={`ctrl-round-btn ${controlInput.right ? 'is-pressed' : ''}`}
                    onPointerDown={() => setDir('right', true)}
                    onPointerUp={() => setDir('right', false)}
                    onPointerLeave={() => setDir('right', false)}
                    onPointerCancel={() => setDir('right', false)}
                    onContextMenu={e => e.preventDefault()}
                    aria-label="Move Right"
                  >
                    <ArrowRight size={24} strokeWidth={3} />
                  </button>
                  {playMode === 'island' && (
                    <>
                      <button
                        type="button"
                        className={`ctrl-round-btn jump-btn ${controlInput.up ? 'is-pressed' : ''}`}
                        onPointerDown={() => { setDir('up', true); triggerAction('jump'); }}
                        onPointerUp={() => setDir('up', false)}
                        onPointerLeave={() => setDir('up', false)}
                        onPointerCancel={() => setDir('up', false)}
                        onContextMenu={e => e.preventDefault()}
                        aria-label="Jump or Climb Up"
                      >
                        <ArrowUp size={24} strokeWidth={3} />
                      </button>
                      <button
                        type="button"
                        className={`ctrl-round-btn ${controlInput.down ? 'is-pressed' : ''}`}
                        onPointerDown={() => setDir('down', true)}
                        onPointerUp={() => setDir('down', false)}
                        onPointerLeave={() => setDir('down', false)}
                        onPointerCancel={() => setDir('down', false)}
                        onContextMenu={e => e.preventDefault()}
                        aria-label="Climb Down"
                      >
                        <ArrowDown size={24} strokeWidth={3} />
                      </button>
                    </>
                  )}
                </div>
              )}

              <button
                type="button"
                className="kito-hint-pill"
                onClick={() => {
                  triggerAction('kito');
                  setShowKitoTutor(true);
                }}
                aria-label={language === 'sw' ? 'Ongea na Kito' : 'Talk with Kito'}
              >
                <span className="kito-pill-owl">🦉</span>
                <span>{isPhoneLayout ? 'Kito' : language === 'sw' ? 'Ongea na Kito' : 'Talk with Kito'}</span>
              </button>

              <div className="action-cluster">
                <button
                  type="button"
                  className={`ctrl-action-btn ${nearPrompt ? 'is-highlighted' : ''}`}
                  onClick={() => {
                    if (playMode === 'sailing') {
                      if (nearPrompt?.kind === 'dock') {
                        triggerAction('dock');
                      } else {
                        triggerFlyTo(activePlayIsland, true);
                      }
                    } else if (nearPrompt) {
                      triggerAction('interact');
                    } else {
                      openIsland(activePlayIsland);
                    }
                  }}
                >
                  <span className="ctrl-action-circle">
                    {playMode === 'sailing' ? <Anchor size={22} /> : <Hand size={22} />}
                  </span>
                  <small>{nearPrompt ? nearPrompt.label : playMode === 'sailing' ? t.alight : t.interact}</small>
                </button>

                <button type="button" className="ctrl-action-btn" onClick={() => setShowJournal(true)}>
                  <span className="ctrl-action-circle"><BookOpen size={22} /></span>
                  <small>{comebackInfo.available ? t.gift : t.journal}</small>
                </button>

                <button type="button" className="ctrl-action-btn" onClick={() => setShowHiddenGames(true)}>
                  <span className="ctrl-action-circle"><Sparkles size={22} /></span>
                  <small>{t.bonus}</small>
                </button>

                <button type="button" className="ctrl-action-btn" onClick={() => setShowMasteryModal(true)}>
                  <span className="ctrl-action-circle mastery"><BarChart3 size={22} /></span>
                  <small>{t.mastery}</small>
                </button>

                <button type="button" className="ctrl-action-btn" onClick={() => setShowInventory(true)}>
                  <span className="ctrl-action-circle inv"><Backpack size={22} /></span>
                  <small>{t.armory}</small>
                </button>

                <button
                  type="button"
                  className="ctrl-action-btn"
                  onClick={() => {
                    if (playMode === 'island') {
                      triggerAction('board');
                    } else {
                      const unlocked = islands.filter(i => i.requiredXp <= stats.xp || i.requiredXp === 0);
                      const currentIdx = unlocked.findIndex(i => i.id === activePlayIsland.id);
                      const nextIsl = unlocked[(currentIdx + 1) % unlocked.length] ?? islands[0];
                      triggerFlyTo(nextIsl, false);
                    }
                  }}
                >
                  <span className="ctrl-action-circle map"><Map size={22} /></span>
                  <small>{playMode === 'island' ? t.sailMap : t.nextIsland}</small>
                </button>
              </div>
            </footer>
          </div>}
        </main>
      )}

      {showLesson && selected && (
        <div className="modal-backdrop lesson-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) { setShowLesson(false); } }}>
          <section className="lesson-modal lesson-modal-clean" role="dialog" aria-modal="true" aria-label={selected.lessonTitle}>
            <div className="lesson-clean-header">
              <div className="lesson-clean-title-wrap">
                <span className="lesson-clean-emoji" aria-hidden="true">{selected.emoji}</span>
                <div>
                  <span className="lesson-clean-eyebrow">{language === 'sw' ? currentSubject.sw : currentSubject.name} · {selected.name}</span>
                  <h2>{language === 'sw' ? LESSON_TITLE_SW[selected.id] ?? selected.lessonTitle : selected.lessonTitle}</h2>
                </div>
              </div>
              <button type="button" className="modal-close lesson-clean-close" onClick={() => setShowLesson(false)} aria-label="Close"><X size={18} /></button>
            </div>

            <IslandQuestBar
              progress={activeQuestProgress}
              activeCheckpoint={activeCheckpoint}
              language={language}
              islandId={selected.id}
              onSelectCheckpoint={selectCheckpoint}
            />

            {crateReady && activeCheckpoint === 'final-crate' && activeCrateLoot ? (
              <TreasureCrateCard
                islandName={selected.name}
                loot={activeCrateLoot}
                effortPoints={activeQuestProgress.effortPoints}
                opened={activeQuestProgress.crateOpened}
                learnedPoints={
                  questPack
                    ? questPack.checkpoints['final-crate']
                      .slice(0, 3)
                      .map(item => getActivityText(item, language).explanation)
                    : [selected.explanation]
                }
                nextIslandName={nextIslandOption?.name}
                language={language}
                onOpenCrate={() => void handleOpenFinalCrate()}
                onRevise={() => {
                  // Clear ALL locked checkpoint IDs so revision serves fresh questions
                  if (selected) {
                    void updateQuestProgress({
                      ...activeQuestProgress,
                      currentCheckpoint: 'trail-gate',
                      checkpointStep: 0,
                      checkpointCorrect: 0,
                      lockedCheckpointIds: {},
                      lockedRetryIds: [],
                      updatedAt: new Date().toISOString(),
                    });
                  }
                  setCrateReady(false);
                  setCrateFailedSummary(null);
                  setLockedRetryActivities(null);
                  setCrateRetryRound(0);
                  setActiveCheckpoint('trail-gate');
                  setMissionStep(0);
                  setStepCorrectCount(0);
                  setStepSolved(false);
                  setWrongAttemptsOnStep(0);
                  setHint('');
                  setAnswer(null);
                  setShortInput('');
                  setStudyMode('revision');
                  setQuestionRound(r => r + 1);
                  if (selected) {
                    setPersistedSeenIds(prev => {
                      const next = new Set(prev);
                      for (const qid of seenQuestionIdsInQuest) {
                        next.delete(qid);
                        next.add(qid);
                      }
                      return next;
                    });
                    void loadSeenQuestionIds(selected.id)
                      .then(ids => {
                        setPersistedSeenIds(ids);
                        setSeenIdsLoadedFor(selected.id);
                      })
                      .catch(() => undefined);
                  }
                }}
                onNextIsland={
                  nextIslandOption
                    ? () => {
                      setShowLesson(false);
                      triggerFlyTo(nextIslandOption, true);
                    }
                    : undefined
                }
                onDone={() => setShowLesson(false)}
              />
            ) : crateFailedSummary ? (
              <div className="crate-retry-box">
                <h3>{language === 'sw' ? 'Karibu Sana!' : 'So Close!'}</h3>
                <p>
                  {language === 'sw'
                    ? `Umepata ${stepCorrectCount}/${activeActivities.length}. Unahitaji 4/5 kufungua sanduku.`
                    : `You scored ${stepCorrectCount}/${activeActivities.length}. You need 4/5 to open the crate — no rewards lost!`}
                </p>
                <div className="crate-revise-list">
                  <strong>{language === 'sw' ? 'Pitia tena:' : 'Quick things to review:'}</strong>
                  <ul>
                    {crateFailedSummary.map(topic => (
                      <li key={topic}>{topic}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    const liveProf = adaptiveMap[subject] ?? adaptiveProfile;
                    const allSeen = new Set<string>([
                      ...(activeQuestProgress.seenQuestionIds ?? []),
                      ...seenQuestionIdsInQuest,
                      ...activeActivities.map(a => a.id),
                    ]);
                    // Build & lock the 5 retry questions ONCE excluding every seen ID
                    const nextRetryPack = selected
                      ? buildQuestPackFromPool(subject, selected.id, fullIslandPool, {
                        targetTier: liveProf.tier,
                        targetDifficulty: getTargetDifficultyForTier(liveProf.tier),
                        reviewObjectiveIds: getReviewObjectiveIds(liveProf),
                        shuffleSeed: crateRetryRound + questionRound + 1,
                        excludeCrateIds: [...allSeen],
                      })
                      : null;
                    const lockedItems = nextRetryPack?.retryPool.slice(0, 5) ?? [];
                    const lockedIds = lockedItems.map(i => i.id);
                    const updatedSeen = [...new Set([...allSeen, ...lockedIds])];

                    setCrateFailedSummary(null);
                    setCrateRetryRound(r => r + 1);
                    setSeenQuestionIdsInQuest(updatedSeen);
                    setLockedRetryActivities(lockedItems.length > 0 ? lockedItems : null);
                    setActivityOverrides({});
                    setAdaptivePlanProfile(liveProf);
                    // Retry gets a brand-new questAttemptId + persists seen & locked IDs across reload
                    if (selected) {
                      const nextAttemptId = createQuestAttemptId(selected.id);
                      void updateQuestProgress({
                        ...activeQuestProgress,
                        questAttemptId: nextAttemptId,
                        seenQuestionIds: updatedSeen,
                        lockedRetryIds: lockedIds,
                        checkpointStep: 0,
                        checkpointCorrect: 0,
                        crateMissedTopics: [],
                        updatedAt: new Date().toISOString(),
                      });
                    }
                    setMissionStep(0);
                    setStepCorrectCount(0);
                    setMissedTopicsThisRun([]);
                    setAnswer(null);
                    setHint('');
                    setWrongAttemptsOnStep(0);
                    setStepSolved(false);
                    setShortInput('');
                  }}
                >
                  <RotateCcw size={16} />
                  <span>{language === 'sw' ? 'Jaribu Tena na Maswali Mapya' : 'Retry with Fresh Questions'}</span>
                </button>
              </div>
            ) : (
              <>
                <div className="lesson-clean-bar">
                  <div className="mode-switch-pills">
                    {(['study', 'practice', 'revision'] as LearningMode[]).map(m => (
                      <button
                        key={m}
                        type="button"
                        className={`mode-pill ${studyMode === m ? 'active' : ''}`}
                        onClick={() => setStudyMode(m)}
                      >
                        {m === 'study' ? t.studyMode : m === 'practice' ? t.practiceMode : t.revisionMode}
                      </button>
                    ))}
                  </div>

                  <div className="lesson-clean-tools">
                    <button
                      type="button"
                      className="lesson-chip-btn"
                      onClick={() => speak(`${selected.lessonTitle}. ${activeActivityText?.prompt ?? selected.lessonIntro}`)}
                      title={t.listen}
                      aria-label={t.listen}
                    >
                      <Volume2 size={15} />
                      <span>{t.listen}</span>
                    </button>
                    <button
                      type="button"
                      className="lesson-chip-btn is-kito"
                      onClick={() => {
                        window.speechSynthesis?.cancel();
                        setShowKitoTutor(true);
                      }}
                    >
                      <Mic size={15} />
                      <span>{language === 'sw' ? 'Kito' : 'Ask Kito'}</span>
                    </button>
                    {!questPack?.hasTierPools && (
                      <button
                        type="button"
                        className="lesson-chip-btn"
                        disabled={isGeneratingQuestions}
                        onClick={() => void refreshWithAIQuestions()}
                        title={language === 'sw' ? 'Maswali Mapya' : 'New Questions'}
                      >
                        <Sparkles size={15} />
                        <span>{isGeneratingQuestions ? '…' : language === 'sw' ? 'Seti Mpya' : 'New Set'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Curriculum review notice */}
                {activeActivity?.reviewStatus === 'draft-kicd-review' && (() => {
                  const isAiBatch = dailyBatchItems.some(d => d.id === activeActivity.id);
                  return (
                    <div
                      className="draft-review-badge"
                      style={{
                        fontSize: '0.72rem',
                        opacity: 0.78,
                        marginBottom: '6px',
                        textAlign: 'right',
                      }}
                    >
                      {isAiBatch
                        ? language === 'sw'
                          ? 'Rasimu · AI · haijakaguliwa na mwalimu'
                          : 'Draft · AI batch · not yet teacher-reviewed'
                        : language === 'sw'
                          ? 'Imekaguliwa na mwalimu · KICD 2021'
                          : 'Teacher-reviewed · KICD 2021 draft'}
                    </div>
                  );
                })()}

                {/* Checkpoint-specific visual progress */}
                {activeCheckpoint === 'trail-gate' && (
                  <div className="checkpoint-visual-row" aria-label="Lanterns lit">
                    {activeActivities.map((act, idx) => {
                      const lit = idx < stepCorrectCount;
                      return (
                        <span key={act.id} className={`lantern-pip ${lit ? 'is-lit' : ''}`}>
                          {lit ? '🏮' : '🕯️'}
                        </span>
                      );
                    })}
                    <small>{stepCorrectCount}/{activeActivities.length} {language === 'sw' ? 'taa zimewaka' : 'lanterns lit'}</small>
                  </div>
                )}

                {activeCheckpoint === 'puzzle-ruins' && (
                  <div className="checkpoint-visual-row" aria-label="Path stones repaired">
                    {activeActivities.map((act, idx) => {
                      const fixed = idx < stepCorrectCount;
                      const kindIcon = act.kind === 'order' ? '🔀' : act.kind === 'match' ? '🔗' : '⌨️';
                      const kindLabel =
                        act.kind === 'order'
                          ? (language === 'sw' ? 'Panga' : 'Order')
                          : act.kind === 'match'
                            ? (language === 'sw' ? 'Linganisha' : 'Match')
                            : (language === 'sw' ? 'Andika' : 'Type');
                      return (
                        <span key={act.id} className={`stone-pip ${fixed ? 'is-fixed' : ''}`} title={kindLabel}>
                          {fixed ? '✅' : kindIcon} {kindLabel}
                        </span>
                      );
                    })}
                    <small>{stepCorrectCount}/{activeActivities.length} {language === 'sw' ? 'mafumbo yamekamilika' : 'puzzles solved'}</small>
                  </div>
                )}

                {activeCheckpoint === 'final-crate' && (
                  <div className="checkpoint-visual-row" aria-label="Treasure crate keys">
                    {activeActivities.map((act, idx) => {
                      const earned = idx < stepCorrectCount;
                      return (
                        <span key={act.id} className={`stone-pip ${earned ? 'is-fixed' : ''}`}>
                          {earned ? '🗝️' : '🔒'}
                        </span>
                      );
                    })}
                    <small>
                      {stepCorrectCount}/{activeActivities.length}{' '}
                      {language === 'sw' ? '(4/5 kufungua sanduku)' : '(4/5 opens crate)'}
                    </small>
                  </div>
                )}

                {activeCheckpoint === 'guardian-bridge' && activeGuardian && (
                  <div className={`guardian-bridge-bar ${guardianShieldUp ? 'has-shield' : ''}`}>
                    <span className="guardian-avatar" aria-hidden="true">
                      {guardianShieldUp ? '🛡️' : activeGuardian.emoji}
                    </span>
                    <div className="guardian-hp-wrap">
                      <div className="guardian-hp-head">
                        <strong>
                          {activeGuardian.name}
                          {guardianShieldUp ? (language === 'sw' ? ' · Ngao!' : ' · Shield Up!') : ''}
                        </strong>
                        <span>
                          {guardianCombo >= 2 && <b className="guardian-combo-pill">🔥 x{guardianCombo}</b>}
                          {Math.max(0, activeActivities.length - guardianHits)} / {activeActivities.length} HP
                        </span>
                      </div>
                      <div className="guardian-hp-segments" aria-label="Guardian health segments">
                        {activeActivities.map((act, idx) => {
                          const broken = idx < guardianHits;
                          return <i key={act.id} className={broken ? 'is-broken' : ''} />;
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {studyMode === 'study' && selectedLesson && (
                  <div className="lesson-clean-notes">
                    <p><strong>Goal:</strong> {selectedLesson.objective}</p>
                    {activeActivityText && (
                      <p><strong>Summary:</strong> {activeActivityText.explanation}</p>
                    )}
                  </div>
                )}

                <div className="question-card lesson-clean-card">
                  <div className="question-progress lesson-clean-progress">
                    <span>
                      {language === 'sw' ? 'Swali' : 'Question'} {missionStep + 1} / {activeActivities.length}
                    </span>
                    <div><i style={{ width: `${((missionStep + 1) / Math.max(1, activeActivities.length)) * 100}%` }} /></div>
                    <b className={`adaptive-badge tier-${adaptiveProfile.tier}`}>
                      {getAdaptiveBadgeLabel(adaptiveProfile.tier, language === 'sw')}
                    </b>
                    {adaptiveProfile.tier !== 'challenge' && (
                      <span
                        className="adaptive-streak-pill"
                        title={
                          language === 'sw'
                            ? 'Majibu sahihi ya jaribio la kwanza mfululizo kupanda kiwango'
                            : 'Consecutive first-try correct answers to level up'
                        }
                      >
                        {adaptiveProfile.firstTryStreak}/3 →{' '}
                        {adaptiveProfile.tier === 'gentle'
                          ? language === 'sw'
                            ? 'Kawaida'
                            : 'Standard'
                          : language === 'sw'
                            ? 'Changamoto'
                            : 'Challenge'}
                      </span>
                    )}
                  </div>

                  <h3>{activeActivityText?.prompt}</h3>

                  {activeActivity?.kind === 'order' && activeActivityText?.orderSteps.length ? (
                    <OrderingPuzzleCard
                      key={activeActivity.id}
                      puzzle={{
                        promptEn: language === 'sw' ? 'Gusa kwa mpangilio sahihi:' : 'Tap steps in order:',
                        promptSw: 'Gusa kwa mpangilio sahihi:',
                        steps: activeActivityText.orderSteps,
                      }}
                      language={language}
                      onSolved={markCurrentActivityCorrect}
                      onEffortAttempt={() => {
                        const nextWrong = wrongAttemptsOnStep + 1;
                        setWrongAttemptsOnStep(nextWrong);
                        handleActivityMistake(activeActivity, nextWrong);
                      }}
                    />
                  ) : activeActivity?.kind === 'match' && activeActivity.matchPairs ? (
                    <MatchPairsCard
                      key={activeActivity.id}
                      pairs={activeActivity.matchPairs}
                      language={language}
                      onComplete={markCurrentActivityCorrect}
                      onMistake={() => {
                        const nextWrong = wrongAttemptsOnStep + 1;
                        setWrongAttemptsOnStep(nextWrong);
                        handleActivityMistake(activeActivity, nextWrong);
                      }}
                    />
                  ) : activeActivity?.kind === 'short-problem' ? (
                    <div className="short-problem-wrap">
                      <div className="short-problem-row">
                        <input
                          type="text"
                          value={shortInput}
                          disabled={stepSolved}
                          onChange={e => setShortInput(e.target.value)}
                          placeholder={language === 'sw' ? 'Andika jibu lako…' : 'Type your answer…'}
                        />
                        <button
                          type="button"
                          className="primary-button"
                          disabled={stepSolved || !shortInput.trim()}
                          onClick={handleCheckShortProblem}
                        >
                          {language === 'sw' ? 'Hakiki' : 'Check'}
                        </button>
                      </div>
                      <div className="answer-list lesson-clean-answers">
                        {activeActivityText?.options.map((option, i) => {
                          const isChosen = answer === i;
                          const isRight = isChosen && i === activeActivity.correctAnswer;
                          const isWrong = isChosen && i !== activeActivity.correctAnswer;
                          return (
                            <button
                              key={`${activeActivity.id}-${i}`}
                              type="button"
                              disabled={stepSolved}
                              className={`answer-option ${isChosen ? 'chosen' : ''} ${isRight ? 'is-right' : ''} ${isWrong ? 'is-wrong' : ''}`}
                              onClick={() => handleSelectOption(i)}
                            >
                              <span className="answer-letter">{String.fromCharCode(65 + i)}</span>
                              <span className="answer-text">{option}</span>
                              {isChosen && <Check size={17} className="answer-check" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="answer-list lesson-clean-answers">
                      {activeActivityText?.options.map((option, i) => {
                        const isChosen = answer === i;
                        const isRight = isChosen && i === activeActivity?.correctAnswer;
                        const isWrong = isChosen && i !== activeActivity?.correctAnswer;
                        const revealRight = wrongAttemptsOnStep >= 2 && i === activeActivity?.correctAnswer;
                        return (
                          <button
                            key={`${activeActivity?.id}-${i}`}
                            type="button"
                            disabled={stepSolved || wrongAttemptsOnStep >= 2}
                            className={`answer-option ${isChosen ? 'chosen' : ''} ${isRight || revealRight ? 'is-right' : ''} ${isWrong ? 'is-wrong' : ''}`}
                            onClick={() => handleSelectOption(i)}
                          >
                            <span className="answer-letter">{String.fromCharCode(65 + i)}</span>
                            <span className="answer-text">{option}</span>
                            {(isRight || revealRight) && <Check size={17} className="answer-check" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {(hint || (adaptiveProfile.tier === 'gentle' && activeActivityText?.hint)) && (
                  <div className="hint-card lesson-clean-hint">
                    <Sparkles size={16} />
                    <p>{hint || activeActivityText?.hint}</p>
                  </div>
                )}

                {!stepSolved && wrongAttemptsOnStep === 1 && (
                  <div className="feedback wrong lesson-clean-feedback">
                    {activeCheckpoint === 'guardian-bridge' ? t.blockedTryHint : t.notQuiteTryHint}
                  </div>
                )}
                {!stepSolved && wrongAttemptsOnStep >= 2 && activeActivityText && (
                  <div className="feedback right lesson-clean-feedback">
                    <Sparkles size={16} /> <span><strong>{t.answerExplained}</strong> {activeActivityText.explanation}</span>
                  </div>
                )}
                {stepSolved && activeActivityText && (
                  <div className="feedback right lesson-clean-feedback">
                    <Check size={16} /> {activeActivityText.explanation}
                  </div>
                )}

                <div className="lesson-actions lesson-clean-actions">
                  <button
                    type="button"
                    className="secondary-button kito-call"
                    onClick={() => {
                      const nextHint = activeActivityText?.hint ?? getOfflineHint(selected, language);
                      setHint(nextHint);
                      setKitoAssistToken(v => v + 1);
                      speak(nextHint);
                    }}
                  >
                    <HelpCircle size={16} /> {t.askKitoShort}
                  </button>
                  <button
                    type="button"
                    className="primary-button"
                    disabled={!stepSolved && wrongAttemptsOnStep < 2}
                    onClick={() => void completeMission()}
                  >
                    {missionStep < activeActivities.length - 1
                      ? activeCheckpoint === 'guardian-bridge'
                        ? t.nextStrike
                        : t.nextBtn
                      : activeCheckpoint === 'final-crate'
                        ? t.openCrate
                        : t.nextCheckpoint} <ChevronRight size={18} />
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {showCloudAuth && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowCloudAuth(false); }}>
          <section className="cloud-modal">
            <button className="modal-close" onClick={() => setShowCloudAuth(false)}><X /></button>
            <div className="eyebrow"><Cloud size={15} /> LEARNQUEST CLOUD</div>
            <h2>Save your journey</h2>
            <p>Your learning progress is stored on this device first. Sign in to connect your profile and synchronise progress with AWS.</p>
            {cloudMessage && <div className="feedback">{cloudMessage}</div>}
            {isCloudSignedIn ? (
              <div className="signed-in">
                <p>Signed in as <b>{userProfile?.email ?? playerName}</b></p>
                <button className="primary-button" onClick={async () => { await syncNow(); }}>Synchronise progress</button>
                <button
                  className="secondary-button"
                  onClick={async () => {
                    if (stats.pending > 0) {
                      const proceed = window.confirm(
                        `You have ${stats.pending} unsynced item(s). Signing out clears this device's learner data so the next learner on this phone does not inherit or upload your progress. Continue?`
                      );
                      if (!proceed) return;
                    }
                    await getGen3Client()?.auth.signOut();
                    await resetLocalProgress();
                    setStats(initialStats);
                    setInventory(DEFAULT_INVENTORY);
                    setMasteryRecords([]);
                    setQuestProgressMap({});
                    setCompletedIds([]);
                    setUserProfile(null);
                    setIsCloudSignedIn(false);
                    setShowRegistration(true);
                    setCloudMessage('Signed out and cleared local learner data for device privacy.');
                  }}
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="signed-in">
                <button
                  className="primary-button"
                  onClick={() => {
                    setShowCloudAuth(false);
                    setShowRegistration(true);
                  }}
                >
                  Sign in or create account
                </button>
              </div>
            )}
            <small className="privacy-note">For this starter, student progress remains available locally even when cloud sign-in is not used.</small>
          </section>
        </div>
      )}
      {showInventory && (
        <ArmoryModal
          inventory={{ ...inventory, gems: totalGems, stars: totalStarsEarned }}
          playerName={playerName}
          playerLevel={playerLevel}
          playerXp={stats.xp}
          onClose={() => setShowInventory(false)}
          onEquipWeapon={wId => void handleEquipWeapon(wId)}
          onUnlockOrUpgradeWeapon={wId => void handleUnlockOrUpgradeWeapon(wId)}
          onUpgradeShield={() => void handleUpgradeShield()}
        />
      )}

      {showMasteryModal && (
        <MasterySummaryModal
          summary={latestSummary}
          masteryRecords={masteryRecords}
          subjectId={subject}
          playerLevel={playerLevel}
          playerXp={stats.xp}
          onClose={() => setShowMasteryModal(false)}
          onLaunchStudyMode={launchStudyMode}
        />
      )}

      {profileLoaded && (
        <RegistrationModal
          key={`${userProfile?.updatedAt ?? 'new-device'}-${isCloudSignedIn}`}
          isOpen={showRegistration}
          existingProfile={userProfile}
          isCloudSignedIn={isCloudSignedIn}
          initialLanguage={language}
          initialGrade={grade}
          allowClose={Boolean(userProfile)}
          onSave={handleSaveRegistration}
          onCloudSynced={handleCloudSynced}
          onClose={() => setShowRegistration(false)}
        />
      )}

      <DiscoveryJournalModal
        isOpen={showJournal}
        subjectId={subject}
        island={activePlayIsland}
        language={language}
        completedCheckpoints={questProgressMap[activePlayIsland.id]?.completedCheckpoints ?? []}
        crateOpened={Boolean(questProgressMap[activePlayIsland.id]?.crateOpened)}
        comeback={comebackInfo}
        onClose={() => setShowJournal(false)}
        onClaimRevisionGems={(gems, message) => {
          setInventory(prev => {
            const next = { ...prev, gems: prev.gems + gems };
            void saveInventory(next);
            return next;
          });
          setToast(message);
        }}
      />

      <HiddenIslandGameModal
        isOpen={showHiddenGames}
        subjectId={subject}
        language={language}
        wordUnlocked={(questProgressMap[activePlayIsland.id]?.completedCheckpoints ?? []).includes('trail-gate')}
        memoryUnlocked={(questProgressMap[activePlayIsland.id]?.completedCheckpoints ?? []).includes('puzzle-ruins')}
        onClose={() => setShowHiddenGames(false)}
        onEarnGems={(gems, message) => {
          setInventory(prev => {
            const next = { ...prev, gems: prev.gems + gems };
            void saveInventory(next);
            return next;
          });
          setToast(message);
        }}
      />

      <KitoTutorModal
        isOpen={showKitoTutor}
        context={kitoTutorContext}
        onClose={() => setShowKitoTutor(false)}
      />

      {toast && <div className="toast"><Sparkles size={16} />{toast}</div>}

      {isPhoneLayout && !isLandscape && !dismissLandscapePrompt && (
        <section className="mobile-landscape-prompt" role="dialog" aria-labelledby="mobile-landscape-title">
          <div className="mobile-landscape-icon" aria-hidden="true"><Smartphone size={34} /></div>
          <p className="mobile-landscape-eyebrow">PHONE PLAY</p>
          <h2 id="mobile-landscape-title">Open in full screen &amp; landscape</h2>
          <p className="mobile-landscape-copy">
            LearnQuest is designed for wide landscape play. Tap below to switch to full screen and landscape mode, or rotate your phone sideways.
          </p>
          <button
            type="button"
            className="mobile-landscape-primary"
            onClick={() => {
              userExitedFullscreenRef.current = false;
              void enterGameFullscreen();
            }}
          >
            <Maximize size={18} /> Open full screen &amp; landscape
          </button>
          <button type="button" className="mobile-landscape-secondary" onClick={() => setDismissLandscapePrompt(true)}>
            Continue in portrait
          </button>
        </section>
      )}
    </>
  );
}
