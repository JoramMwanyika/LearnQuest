import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Hand,
  Headphones,
  Keyboard,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  SlidersHorizontal,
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

const STATE_LABEL: Record<'en' | 'sw', Record<VoiceTurnState, string>> = {
  en: {
    idle: 'Ready',
    listening: 'Listening',
    thinking: 'Thinking',
    speaking: 'Speaking',
    paused: 'Paused',
  },
  sw: {
    idle: 'Tayari',
    listening: 'Nasikiliza',
    thinking: 'Nafikiria',
    speaking: 'Anaongea',
    paused: 'Imesitishwa',
  },
};

const SENSITIVITY_OPTIONS: { id: PauseSensitivity; label: string }[] = [
  { id: 'snappy', label: 'Fast' },
  { id: 'natural', label: 'Natural' },
  { id: 'relaxed', label: 'Slow' },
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
  const [showTranscript, setShowTranscript] = useState(false);
  const [showTyping, setShowTyping] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (showTranscript) {
      transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, interimTranscript, showTranscript]);

  useEffect(() => {
    if (showTyping) {
      inputRef.current?.focus();
    }
  }, [showTyping]);

  // If browser lacks mic support, reveal the typing bar automatically
  useEffect(() => {
    if (isOpen && !voiceSupported) {
      setShowTyping(true);
    }
  }, [isOpen, voiceSupported]);

  if (!isOpen) return null;

  const lang = context.language;
  const label = STATE_LABEL[lang][turnState];
  const lastKitoMsg = [...messages].reverse().find(m => m.role === 'kito');

  const orbScale =
    turnState === 'listening'
      ? 1 + Math.min(0.24, micLevel * 0.34)
      : turnState === 'speaking'
        ? 1.07
        : 1;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    sendText(cleaned);
    setDraft('');
  }

  function handleClose() {
    setShowSettings(false);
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
      <section
        className={`kito-voice-modal ${showTranscript ? 'has-transcript' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Kito"
        onClick={() => showSettings && setShowSettings(false)}
      >
        {/* Minimal top bar */}
        <header className="kito-min-header">
          <div className="kito-min-brand">
            <span className="kito-min-dot" data-state={turnState} aria-hidden="true" />
            <strong>Kito</strong>
            <span
              className={`kito-source-pill ${lastKitoMsg?.source === 'ai-live' ? 'is-cloud' : 'is-offline'}`}
              title={
                lastKitoMsg?.source === 'ai-live'
                  ? lang === 'sw'
                    ? 'Majibu ya mtandaoni (Amazon Bedrock)'
                    : 'Online reply (Amazon Bedrock)'
                  : lang === 'sw'
                    ? 'Inatumia vidokezo na mifano ya offline'
                    : 'Using offline hints & analogies'
              }
            >
              {lastKitoMsg?.source === 'ai-live'
                ? lang === 'sw' ? 'Wingu · Bedrock' : 'Cloud · Bedrock'
                : lang === 'sw' ? 'Vidokezo Offline' : 'Offline Hints'}
            </span>
          </div>

          <div className="kito-min-actions">
            <button
              type="button"
              className={`kito-icon-btn ${showTranscript ? 'is-active' : ''}`}
              onClick={() => setShowTranscript(v => !v)}
              aria-label="Chat history"
              title="Chat history"
            >
              <MessageSquare size={16} />
            </button>

            <div className="kito-settings-wrap" onClick={e => e.stopPropagation()}>
              <button
                type="button"
                className={`kito-icon-btn ${showSettings ? 'is-active' : ''}`}
                onClick={() => setShowSettings(v => !v)}
                aria-label="Voice settings"
                title="Voice settings"
              >
                <SlidersHorizontal size={16} />
              </button>

              {showSettings && (
                <div className="kito-settings-popover" role="menu">
                  <div className="kito-pop-row">
                    <span>Pace</span>
                    <div className="kito-pop-pills">
                      {SENSITIVITY_OPTIONS.map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          className={pauseSensitivity === opt.id ? 'active' : ''}
                          onClick={() => setPauseSensitivity(opt.id)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`kito-pop-toggle ${handsFreeInterrupt ? 'active' : ''}`}
                    onClick={() => setHandsFreeInterrupt(!handsFreeInterrupt)}
                    aria-pressed={handsFreeInterrupt}
                  >
                    <Headphones size={14} />
                    <span>{handsFreeInterrupt ? 'Headphones barge-in' : 'Speaker safe'}</span>
                  </button>

                  <button
                    type="button"
                    className="kito-pop-toggle"
                    onClick={() => {
                      resetConversation();
                      setShowSettings(false);
                    }}
                  >
                    <RotateCcw size={14} />
                    <span>Restart</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="kito-icon-btn"
              onClick={toggleMuteTts}
              aria-label={isMutedTts ? 'Unmute' : 'Mute'}
              title={isMutedTts ? 'Unmute' : 'Mute'}
            >
              {isMutedTts ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>

            <button
              type="button"
              className="kito-icon-btn"
              onClick={handleClose}
              aria-label="Close"
              title="Close"
            >
              <X size={17} />
            </button>
          </div>
        </header>

        {/* Hero orb stage */}
        <div className="kito-hero-stage">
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
            aria-label={label}
          >
            <span className="kito-orb-wave wave-1" aria-hidden="true" />
            <span className="kito-orb-wave wave-2" aria-hidden="true" />
            <span className="kito-orb-ring" aria-hidden="true" />
            <span className="kito-orb-core" aria-hidden="true">
              {turnState === 'paused' ? (
                <Pause size={30} strokeWidth={2.4} />
              ) : (
                <span className="kito-orb-owl">🦉</span>
              )}
            </span>
          </button>

          <span className={`kito-min-status state-${turnState}`}>{label}</span>

          {/* Minimal live caption (only while speaking/listening/muted) */}
          {!showTranscript && (
            <div className="kito-live-caption" aria-live="polite">
              {interimTranscript ? (
                <p className="caption-user">{interimTranscript}</p>
              ) : turnState === 'thinking' ? (
                <span className="kito-dots"><i /><i /><i /></span>
              ) : isMutedTts && lastKitoMsg ? (
                <p className="caption-kito">{lastKitoMsg.text}</p>
              ) : null}
            </div>
          )}

          {notice && <div className="kito-min-notice">{notice}</div>}
        </div>

        {/* Collapsible transcript */}
        {showTranscript && (
          <div className="kito-transcript" aria-live="polite">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`kito-msg is-${msg.role} ${msg.interrupted ? 'is-interrupted' : ''}`}
              >
                <p>{msg.text}</p>
              </div>
            ))}
            {interimTranscript && (
              <div className="kito-msg is-user is-interim">
                <p>{interimTranscript}</p>
              </div>
            )}
            <div ref={transcriptEndRef} />
          </div>
        )}

        {/* Optional sleek typing bar */}
        {showTyping && (
          <form className="kito-text-composer" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder={lang === 'sw' ? 'Andika hapa…' : 'Message Kito…'}
              aria-label="Message Kito"
            />
            <button type="submit" disabled={!draft.trim()} aria-label="Send">
              <Send size={16} />
            </button>
          </form>
        )}

        {/* Clean icon-only bottom dock */}
        <footer className="kito-min-dock">
          <button
            type="button"
            className={`kito-dock-btn ${micEnabled && voiceSupported ? 'is-mic-on' : 'is-mic-off'}`}
            onClick={toggleMic}
            disabled={!voiceSupported}
            aria-label={micEnabled ? 'Mute mic' : 'Unmute mic'}
            title={micEnabled ? 'Mute mic' : 'Unmute mic'}
          >
            {micEnabled && voiceSupported ? <Mic size={21} /> : <MicOff size={21} />}
          </button>

          {turnState === 'speaking' || turnState === 'thinking' ? (
            <button
              type="button"
              className="kito-dock-btn is-stop"
              onClick={interrupt}
              aria-label="Stop"
              title="Stop"
            >
              <Hand size={21} />
            </button>
          ) : (
            <button
              type="button"
              className={`kito-dock-btn ${turnState === 'paused' ? 'is-resume' : ''}`}
              onClick={togglePause}
              aria-label={turnState === 'paused' ? 'Resume' : 'Pause'}
              title={turnState === 'paused' ? 'Resume' : 'Pause'}
            >
              {turnState === 'paused' ? <Play size={20} /> : <Pause size={20} />}
            </button>
          )}

          <button
            type="button"
            className={`kito-dock-btn ${showTyping ? 'is-active' : ''}`}
            onClick={() => setShowTyping(v => !v)}
            aria-label="Type"
            title="Type"
          >
            <Keyboard size={20} />
          </button>
        </footer>
      </section>
    </div>
  );
}
