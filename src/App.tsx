import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Anchor, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Backpack, BarChart3, Check,
  ChevronDown, ChevronRight, Cloud, Gem, Globe, Hand, HelpCircle, Languages, Lock, Map,
  Maximize, Minimize, Mic, Music2, Plus, RotateCcw, Settings, Smartphone, Sparkles, Sprout, Star, Trophy, User, Volume2, VolumeX, Wifi, X
} from 'lucide-react';
import { Authenticator } from '@aws-amplify/ui-react';
import { getCurrentUser } from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import { labels } from './content';
import { expandedIslandSets, expandedSubjects as subjects, localLessons } from './curriculum';
import { getOfflineHint, getQuestionTutorHint } from './ai/tutor';
import {
  DEFAULT_INVENTORY,
  getLocalStats,
  loadAllMastery,
  loadInventory,
  loadUserProfile,
  resetLocalProgress,
  saveBattleResult,
  saveInventory,
  saveProgress,
  saveUserProfile,
  seedLocalLessons,
} from './offline/db';
import { syncPendingProgress } from './cloud/sync';
import type { CurriculumQuestion, Island, Language, LearningMode, LocalUserProfile, PlayerInventoryState, PostBattleSummary, StudentMasteryRecord, SubjectId } from './types';
import { computeLevelFromXp } from './game/combat/PlayerCombat';
import { SHIELD_REGISTRY, WEAPON_REGISTRY } from './game/combat/WeaponSystem';
import type { RewardGrantOutput } from './game/combat/RewardSystem';
import { generateAIQuestionsForIsland, getQuestionsForIsland, getQuestionExplanation } from './learning/engine';
import type { QuestionSource } from './ai/questionGenerator';
import ArmoryModal from './components/ArmoryModal';
import KitoTutorModal from './components/KitoTutorModal';
import MasterySummaryModal from './components/MasterySummaryModal';
import RegistrationModal from './components/RegistrationModal';
import type { KitoTutorContext } from './ai/kitoConversation';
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
import '@aws-amplify/ui-react/styles.css';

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
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  return (coarse && minDim <= 680) || minDim <= 540;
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
  const [subject, setSubject] = useState<SubjectId>('science');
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
      const [loadedStats, loadedInv, loadedMastery, loadedProfile] = await Promise.all([
        getLocalStats(),
        loadInventory(),
        loadAllMastery(),
        loadUserProfile(),
      ]);
      setStats(loadedStats);
      setInventory(loadedInv);
      setMasteryRecords(loadedMastery);

      let signedIn = false;
      try {
        await getCurrentUser();
        signedIn = true;
      } catch {
        signedIn = false;
      }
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

  useEffect(() => {
    const cancel = Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedIn') {
        setIsCloudSignedIn(true);
      } else if (payload.event === 'signedOut') {
        setIsCloudSignedIn(false);
      }
    });
    return () => cancel();
  }, []);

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
    setDismissLandscapePrompt(false);
    userExitedFullscreenRef.current = false;
    if (detectPhoneViewport()) {
      void enterGameFullscreen();
    }
    setSubject(id);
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
    if (island.requiredXp > statsXpRef.current && island.requiredXp !== 0) {
      setToast(`Earn ${island.requiredXp - statsXpRef.current} more XP to unlock ${island.name}.`);
      return;
    }
    setSelected(island);
    setBoatIsland(island.id);
    setActivePlayIsland(island);
    setHint('');
    setAnswer(null);
    setMissionStep(0);
    setAiQuestions(null);
    setQuestionSource('bank');
    setQuestionRound(r => r + 1);
    setShowLesson(true);
  }, []);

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
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'sw' ? 'sw-KE' : 'en-KE';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  const baseQuestionList = useMemo(
    () => (selected ? getQuestionsForIsland(subject, selected.id, grade) : []),
    [selected, subject, grade, questionRound]
  );
  const missionQuestionList = aiQuestions ?? baseQuestionList;
  const activeCurriculumQuestion = missionQuestionList[missionStep] ?? null;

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
    () => ({
      subjectId: subject,
      subjectName: language === 'sw' ? currentSubject.sw : currentSubject.name,
      island: showLesson && selected ? selected : activePlayIsland,
      grade,
      language,
      playMode: showLesson ? 'lesson' : playMode,
      activeQuestion: showLesson ? activeCurriculumQuestion : null,
      lessonObjective: selectedLesson?.objective,
      vocabulary: selectedLesson?.vocabulary,
      playerName,
    }),
    [
      subject,
      language,
      currentSubject,
      showLesson,
      selected,
      activePlayIsland,
      grade,
      playMode,
      activeCurriculumQuestion,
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
      setAnswer(null);
      setHint('');
      setToast(
        batch.source === 'ai-live'
          ? 'Fresh AI questions ready! Answers shuffled.'
          : 'New randomized questions ready! Answers shuffled.'
      );
    } finally {
      setIsGeneratingQuestions(false);
    }
  }

  async function completeMission() {
    if (!selected || !activeCurriculumQuestion || answer !== activeCurriculumQuestion.correctAnswer) return;
    if (missionStep < missionQuestionList.length - 1) {
      setMissionStep(step => step + 1);
      setAnswer(null);
      setHint('');
      speak(missionStep === 0 ? 'Great start! Now explain the idea.' : 'Excellent! Next challenge stage.');
      return;
    }
    const xpReward = 60 + (grade - 7) * 10;
    const eventId = crypto.randomUUID();
    await saveProgress({
      eventId,
      subjectId: subject,
      islandId: selected.id,
      lessonId: selected.id,
      xpEarned: xpReward,
      score: 100,
      completedAt: new Date().toISOString()
    });
    setCompletedIds(prev => [...new Set([...prev, selected.id])]);
    setUnlockedFightIds(prev => [...new Set([...prev, selected.id])]);
    await refreshStats();
    setShowLesson(false);
    setMissionStep(0);
    setToast(`Great job, ${playerName}! Challenges cleared on ${selected.name} (+${xpReward} XP)!`);
    speak(`Awesome work ${playerName}! You completed ${selected.name} and earned ${xpReward} XP!`);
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

  const worldData = useMemo(() => ({
    subject,
    islands,
    xp: stats.xp,
    grade,
    language,
    completedIds: subjectCompletedIds,
    unlockedFightIds: allUnlockedFightIds,
    boatIsland,
    inventory: {
      ...inventory,
      gems: inventory.gems + bonusGems,
    },
    masteryRecords,
    onIslandSelected: openIsland,
    onModeChange: handleModeChange,
    onSailIslandChange: handleSailIslandChange,
    onNearInteractable: handleNearInteractable,
    onCollectibleChange: handleCollectibleChange,
    onPositionUpdate: handlePositionUpdate,
    onBattleStateChange: handleBattleStateChange,
    onBattleCompleted: handleBattleCompleted,
    onSpeak: speak,
  }), [subject, islands, stats.xp, grade, language, subjectCompletedIds, allUnlockedFightIds, boatIsland, inventory, bonusGems, masteryRecords, openIsland, handleModeChange, handleSailIslandChange, handleNearInteractable, handleCollectibleChange, handlePositionUpdate, handleBattleStateChange, handleBattleCompleted]);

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
                      onClick={() => { setGrade(g); setToast(`${t.gradeWord} ${g} selected!`); }}
                    >
                      {g > 7 && grade !== g && <Lock size={14} className="grade-lock-icon" />}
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

            <section className="subject-islands-grid" aria-label="Subject worlds">
              {subjects.map(item => {
                const art = subjectArtwork[item.id] ?? { image: islandScience, pos: 'center 42%' };
                const completedCount = (stats.bySubject[item.id] ?? []).length;
                const starsEarned = Math.min(60, completedCount * 15);
                const isSelected = subject === item.id;
                return (
                  <article
                    key={item.id}
                    className={`subject-island-card card-${item.id} ${isSelected ? 'is-featured' : ''}`}
                    style={{ '--card-color': item.color, '--card-accent': item.accent } as CSSProperties}
                    onClick={() => chooseSubject(item.id)}
                  >
                    <div className="island-ribbon-banner">
                      <span>{language === 'sw' ? item.sw : item.name}</span>
                    </div>

                    <span className="subject-card-icon" aria-hidden="true">{item.icon}</span>

                    <div className="island-art-window">
                      <img src={art.image} alt={item.name} style={{ objectPosition: art.pos }} />
                    </div>

                    <div className="island-card-body">
                      <p className="island-card-desc">
                        {language === 'sw' ? item.swDescription : item.description}
                      </p>
                      <div className="island-star-row">
                        <Star size={18} fill="#ffd84b" stroke="#995605" strokeWidth={2} />
                        <span>{starsEarned} / 60</span>
                      </div>
                      <button
                        type="button"
                        className="explore-gold-btn"
                        onClick={e => { e.stopPropagation(); chooseSubject(item.id); }}
                      >
                        <span>{t.exploreBtn}</span>
                        <ChevronRight size={17} strokeWidth={3} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>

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
                        <span>{t.levelWord} {grade}</span>
                      </div>
                      <div className="overview-xp-bar">
                        <i style={{ width: `${Math.min(100, Math.round((stats.xp / 600) * 100))}%` }} />
                        <span>{stats.xp} / 600 XP</span>
                      </div>
                    </div>
                  </button>
                  <button type="button" className="overview-back-btn" onClick={() => setScreen('subjects')}>
                    <ArrowLeft size={15} strokeWidth={3} />
                    <span>{t.backBtn}</span>
                  </button>
                </div>

                <div className="mission-hud-card">
                  <div className="mission-hud-ribbon">
                    {playMode === 'sailing'
                      ? 'Archipelago Voyage'
                      : `Mission ${Math.max(1, islands.findIndex(i => i.id === activePlayIsland.id) + 1)}/${islands.length}`}
                  </div>
                  <div className="mission-hud-body">
                    <img
                      className="mission-hud-thumb"
                      src={(subjectArtwork[subject] ?? { image: islandScience, pos: 'center 42%' }).image}
                      alt={activePlayIsland.name}
                      style={{ objectPosition: (subjectArtwork[subject] ?? { image: islandScience, pos: 'center 42%' }).pos }}
                    />
                    <div className="mission-hud-info">
                      <strong>{activePlayIsland.name}</strong>
                      <small>
                        {playMode === 'sailing'
                          ? 'Sail to a glowing dock & press Alight to explore!'
                          : activePlayIsland.lessonTitle}
                      </small>
                    </div>
                    {playMode === 'island' && (
                      <div className="mission-collect-pill">
                        <Star size={14} fill="#ffd543" stroke="#9e5308" strokeWidth={2} />
                        <span>Stars: {collectibles.collected} / {collectibles.total}</span>
                      </div>
                    )}
                    <div className="mission-rewards-mini">
                      <span>Rewards:</span>
                      <b><Star size={12} fill="#ffd543" stroke="#9e5308" strokeWidth={2} /> +{60 + (grade - 7) * 10} XP</b>
                      <b><Gem size={12} fill="#be6bff" stroke="#5b1c99" strokeWidth={2} /> +15</b>
                    </div>
                  </div>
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
                  <button type="button" className="hud-counter-pill" onClick={() => setToast(`You have ${totalGems} Gems!`)}>
                    <Gem size={20} fill="#be6bff" stroke="#5b1c99" strokeWidth={2} />
                    <b>{totalGems}</b>
                    <span className="hud-plus"><Plus size={13} strokeWidth={3} /></span>
                  </button>
                  <button type="button" className="hud-counter-pill" onClick={() => setToast(`You have earned ${totalStarsEarned} Challenge Stars!`)}>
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
                          await resetLocalProgress();
                          setStats(initialStats);
                          setInventory(DEFAULT_INVENTORY);
                          setMasteryRecords([]);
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

            <div className="game-kito-tip">
              <div className="game-kito-bubble">
                <p>
                  {playMode === 'sailing'
                    ? <>Hi {playerName}! Sail to a glowing dock with arrow keys or tap an island on the map to <strong>alight & explore</strong>!</>
                    : <>Explore <strong>{activePlayIsland.name}</strong>, collect stars, and talk to the guide for <strong>challenges</strong>!</>}
                </p>
                <button
                  type="button"
                  className="kito-speak-btn"
                  onClick={() => speak(
                    playMode === 'sailing'
                      ? `Hi ${playerName}! Sail to an island dock or tap the mini map to fly and alight on ${activePlayIsland.name}.`
                      : `Great job ${playerName}! Explore ${activePlayIsland.name} and complete the challenges to master this topic!`
                  )}
                  aria-label="Listen to Kito"
                >
                  <Volume2 size={16} />
                </button>
              </div>
            </div>

            <footer className="game-controls-bar">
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

              <button
                type="button"
                className="kito-hint-pill"
                onClick={() => {
                  triggerAction('kito');
                  setShowKitoTutor(true);
                }}
              >
                <span className="kito-pill-owl">🦉</span>
                <span>{language === 'sw' ? 'Ongea na Kito' : 'Talk with Kito'}</span>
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
                  <small>{nearPrompt ? nearPrompt.label : playMode === 'sailing' ? 'Alight' : 'Interact'}</small>
                </button>

                <button type="button" className="ctrl-action-btn" onClick={() => setShowMasteryModal(true)}>
                  <span className="ctrl-action-circle mastery"><BarChart3 size={22} /></span>
                  <small>Mastery</small>
                </button>

                <button type="button" className="ctrl-action-btn" onClick={() => setShowInventory(true)}>
                  <span className="ctrl-action-circle inv"><Backpack size={22} /></span>
                  <small>Armory</small>
                </button>

                <button
                  type="button"
                  className="ctrl-action-btn"
                  onClick={() => {
                    if (playMode === 'island') {
                      triggerAction('board');
                    } else {
                      const nextIsl = islands.find(i => (i.requiredXp <= stats.xp || i.requiredXp === 0) && i.id !== activePlayIsland.id) ?? islands[0];
                      triggerFlyTo(nextIsl, false);
                    }
                  }}
                >
                  <span className="ctrl-action-circle map"><Map size={22} /></span>
                  <small>{playMode === 'island' ? 'Sail Map' : 'Next Island'}</small>
                </button>
              </div>
            </footer>
          </div>}
        </main>
      )}

      {showLesson && selected && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) { setShowLesson(false); } }}>
          <section className="lesson-modal">
            <button className="modal-close" onClick={() => { setShowLesson(false); }}><X/></button>
            <div className="lesson-kito">🦉</div>
            <PhaserCanvas mode="mission" className="mission-game" mission={{ title: selected.lessonTitle, emoji: selected.emoji, subject: currentSubject.name }} assistToken={kitoAssistToken} />
            <div className="eyebrow">{`${studyMode.toUpperCase()} MODE · ${currentSubject.name}`}</div>
            <h2>{selected.lessonTitle}</h2>
            <p className="lesson-intro">{selected.lessonIntro}</p>
            <div className="mode-switch-pills">
              {(['study', 'practice', 'revision'] as LearningMode[]).map(m => (
                <button
                  key={m}
                  type="button"
                  className={`mode-pill ${studyMode === m ? 'active' : ''}`}
                  onClick={() => setStudyMode(m)}
                >
                  {m === 'study' ? '📖 Study' : m === 'practice' ? '🎯 Practice' : '🔄 Revision'}
                </button>
              ))}
            </div>
              {selectedLesson && <div className="lesson-learning-notes">
                <p><strong>Learning goal:</strong> {selectedLesson.objective}</p>
                <p><strong>Key words:</strong> {selectedLesson.vocabulary.join(' · ')}</p>
                {studyMode === 'study' && activeCurriculumQuestion && (
                  <p><strong>Concept summary:</strong> {getQuestionExplanation(activeCurriculumQuestion, language)}</p>
                )}
                <p><strong>Try it:</strong> {selectedLesson.practice}</p>
              </div>}
            <div className="lesson-toolbar">
              <button className="listen-button" onClick={() => speak(`${selected.lessonTitle}. ${selected.lessonIntro}`)}><Volume2 size={17}/> Listen to mission</button>
              <button
                type="button"
                className="listen-button kito-talk-btn"
                onClick={() => {
                  window.speechSynthesis?.cancel();
                  setShowKitoTutor(true);
                }}
              >
                <Mic size={16}/> {language === 'sw' ? 'Ongea na Kito' : 'Talk with Kito'}
              </button>
              <button
                type="button"
                className="ai-questions-button"
                disabled={isGeneratingQuestions}
                onClick={() => void refreshWithAIQuestions()}
              >
                <Sparkles size={16}/>
                {isGeneratingQuestions ? 'Generating...' : 'New AI Questions'}
              </button>
            </div>
            <div className="question-card">
              <div className="question-card-head">
                <span className="question-label">{activeCurriculumQuestion?.difficultyLabel.toUpperCase()} CHALLENGE</span>
                <span className={`question-source-badge source-${questionSource}`}>
                  {questionSource === 'ai-live'
                    ? 'AI Generated'
                    : questionSource === 'ai-offline'
                      ? 'Smart Random AI'
                      : 'Curriculum Bank'}
                </span>
              </div>
              <div className="question-progress"><span>STAGE {missionStep + 1} OF {missionQuestionList.length}</span><div><i style={{ width: `${((missionStep + 1) / Math.max(1, missionQuestionList.length)) * 100}%` }}/></div><b>{activeCurriculumQuestion?.difficultyLabel.toUpperCase()}</b></div>
              <h3>{activeCurriculumQuestion?.questionText}</h3>
              <div className="answer-list">
                {activeCurriculumQuestion?.options.map((option, i) => <button key={`${activeCurriculumQuestion.questionId}-${i}`} className={`answer-option ${answer === i ? 'chosen' : ''}`} onClick={() => setAnswer(i)}><span>{String.fromCharCode(65 + i)}</span>{option}{answer === i && <Check size={18}/>}</button>)}
              </div>
            </div>
            {hint && <div className="hint-card"><Sparkles size={17}/><div><b>{t.tutor}</b><p>{hint}</p></div></div>}
            {answer !== null && answer !== activeCurriculumQuestion?.correctAnswer && <div className="feedback wrong">Not quite! Check Kito's hint below and try again.</div>}
            {answer === activeCurriculumQuestion?.correctAnswer && <div className="feedback right"><Check size={17}/> {activeCurriculumQuestion ? getQuestionExplanation(activeCurriculumQuestion, language) : 'Correct!'}</div>}
            <div className="lesson-actions">
              <button className="secondary-button kito-call" onClick={() => {
                const nextHint = activeCurriculumQuestion ? getQuestionTutorHint(activeCurriculumQuestion, language, 1) : getOfflineHint(selected, language);
                setHint(nextHint);
                setKitoAssistToken(v => v + 1);
                speak(nextHint);
              }}><HelpCircle size={17}/>{t.ask}</button>
              <button className="primary-button" disabled={answer !== activeCurriculumQuestion?.correctAnswer} onClick={completeMission}>{missionStep < missionQuestionList.length - 1 ? 'CONTINUE CHALLENGE' : t.check}<ChevronRight size={18}/></button>
            </div>
          </section>
        </div>
      )}

      {showCloudAuth && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowCloudAuth(false); }}>
          <section className="cloud-modal">
            <button className="modal-close" onClick={() => setShowCloudAuth(false)}><X/></button>
            <div className="eyebrow"><Cloud size={15}/> LEARNQUEST CLOUD</div>
            <h2>Save your journey</h2>
            <p>Your learning progress is stored on this device first. Sign in to connect your profile and synchronise progress with AWS.</p>
            {cloudMessage && <div className="feedback">{cloudMessage}</div>}
            <Authenticator>
              {({ user, signOut }) => (
                <div className="signed-in">
                  <p>Signed in as <b>{user?.signInDetails?.loginId ?? user?.username}</b></p>
                  <button className="primary-button" onClick={async () => { await syncNow(); }}>Synchronise progress</button>
                  <button className="secondary-button" onClick={() => { signOut?.(); setCloudMessage('Signed out. Your local progress remains on this device.'); }}>Sign out</button>
                </div>
              )}
            </Authenticator>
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

      <KitoTutorModal
        isOpen={showKitoTutor}
        context={kitoTutorContext}
        onClose={() => setShowKitoTutor(false)}
      />

      {toast && <div className="toast"><Sparkles size={16}/>{toast}</div>}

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
