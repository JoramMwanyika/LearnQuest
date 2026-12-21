import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Hand,
  Headphones,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { KitoTutorContext, PauseSensitivity, VoiceTurnState } from '../ai/kitoConversation';
import { useKitoConversation } from '../hooks/useKitoConversation';

interface Props {
  isOpen: boolean;
  context: KitoTutorContext;
  onClose: () => void;
}

const STATE_COPY: Record<
  'en' | 'sw',
  Record<VoiceTurnState, { label: string; hint: string }>
> = {
  en: {
    idle: {
      label: 'Ready to chat',
      hint: 'Tap the mic or type anything to start talking with Kito.',
    },
    listening: {
      label: 'Listening…',
      hint: 'Take your time — pause briefly when you finish a thought.',
    },
    thinking: {
      label: 'Thinking…',
      hint: 'Speak anytime if you want to add something.',
    },
    speaking: {
      label: 'Kito is speaking',
      hint: 'Tap the orb (or Interrupt) to jump in anytime. Won’t cut itself off.',
    },
    paused: {
      label: 'Paused',
      hint: 'Take all the time you need. Resume whenever you are ready.',
    },
  },
  sw: {
    idle: {
      label: 'Tayari kuongea',
      hint: 'Bonyeza maikrofoni au andika chochote kuanza mazungumzo.',
    },
    listening: {
      label: 'Nasikiliza…',
      hint: 'Chukua muda wako — tulia kidogo ukimaliza wazo lako.',
    },
    thinking: {
      label: 'Nafikiria…',
      hint: 'Ongea muda wowote ukitaka kuongeza jambo.',
    },
    speaking: {
      label: 'Kito anaongea',
      hint: 'Gusa Kito (au bonyeza Simama) kumkatiza muda wowote.',
    },
    paused: {
      label: 'Imesitishwa',
      hint: 'Chukua muda wako. Endelea ukiwa tayari.',
    },
  },
};

const QUICK_PROMPTS = {
  en: ['Give me a hint', 'Explain it simply', 'Can I get an example?', 'Quiz me'],
  sw: ['Nipe dokezo', 'Eleza kwa urahisi', 'Nipe mfano', 'Niulize swali'],
};

const SENSITIVITY_OPTIONS: { id: PauseSensitivity; label: string; title: string }[] = [
  { id: 'snappy', label: 'Snappy', title: 'Shorter pause after you stop speaking' },
  { id: 'natural', label: 'Natural', title: 'Balanced conversational pause' },
  { id: 'relaxed', label: 'Relaxed', title: 'Extra time to pause and think' },
];

