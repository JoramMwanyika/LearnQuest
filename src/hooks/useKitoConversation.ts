import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createKitoGreeting,
  estimateEndOfTurnPauseMs,
  generateKitoReply,
  isStopOrPauseCommand,
  type KitoMessage,
  type KitoTutorContext,
  type PauseSensitivity,
  type SpeechChunk,
  type VoiceTurnState,
} from '../ai/kitoConversation';

import {
  applyVoiceToUtterance,
  getSpeechLocale,
  primeSpeechVoices,
} from '../ai/voiceHelper';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface UseKitoConversationOptions {
  isOpen: boolean;
  context: KitoTutorContext;
}

export interface UseKitoConversationReturn {
  turnState: VoiceTurnState;
  messages: KitoMessage[];
  interimTranscript: string;
  micLevel: number;
  micEnabled: boolean;
  voiceSupported: boolean;
  ttsSupported: boolean;
  pauseSensitivity: PauseSensitivity;
  handsFreeInterrupt: boolean;
  notice: string;
  isMutedTts: boolean;
  setPauseSensitivity: (value: PauseSensitivity) => void;
  setHandsFreeInterrupt: (enabled: boolean) => void;
  toggleMic: () => void;
  toggleMuteTts: () => void;
  interrupt: () => void;
  togglePause: () => void;
  sendText: (text: string) => void;
  resetConversation: () => void;
  endSession: () => void;
}

export function useKitoConversation({
  isOpen,
  context,
}: UseKitoConversationOptions): UseKitoConversationReturn {
  const voiceSupported = Boolean(getSpeechRecognitionCtor());
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [turnState, setTurnState] = useState<VoiceTurnState>('idle');
  const [messages, setMessages] = useState<KitoMessage[]>([]);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micLevel, setMicLevel] = useState(0);
  // Start microphone capture only after the learner taps the mic button. This
  // preserves the browser's user-activation permission flow on mobile browsers.
  const [micEnabled, setMicEnabled] = useState(false);
  const [isMutedTts, setIsMutedTts] = useState(false);
  const [pauseSensitivity, setPauseSensitivity] = useState<PauseSensitivity>('natural');
  // Off by default so Kito's own speaker audio never falsely interrupts itself.
  // Learners wearing headphones can turn this on for instant voice barge-in!
  const [handsFreeInterrupt, setHandsFreeInterrupt] = useState(false);
  const [notice, setNotice] = useState('');

  const isOpenRef = useRef(isOpen);
  const contextRef = useRef(context);
  const messagesRef = useRef<KitoMessage[]>(messages);
  const turnStateRef = useRef<VoiceTurnState>(turnState);
  const micEnabledRef = useRef(micEnabled);
  const isMutedTtsRef = useRef(isMutedTts);
  const sensitivityRef = useRef(pauseSensitivity);
  const handsFreeRef = useRef(handsFreeInterrupt);

  isOpenRef.current = isOpen;
  contextRef.current = context;
  messagesRef.current = messages;
  turnStateRef.current = turnState;
  micEnabledRef.current = micEnabled;
  isMutedTtsRef.current = isMutedTts;
  sensitivityRef.current = pauseSensitivity;
  handsFreeRef.current = handsFreeInterrupt;

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recognitionActiveRef = useRef(false);
  const shouldRestartRecRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);

  const silenceTimerRef = useRef<number | null>(null);
  const bufferedFinalRef = useRef('');
  const latestInterimRef = useRef('');

  const speechGenRef = useRef(0);
  const pauseTimerRef = useRef<number | null>(null);
  const activeReplyAbortRef = useRef<AbortController | null>(null);
  const activeKitoMessageIdRef = useRef<string | null>(null);
  const lastInterruptedTextRef = useRef<string | undefined>(undefined);
  const wasJustInterruptedRef = useRef(false);
  const ttsStartedAtRef = useRef(0);
  const ttsEndedAtRef = useRef(0);
  const sessionStartedRef = useRef(false);

  // Mic RMS monitor for orb animation + optional headphones barge-in
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const bargeInFramesRef = useRef(0);
  const speakerFloorRef = useRef(0.06);

  const setTurnStateSafe = useCallback((next: VoiceTurnState) => {
    turnStateRef.current = next;
    setTurnState(next);
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const cancelSpeechOutput = useCallback(
    (markInterrupted: boolean) => {
      speechGenRef.current += 1;
      if (pauseTimerRef.current !== null) {
        window.clearTimeout(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      if (ttsSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore synthesis cancel errors
        }
      }
      if (markInterrupted && activeKitoMessageIdRef.current) {
        const targetId = activeKitoMessageIdRef.current;
        const found = messagesRef.current.find(m => m.id === targetId);
        if (found) {
          lastInterruptedTextRef.current = found.text;
        }
        wasJustInterruptedRef.current = true;
        setMessages(prev =>
          prev.map(m => (m.id === targetId ? { ...m, interrupted: true } : m))
        );
      }
      activeKitoMessageIdRef.current = null;
    },
    [ttsSupported]
  );

  const cancelPendingReply = useCallback(() => {
    if (activeReplyAbortRef.current) {
      activeReplyAbortRef.current.abort();
      activeReplyAbortRef.current = null;
    }
  }, []);

  const stopMicMeter = useCallback(() => {
    if (meterRafRef.current !== null) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    setMicLevel(0);
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(t => t.stop());
      audioStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    bargeInFramesRef.current = 0;
  }, []);

  const stopRecognition = useCallback(() => {
    shouldRestartRecRef.current = false;
    clearRestartTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore already-stopped recognition
      }
    }
    recognitionActiveRef.current = false;
  }, [clearRestartTimer]);

  const startListeningRef = useRef<() => void>(() => undefined);
  const submitTurnRef = useRef<(text: string) => void>(() => undefined);

  const interruptAndListen = useCallback(
    (stayPaused = false) => {
      const wasSpeakingOrThinking =
        turnStateRef.current === 'speaking' || turnStateRef.current === 'thinking';
      cancelPendingReply();
      cancelSpeechOutput(wasSpeakingOrThinking);
      clearSilenceTimer();
      bufferedFinalRef.current = '';
      latestInterimRef.current = '';
      setInterimTranscript('');

      if (stayPaused) {
        stopRecognition();
        setTurnStateSafe('paused');
        return;
      }

      if (micEnabledRef.current && voiceSupported) {
        setTurnStateSafe('listening');
        // Short guard beat so speaker tail doesn't leak into the fresh listening turn
        clearRestartTimer();
        restartTimerRef.current = window.setTimeout(() => {
          if (isOpenRef.current && micEnabledRef.current && turnStateRef.current === 'listening') {
            startListeningRef.current();
          }
        }, 200);
      } else {
        setTurnStateSafe('idle');
      }
    },
    [
      cancelPendingReply,
      cancelSpeechOutput,
      clearSilenceTimer,
      clearRestartTimer,
      stopRecognition,
      setTurnStateSafe,
      voiceSupported,
    ]
  );

  const speakChunks = useCallback(
    (chunks: SpeechChunk[], messageId: string, stayPausedAfter = false) => {
      activeKitoMessageIdRef.current = messageId;

      // Always pause SpeechRecognition while Kito speaks so it NEVER transcribes its own voice.
      stopRecognition();
      clearSilenceTimer();
      bufferedFinalRef.current = '';
      latestInterimRef.current = '';
      setInterimTranscript('');
      speakerFloorRef.current = 0.06;
      bargeInFramesRef.current = 0;

      if (!ttsSupported || isMutedTtsRef.current || chunks.length === 0) {
        activeKitoMessageIdRef.current = null;
        if (stayPausedAfter) {
          setTurnStateSafe('paused');
        } else if (isOpenRef.current && micEnabledRef.current && voiceSupported) {
          setTurnStateSafe('listening');
          startListeningRef.current();
        } else {
          setTurnStateSafe('idle');
        }
        return;
      }

      const myGen = ++speechGenRef.current;
      ttsStartedAtRef.current = performance.now();
      setTurnStateSafe('speaking');

      const resumeAfterSpeaking = () => {
        if (myGen !== speechGenRef.current || !isOpenRef.current) return;
        activeKitoMessageIdRef.current = null;
        ttsEndedAtRef.current = performance.now();
        if (stayPausedAfter) {
          setTurnStateSafe('paused');
          return;
        }
        if (micEnabledRef.current && voiceSupported) {
          // Echo-guard cooldown (420ms) so room reverb / speaker tail doesn't trigger self-input
          pauseTimerRef.current = window.setTimeout(() => {
            if (myGen !== speechGenRef.current || !isOpenRef.current) return;
            if (turnStateRef.current === 'paused') return;
            setTurnStateSafe('listening');
            startListeningRef.current();
          }, 420);
        } else {
          setTurnStateSafe('idle');
        }
      };

      const playIndex = (idx: number) => {
        if (myGen !== speechGenRef.current || !isOpenRef.current) return;

        if (idx >= chunks.length) {
          resumeAfterSpeaking();
          return;
        }

        const chunk = chunks[idx];
        const utterance = new SpeechSynthesisUtterance(chunk.text);
        const lang = contextRef.current.language;
        const baseRate = lang === 'sw' ? 0.94 : 0.98;
        const hasRequestedVoice = applyVoiceToUtterance(utterance, lang, {
          rate: Math.max(0.86, Math.min(1.08, baseRate + (chunk.rateOffset ?? 0))),
          pitch: lang === 'sw' ? 1.0 : 1.03,
        });
        if (!hasRequestedVoice) {
          setNotice(
            lang === 'sw'
              ? 'Hakuna sauti ya Kiswahili kwenye kifaa hiki. Ongeza sauti ya Kiswahili kwenye mipangilio ya usemi ya kifaa.'
              : 'No English voice is installed on this device. Add one in speech settings; Kito will not switch to another language.'
          );
          resumeAfterSpeaking();
          return;
        }

        utterance.onend = () => {
          if (myGen !== speechGenRef.current || !isOpenRef.current) return;
          if (chunk.pauseAfterMs > 0 && idx < chunks.length - 1) {
            pauseTimerRef.current = window.setTimeout(() => {
              playIndex(idx + 1);
            }, chunk.pauseAfterMs);
          } else {
            playIndex(idx + 1);
          }
        };

        utterance.onerror = () => {
          if (myGen !== speechGenRef.current || !isOpenRef.current) return;
          resumeAfterSpeaking();
        };

        try {
          window.speechSynthesis.speak(utterance);
        } catch {
          resumeAfterSpeaking();
        }
      };

      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
      playIndex(0);
    },
    [ttsSupported, stopRecognition, clearSilenceTimer, setTurnStateSafe, voiceSupported]
  );

  const submitUserTurn = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      clearSilenceTimer();
      bufferedFinalRef.current = '';
      latestInterimRef.current = '';
      setInterimTranscript('');

      if (!text) return;

      const wasInterrupted = wasJustInterruptedRef.current || turnStateRef.current === 'speaking';
      const interruptedAtText = lastInterruptedTextRef.current;
      wasJustInterruptedRef.current = false;
      lastInterruptedTextRef.current = undefined;

      if (turnStateRef.current === 'speaking') {
        cancelSpeechOutput(true);
      }
      cancelPendingReply();
      // Stop recognition while Kito thinks so silence/noise doesn't fire a duplicate turn
      stopRecognition();

      const userMsg: KitoMessage = {
        id: makeId('user'),
        role: 'user',
        text,
        timestamp: Date.now(),
      };
      const historyWithUser = [...messagesRef.current, userMsg];
      setMessages(historyWithUser);

      setTurnStateSafe('thinking');
      const abortCtrl = new AbortController();
      activeReplyAbortRef.current = abortCtrl;

      const reply = await generateKitoReply({
        userText: text,
        history: historyWithUser,
        context: contextRef.current,
        wasInterrupted,
        interruptedAtText,
        signal: abortCtrl.signal,
      });

      if (abortCtrl.signal.aborted || !isOpenRef.current) return;
      activeReplyAbortRef.current = null;

      const kitoMsg: KitoMessage = {
        id: makeId('kito'),
        role: 'kito',
        text: reply.text,
        timestamp: Date.now(),
        source: reply.source,
      };
      setMessages(prev => [...prev, kitoMsg]);

      speakChunks(reply.chunks, kitoMsg.id, Boolean(reply.shouldStayPaused));
    },
    [
      clearSilenceTimer,
      cancelSpeechOutput,
      cancelPendingReply,
      stopRecognition,
      setTurnStateSafe,
      speakChunks,
    ]
  );

  submitTurnRef.current = (text: string) => {
    void submitUserTurn(text);
  };

  const scheduleEndOfTurn = useCallback(
    (combinedText: string) => {
      clearSilenceTimer();
      const waitMs = estimateEndOfTurnPauseMs(combinedText, sensitivityRef.current);
      silenceTimerRef.current = window.setTimeout(() => {
        if (!isOpenRef.current || turnStateRef.current !== 'listening') return;
        const textToSend = (bufferedFinalRef.current || latestInterimRef.current).trim();
        if (textToSend) {
          submitTurnRef.current(textToSend);
        }
      }, waitMs);
    },
    [clearSilenceTimer]
  );

  const ensureRecognition = useCallback(() => {
    if (recognitionRef.current) return recognitionRef.current;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return null;

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      recognitionActiveRef.current = true;
      setNotice('');
    };

    rec.onresult = (event: SpeechRecognitionEventLike) => {
      // STRICT guard: never accept speech recognition results unless Kito is actively listening.
      if (!isOpenRef.current || turnStateRef.current !== 'listening') return;
      // Ignore brief reverb right after Kito finished speaking.
      if (performance.now() - ttsEndedAtRef.current < 320) return;

      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const transcript = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalChunk += ` ${transcript}`;
        } else {
          interim += ` ${transcript}`;
        }
      }

      const trimmedInterim = interim.trim();
      const trimmedFinal = finalChunk.trim();
      if (!trimmedInterim && !trimmedFinal) return;

      if (trimmedFinal) {
        bufferedFinalRef.current = `${bufferedFinalRef.current} ${trimmedFinal}`.trim();
      }
      latestInterimRef.current = `${bufferedFinalRef.current} ${trimmedInterim}`.trim();
      setInterimTranscript(latestInterimRef.current);

      if (isStopOrPauseCommand(trimmedInterim || trimmedFinal)) {
        clearSilenceTimer();
        submitTurnRef.current(trimmedFinal || trimmedInterim);
        return;
      }

      scheduleEndOfTurn(latestInterimRef.current);
    };

    rec.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicEnabled(false);
        micEnabledRef.current = false;
        shouldRestartRecRef.current = false;
        setNotice(
          contextRef.current.language === 'sw'
            ? 'Ruhusa ya maikrofoni haipatikani — unaweza kuandika hapa chini!'
            : 'Microphone access is blocked — you can still chat by typing below.'
        );
        if (turnStateRef.current === 'listening') {
          setTurnStateSafe('idle');
        }
      } else if (event.error === 'audio-capture') {
        shouldRestartRecRef.current = false;
        micEnabledRef.current = false;
        setMicEnabled(false);
        setTurnStateSafe('idle');
        setNotice(
          contextRef.current.language === 'sw'
            ? 'Maikrofoni haipatikani. Ruhusu matumizi ya maikrofoni kwenye kivinjari na funga programu nyingine zinazoitumia.'
            : 'Microphone unavailable. Allow microphone access in your browser and close other apps using it.'
        );
      } else if (event.error === 'network') {
        shouldRestartRecRef.current = false;
        micEnabledRef.current = false;
        setMicEnabled(false);
        setTurnStateSafe('idle');
        setNotice(
          contextRef.current.language === 'sw'
            ? 'Utambuzi wa sauti unahitaji muunganisho wa intaneti. Unaweza kuandika ujumbe badala yake.'
            : 'This browser needs an internet connection for speech recognition. You can type instead.'
        );
      } else if (event.error === 'language-not-supported') {
        shouldRestartRecRef.current = false;
        micEnabledRef.current = false;
        setMicEnabled(false);
        setTurnStateSafe('idle');
        setNotice(
          contextRef.current.language === 'sw'
            ? 'Kivinjari hiki hakiwezi kutambua Kiswahili kwa sasa. Jaribu kuandika ujumbe.'
            : 'This browser does not support speech recognition for the selected language. Try typing.'
        );
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setNotice(
          contextRef.current.language === 'sw'
            ? 'Tatizo dogo la sauti — jaribu tena au andika ujumbe.'
            : 'Voice input paused briefly — keep talking or type below.'
        );
      }
    };

    rec.onend = () => {
      recognitionActiveRef.current = false;
      // Only auto-restart while actively in the listening state (never during speaking/thinking/paused).
      if (
        shouldRestartRecRef.current &&
        isOpenRef.current &&
        micEnabledRef.current &&
        turnStateRef.current === 'listening'
      ) {
        clearRestartTimer();
        restartTimerRef.current = window.setTimeout(() => {
          if (
            !shouldRestartRecRef.current ||
            !isOpenRef.current ||
            !micEnabledRef.current ||
            turnStateRef.current !== 'listening'
          ) {
            return;
          }
          try {
            rec.lang = getSpeechLocale(contextRef.current.language);
            rec.start();
          } catch {
            // Safe to ignore InvalidStateError
          }
        }, 280);
      }
    };

    recognitionRef.current = rec;
    return rec;
  }, [clearRestartTimer, clearSilenceTimer, scheduleEndOfTurn, setTurnStateSafe]);

  const startListening = useCallback(() => {
    if (!isOpenRef.current || !micEnabledRef.current || !voiceSupported) return;
    if (turnStateRef.current !== 'listening') return;
    const rec = ensureRecognition();
    if (!rec) return;
    shouldRestartRecRef.current = true;
    rec.lang = getSpeechLocale(contextRef.current.language);
    if (!recognitionActiveRef.current) {
      try {
        rec.start();
      } catch (error) {
        if (error instanceof DOMException && error.name === 'InvalidStateError') return;
        shouldRestartRecRef.current = false;
        setTurnStateSafe('idle');
        setNotice(
          contextRef.current.language === 'sw'
            ? 'Maikrofoni haikuanza. Ruhusu maikrofoni kwenye mipangilio ya kivinjari kisha uguse kitufe cha maikrofoni tena.'
            : 'Microphone did not start. Allow it in browser settings, then tap the mic button again.'
        );
      }
    }
  }, [ensureRecognition, voiceSupported]);

  startListeningRef.current = startListening;

  // Mic RMS monitor for live orb animation + opt-in headphones barge-in
  const startMicMeter = useCallback(async () => {
    if (
      audioStreamRef.current ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (!isOpenRef.current || !micEnabledRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      audioStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.6;
      source.connect(analyser);
      analyserRef.current = analyser;

      const data = new Uint8Array(analyser.fftSize);
      const tick = () => {
        if (!analyserRef.current || !isOpenRef.current) return;
        analyserRef.current.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i += 1) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        // Only drive the orb scale from mic level while Kito is actually listening.
        setMicLevel(turnStateRef.current === 'listening' ? Math.min(1, rms * 4.5) : 0);

        // Adaptive barge-in: only active when the user enables Headphones mode
        // so laptop/phone speakers playing Kito's voice NEVER self-interrupt.
        if (handsFreeRef.current && turnStateRef.current === 'speaking') {
          const elapsed = performance.now() - ttsStartedAtRef.current;
          if (elapsed < 650) {
            // Measure baseline speaker bleed/ambient floor first
            speakerFloorRef.current = Math.max(speakerFloorRef.current, rms);
            bargeInFramesRef.current = 0;
          } else {
            const threshold = Math.max(0.24, speakerFloorRef.current * 2.4);
            if (rms > threshold) {
              bargeInFramesRef.current += 1;
              if (bargeInFramesRef.current >= 16) {
                bargeInFramesRef.current = 0;
                interruptAndListen(false);
              }
            } else {
              bargeInFramesRef.current = Math.max(0, bargeInFramesRef.current - 1);
            }
          }
        } else {
          bargeInFramesRef.current = 0;
        }

        meterRafRef.current = window.requestAnimationFrame(tick);
      };
      meterRafRef.current = window.requestAnimationFrame(tick);
    } catch {
      // Non-fatal: SpeechRecognition may still work without a separate AudioContext stream
    }
  }, [interruptAndListen]);

  // SpeechRecognition captures its own audio. Avoid opening a second getUserMedia
  // track while listening, which can make mobile browsers report microphone busy.
  // The separate stream is only needed for the optional headphones barge-in meter
  // while Kito is speaking.
  useEffect(() => {
    const needsMeter = isOpen && micEnabled && handsFreeInterrupt && turnState === 'speaking';
    if (needsMeter) {
      void startMicMeter();
    } else {
      stopMicMeter();
    }
  }, [isOpen, micEnabled, handsFreeInterrupt, turnState, startMicMeter, stopMicMeter]);

  // Open / close lifecycle
  useEffect(() => {
    if (!isOpen) {
      sessionStartedRef.current = false;
      clearSilenceTimer();
      cancelPendingReply();
      cancelSpeechOutput(false);
      stopRecognition();
      stopMicMeter();
      setInterimTranscript('');
      setTurnStateSafe('idle');
      return;
    }

    if (sessionStartedRef.current) return;
    sessionStartedRef.current = true;
    primeSpeechVoices();
    setNotice('');
    wasJustInterruptedRef.current = false;
    lastInterruptedTextRef.current = undefined;

    const greeting = createKitoGreeting(contextRef.current);
    const greetMsg: KitoMessage = {
      id: makeId('kito-greet'),
      role: 'kito',
      text: greeting.text,
      timestamp: Date.now(),
      source: greeting.source,
    };
    setMessages([greetMsg]);

    if (!voiceSupported) {
      setNotice(
        contextRef.current.language === 'sw'
          ? 'Kivinjari hiki hakina sauti ya maikrofoni — andika ujumbe wako na Kito atakujibu kwa sauti.'
          : 'Voice input is not supported in this browser — type below and Kito will talk back naturally.'
      );
    }

    speakChunks(greeting.chunks, greetMsg.id, false);
  }, [
    isOpen,
    voiceSupported,
    clearSilenceTimer,
    cancelPendingReply,
    cancelSpeechOutput,
    stopRecognition,
    stopMicMeter,
    setTurnStateSafe,
    speakChunks,
  ]);

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      clearRestartTimer();
      cancelPendingReply();
      cancelSpeechOutput(false);
      stopRecognition();
      stopMicMeter();
    };
  }, [clearSilenceTimer, clearRestartTimer, cancelPendingReply, cancelSpeechOutput, stopRecognition, stopMicMeter]);

  const toggleMic = useCallback(() => {
    const next = !micEnabledRef.current;
    micEnabledRef.current = next;
    setMicEnabled(next);
    if (next) {
      if (turnStateRef.current !== 'speaking' && turnStateRef.current !== 'thinking') {
        setTurnStateSafe('listening');
        startListening();
      }
    } else {
      clearSilenceTimer();
      stopRecognition();
      stopMicMeter();
      setInterimTranscript('');
      if (turnStateRef.current === 'listening') {
        setTurnStateSafe('idle');
      }
    }
  }, [setTurnStateSafe, startListening, clearSilenceTimer, stopRecognition, stopMicMeter]);

  const toggleMuteTts = useCallback(() => {
    const next = !isMutedTtsRef.current;
    isMutedTtsRef.current = next;
    setIsMutedTts(next);
    if (next && turnStateRef.current === 'speaking') {
      cancelSpeechOutput(false);
      if (micEnabledRef.current && voiceSupported) {
        setTurnStateSafe('listening');
        startListening();
      } else {
        setTurnStateSafe('idle');
      }
    }
  }, [cancelSpeechOutput, voiceSupported, setTurnStateSafe, startListening]);

  const togglePause = useCallback(() => {
    if (turnStateRef.current === 'paused') {
      if (micEnabledRef.current && voiceSupported) {
        setTurnStateSafe('listening');
        startListening();
      } else {
        setTurnStateSafe('idle');
      }
      return;
    }
    interruptAndListen(true);
  }, [interruptAndListen, voiceSupported, setTurnStateSafe, startListening]);

  const interrupt = useCallback(() => {
    interruptAndListen(false);
  }, [interruptAndListen]);

  const sendText = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      void submitUserTurn(text);
    },
    [submitUserTurn]
  );

  const resetConversation = useCallback(() => {
    clearSilenceTimer();
    cancelPendingReply();
    cancelSpeechOutput(false);
    bufferedFinalRef.current = '';
    latestInterimRef.current = '';
    setInterimTranscript('');
    wasJustInterruptedRef.current = false;
    lastInterruptedTextRef.current = undefined;
    const greeting = createKitoGreeting(contextRef.current);
    const greetMsg: KitoMessage = {
      id: makeId('kito-greet'),
      role: 'kito',
      text: greeting.text,
      timestamp: Date.now(),
      source: greeting.source,
    };
    setMessages([greetMsg]);
    speakChunks(greeting.chunks, greetMsg.id, false);
  }, [clearSilenceTimer, cancelPendingReply, cancelSpeechOutput, speakChunks]);

  const endSession = useCallback(() => {
    clearSilenceTimer();
    cancelPendingReply();
    cancelSpeechOutput(false);
    stopRecognition();
    stopMicMeter();
    setInterimTranscript('');
    setTurnStateSafe('idle');
  }, [clearSilenceTimer, cancelPendingReply, cancelSpeechOutput, stopRecognition, stopMicMeter, setTurnStateSafe]);

  return {
    turnState,
    messages,
    interimTranscript,
    micLevel,
    micEnabled,
    voiceSupported,
    ttsSupported,
    pauseSensitivity,
    handsFreeInterrupt,
    notice,
    isMutedTts,
    setPauseSensitivity,
    setHandsFreeInterrupt,
    toggleMic,
    toggleMuteTts,
    interrupt,
    togglePause,
    sendText,
    resetConversation,
    endSession,
  };
}