export default function KitoTutorModal({ isOpen, context, onClose }: Props) {
  const {
    turnState,
    messages,
    interimTranscript,
    micLevel,
    micEnabled,
    voiceSupported,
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
  } = useKitoConversation({ isOpen, context });

  const [draft, setDraft] = useState('');
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, interimTranscript]);

  if (!isOpen) return null;

  const lang = context.language;
  const statusInfo = STATE_COPY[lang][turnState];
  const orbScale =
    turnState === 'listening'
      ? 1 + Math.min(0.22, micLevel * 0.28)
      : turnState === 'speaking'
        ? 1.06
        : 1;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    sendText(cleaned);
    setDraft('');
  }

  function handleClose() {
    endSession();
    onClose();
  }

  return (
    <div
      className="modal-backdrop kito-voice-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <section className="kito-voice-modal" role="dialog" aria-modal="true" aria-label="Talk with Kito">
        <header className="kito-voice-header">
          <div className="kito-voice-title">
            <span className="kito-voice-avatar" aria-hidden="true">🦉</span>
            <div>
              <strong>Kito Voice Tutor</strong>
              <small>
                {context.island.name} · {context.subjectName}
              </small>
            </div>
          </div>

          <div className="kito-voice-head-actions">
            <button
              type="button"
              className="kito-icon-btn"
              onClick={toggleMuteTts}
              title={isMutedTts ? 'Unmute Kito voice' : 'Mute Kito voice'}
              aria-label={isMutedTts ? 'Unmute Kito voice' : 'Mute Kito voice'}
            >
              {isMutedTts ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
            <button
              type="button"
              className="kito-icon-btn"
              onClick={resetConversation}
              title="Restart conversation"
              aria-label="Restart conversation"
            >
              <RotateCcw size={16} />
            </button>
            <button
              type="button"
              className="kito-icon-btn"
              onClick={handleClose}
              title="Close Kito"
              aria-label="Close Kito"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="kito-voice-stage">
          <button
            type="button"
            className={`kito-orb state-${turnState}`}
            style={{ transform: `scale(${orbScale.toFixed(3)})` }}
            onClick={() => {
              if (turnState === 'speaking' || turnState === 'thinking') {
                interrupt();
              } else if (turnState === 'paused') {
                togglePause();
              } else {
                toggleMic();
              }
            }}
            aria-label={
              turnState === 'speaking'
                ? 'Interrupt Kito and speak'
                : turnState === 'paused'
                  ? 'Resume conversation'
                  : 'Toggle microphone'
            }
          >
            <span className="kito-orb-ring" aria-hidden="true" />
            <span className="kito-orb-core" aria-hidden="true">
              {turnState === 'paused' ? '⏸️' : '🦉'}
            </span>
          </button>

          <div className="kito-state-copy">
            <strong className={`kito-state-badge state-${turnState}`}>{statusInfo.label}</strong>
            <p>{statusInfo.hint}</p>
          </div>

          <div className="kito-pace-switch" role="group" aria-label="Conversation pause length">
            <span>Pause:</span>
            {SENSITIVITY_OPTIONS.map(opt => (
              <button
                key={opt.id}
                type="button"
                className={pauseSensitivity === opt.id ? 'active' : ''}
                title={opt.title}
                onClick={() => setPauseSensitivity(opt.id)}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              className={`kito-headphones-btn ${handsFreeInterrupt ? 'active' : ''}`}
              title={
                handsFreeInterrupt
                  ? 'Headphones barge-in ON: speaking loudly interrupts Kito'
                  : 'Turn on if using headphones to interrupt Kito just by speaking'
              }
              onClick={() => setHandsFreeInterrupt(!handsFreeInterrupt)}
              aria-pressed={handsFreeInterrupt}
            >
              <Headphones size={12} />
              <span>{handsFreeInterrupt ? 'Barge-in' : 'Speaker safe'}</span>
            </button>
          </div>
        </div>

        {notice && <div className="kito-voice-notice">{notice}</div>}

        <div className="kito-transcript" aria-live="polite">
          {messages.map(msg => (
            <div key={msg.id} className={`kito-msg is-${msg.role} ${msg.interrupted ? 'is-interrupted' : ''}`}>
              <span className="kito-msg-author">{msg.role === 'kito' ? 'Kito' : 'You'}</span>
              <p>{msg.text}</p>
              {msg.interrupted && (
                <small className="kito-interrupted-tag">
                  {lang === 'sw' ? 'Ilkatizwa' : 'Interrupted'}
                </small>
              )}
            </div>
          ))}

          {interimTranscript && (
            <div className="kito-msg is-user is-interim">
              <span className="kito-msg-author">{lang === 'sw' ? 'Unasema…' : 'Listening…'}</span>
              <p>{interimTranscript}</p>
            </div>
          )}

          {turnState === 'thinking' && (
            <div className="kito-msg is-kito is-thinking" aria-label="Kito is thinking">
              <span className="kito-dots"><i /><i /><i /></span>
            </div>
          )}
          <div ref={transcriptEndRef} />
        </div>

        <div className="kito-quick-chips">
          {QUICK_PROMPTS[lang].map(prompt => (
            <button key={prompt} type="button" onClick={() => sendText(prompt)}>
              {prompt}
            </button>
          ))}
        </div>

        <div className="kito-voice-controls">
          <button
            type="button"
            className={`kito-ctrl-pill ${micEnabled && voiceSupported ? 'is-live' : ''}`}
            onClick={toggleMic}
            disabled={!voiceSupported}
            title={!voiceSupported ? 'Voice input not supported in this browser' : undefined}
          >
            {micEnabled && voiceSupported ? <Mic size={17} /> : <MicOff size={17} />}
            <span>{micEnabled && voiceSupported ? 'Mic on' : 'Mic off'}</span>
          </button>

          {(turnState === 'speaking' || turnState === 'thinking') && (
            <button type="button" className="kito-ctrl-pill is-interrupt" onClick={interrupt}>
              <Hand size={17} />
              <span>{lang === 'sw' ? 'Simama' : 'Interrupt'}</span>
            </button>
          )}

          <button
            type="button"
            className={`kito-ctrl-pill ${turnState === 'paused' ? 'is-resume' : ''}`}
            onClick={togglePause}
          >
            {turnState === 'paused' ? <Play size={17} /> : <Pause size={17} />}
            <span>{turnState === 'paused' ? (lang === 'sw' ? 'Endelea' : 'Resume') : (lang === 'sw' ? 'Sitisha' : 'Pause')}</span>
          </button>
        </div>

        <form className="kito-text-composer" onSubmit={handleSubmit}>
          <input
            type="text"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder={
              lang === 'sw'
                ? 'Au andika ujumbe kwa Kito…'
                : 'Or type to talk with Kito…'
            }
            aria-label="Message Kito"
          />
          <button type="submit" disabled={!draft.trim()} aria-label="Send message">
            <Send size={17} />
          </button>
        </form>
      </section>
    </div>
  );
}
