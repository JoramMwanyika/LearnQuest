import { useState, type FormEvent } from 'react';
import { getGen3Client, isGen3Configured } from '../cloud/gen3Client';
import {
  Check,
  Cloud,
  Compass,
  Globe,
  GraduationCap,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  MapPin,
  RefreshCw,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { Language, LocalUserProfile } from '../types';

interface Props {
  isOpen: boolean;
  existingProfile: LocalUserProfile | null;
  isCloudSignedIn: boolean;
  initialLanguage: Language;
  initialGrade: number;
  allowClose?: boolean;
  onSave: (details: {
    displayName: string;
    email?: string;
    cloudLinked?: boolean;
    grade: number;
    preferredLanguage: Language;
    avatar: string;
    schoolOrTown?: string;
  }) => Promise<void> | void;
  onCloudSynced: () => Promise<void> | void;
  onClose?: () => void;
}

type ModalMode = 'signup' | 'signin' | 'verify';

const AVATAR_OPTIONS = ['🧑🏽‍🎓', '👩🏽‍🚀', '🧑🏾‍🔬', '🦸🏽', '🦊', '🦁', '🦉', '🧭'];

export default function RegistrationModal({
  isOpen,
  existingProfile,
  isCloudSignedIn,
  initialLanguage,
  initialGrade,
  allowClose = false,
  onSave,
  onCloudSynced,
  onClose,
}: Props) {
  const [mode, setMode] = useState<ModalMode>('signup');
  const [displayName, setDisplayName] = useState(existingProfile?.displayName ?? '');
  const [email, setEmail] = useState(existingProfile?.email ?? '');
  const [password, setPassword] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [grade, setGrade] = useState(existingProfile?.grade ?? initialGrade);
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(
    existingProfile?.preferredLanguage ?? initialLanguage
  );
  const [avatar, setAvatar] = useState(existingProfile?.avatar ?? AVATAR_OPTIONS[0]);
  const [schoolOrTown, setSchoolOrTown] = useState(existingProfile?.schoolOrTown ?? '');
  const [parentConsent, setParentConsent] = useState(Boolean(existingProfile));
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const isSw = preferredLanguage === 'sw';
  const isEditing = Boolean(existingProfile);

  async function handleSignupOrSave(e: FormEvent) {
    e.preventDefault();
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError(
        isSw
          ? 'Tafadhali weka jina lako (angalau herufi 2).'
          : 'Please enter your name (at least 2 characters).'
      );
      return;
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(
        isSw ? 'Tafadhali weka barua pepe sahihi.' : 'Please enter a valid email address.'
      );
      return;
    }

    if (password && !trimmedEmail) {
      setError(
        isSw
          ? 'Weka barua pepe ili kuunda akaunti ya wingu.'
          : 'Please enter your email to create a cloud account.'
      );
      return;
    }

    if (password && password.length < 8) {
      setError(
        isSw
          ? 'Nenosiri lazima liwe na angalau herufi 8.'
          : 'Password must be at least 8 characters.'
      );
      return;
    }

    setError('');
    setInfo('');
    setBusy(true);

    try {
      // Save local profile first so offline play & name personalization work immediately
      await onSave({
        displayName: trimmedName,
        email: trimmedEmail || undefined,
        cloudLinked: isCloudSignedIn,
        grade,
        preferredLanguage,
        avatar,
        schoolOrTown: schoolOrTown.trim() || undefined,
      });

      // If user also provided a password & email while online and Gen 3 backend is configured, register via backend.auth
      const gen3 = getGen3Client();
      if (password && trimmedEmail && navigator.onLine && !isCloudSignedIn && gen3) {
        const { data, error: signUpErr } = await gen3.auth.signUp.email({
          email: trimmedEmail,
          password,
          name: trimmedName,
        });

        if (signUpErr) {
          if (signUpErr.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
            setError(
              isSw
                ? 'Barua pepe hii tayari ina akaunti. Jaribu kuingia (Sign In).'
                : 'An account with this email already exists. Switch to Sign In to log in and sync.'
            );
          } else if (signUpErr.code === 'PASSWORD_TOO_SHORT') {
            setError(
              isSw
                ? 'Nenosiri lazima liwe na angalau herufi 8.'
                : 'Password must be at least 8 characters.'
            );
          } else {
            setError(signUpErr.message || (isSw ? 'Usajili umeshindwa.' : 'Could not complete registration.'));
          }
          return;
        }

        if (!data?.session) {
          setInfo(
            isSw
              ? `Tumetuma kiungo cha uthibitisho kwenda ${trimmedEmail}. Bonyeza kiungo hicho kisha uingie.`
              : `We sent a verification link to ${trimmedEmail}. Open the link in your email, then sign in.`
          );
          setMode('verify');
          return;
        }

        await onCloudSynced();
      } else if (isCloudSignedIn && navigator.onLine && isGen3Configured()) {
        await onCloudSynced();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete registration.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const gen3 = getGen3Client();
    if (!gen3) {
      setError(isSw ? 'Huduma ya wingu haipatikani sasa.' : 'Cloud backend is not configured.');
      return;
    }

    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (password && trimmedEmail) {
        const { data, error: signInErr } = await gen3.auth.signIn.email({
          email: trimmedEmail,
          password,
        });
        if (!signInErr && data?.session) {
          await onSave({
            displayName: displayName.trim() || trimmedEmail.split('@')[0],
            email: trimmedEmail,
            cloudLinked: true,
            grade,
            preferredLanguage,
            avatar,
            schoolOrTown: schoolOrTown.trim() || undefined,
          });
          await onCloudSynced();
          return;
        }
      }
      await gen3.auth.resendVerificationEmail({ email: trimmedEmail });
      setInfo(
        isSw
          ? `Tumetuma tena kiungo cha uthibitisho kwenda ${trimmedEmail}.`
          : `Verification email re-sent to ${trimmedEmail}. Click the link, then sign in.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend verification email.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError(
        isSw ? 'Weka barua pepe na nenosiri lako.' : 'Enter both your email and password.'
      );
      return;
    }
    if (!navigator.onLine) {
      setError(
        isSw
          ? 'Huna intaneti sasa. Unganisha intaneti ili kuingia na kurejesha data.'
          : 'You are offline. Connect to the internet to sign in and restore your data.'
      );
      return;
    }
    const gen3 = getGen3Client();
    if (!gen3) {
      setError(
        isSw
          ? 'Huduma ya wingu haijasanidiwa kwenye mazingira haya. Endelea kama mgeni.'
          : 'Cloud backend is not configured yet. You can keep playing offline as a guest.'
      );
      return;
    }

    setError('');
    setInfo('');
    setBusy(true);
    try {
      const { error: signInErr } = await gen3.auth.signIn.email({
        email: trimmedEmail,
        password,
      });
      if (signInErr) {
        if (signInErr.code === 'INVALID_EMAIL_OR_PASSWORD') {
          setError(
            isSw
              ? 'Barua pepe au nenosiri si sahihi.'
              : 'Incorrect email or password.'
          );
        } else if (/verify|EMAIL_NOT_VERIFIED/i.test(`${signInErr.code ?? ''} ${signInErr.message ?? ''}`)) {
          await gen3.auth.resendVerificationEmail({ email: trimmedEmail });
          setInfo(
            isSw
              ? `Akaunti yako haijathibitishwa. Tumetuma kiungo kipya kwenda ${trimmedEmail}.`
              : `Please verify your email first — we sent a new link to ${trimmedEmail}.`
          );
          setMode('verify');
        } else {
          setError(signInErr.message || (isSw ? 'Kuingia kumeshindwa.' : 'Sign in failed.'));
        }
        return;
      }

      // Do NOT overwrite the remote cloud profile with empty/default form values.
      // Let onCloudSynced() pull the saved profile, gems, badges, and progress first.
      await onCloudSynced();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed. Check your email and password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop register-backdrop"
      onMouseDown={e => {
        if (allowClose && e.target === e.currentTarget) onClose?.();
      }}
    >
      <section
        className="cloud-modal register-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-modal-title"
      >
        {allowClose && onClose && (
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X />
          </button>
        )}

        <div className="eyebrow">
          <Compass size={15} />{' '}
          {isEditing
            ? isSw ? 'WASIFU NA USAWAZISHAJI' : 'EXPLORER PROFILE & SYNC'
            : isSw ? 'KARIBU LEARNQUEST · KIFAA KIPYA' : 'WELCOME TO LEARNQUEST · NEW DEVICE'}
        </div>

        <h2 id="register-modal-title">
          {mode === 'verify'
            ? isSw ? 'Thibitisha barua pepe yako' : 'Verify your email'
            : mode === 'signin'
              ? isSw ? 'Ingia na urejeshe safari yako' : 'Sign in & sync your progress'
              : isEditing
                ? isSw ? 'Sasisha maelezo yako' : 'Your Explorer Profile'
                : isSw ? 'Jisajili kuanza safari yako' : 'Create your Explorer profile'}
        </h2>

        {mode !== 'verify' && (
          <div className="register-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => { setMode('signup'); setError(''); setInfo(''); }}
            >
              <Sparkles size={14} /> {isEditing ? (isSw ? 'Wasifu' : 'Profile') : (isSw ? 'Jisajili (Mpya)' : 'Sign Up')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              className={mode === 'signin' ? 'active' : ''}
              onClick={() => { setMode('signin'); setError(''); setInfo(''); }}
            >
              <LogIn size={14} /> {isSw ? 'Ingia & Sawazisha' : 'Sign In & Sync'}
            </button>
          </div>
        )}

        {info && <div className="feedback">{info}</div>}

        {mode === 'verify' ? (
          <form className="register-form" onSubmit={e => void handleVerifyCode(e)}>
            <div className="register-field">
              <label htmlFor="verify-code-input">
                <KeyRound size={15} /> {isSw ? 'Namba ya uthibitisho' : 'Verification code'}
              </label>
              <input
                id="verify-code-input"
                type="text"
                inputMode="numeric"
                autoFocus
                value={verifyCode}
                onChange={e => setVerifyCode(e.target.value)}
                placeholder="123456"
              />
            </div>

            {error && <div className="feedback wrong">{error}</div>}

            <button type="submit" className="primary-button register-submit-btn" disabled={busy}>
              <Check size={18} />
              <span>{busy ? 'Verifying…' : 'Verify & Sync Account'}</span>
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={() => void getGen3Client()?.auth.resendVerificationEmail({ email: email.trim() }).then(() => setInfo(isSw ? 'Kiungo kipya kimetumwa!' : 'New verification link sent!'))}
            >
              Resend code
            </button>
          </form>
        ) : mode === 'signin' ? (
          <form className="register-form" onSubmit={e => void handleSignIn(e)}>
            <p className="register-sub">
              {isSw
                ? 'Ingia kwa barua pepe yako ili kurejesha XP, visiwa na wasifu wako kwenye kifaa hiki.'
                : 'Sign in with your LearnQuest email to restore your profile, XP, and islands on this device.'}
            </p>

            <div className="register-field">
              <label htmlFor="signin-email-input">
                <Mail size={15} /> {isSw ? 'Barua pepe' : 'Email'}
              </label>
              <input
                id="signin-email-input"
                type="email"
                autoFocus
                value={email}
                onChange={e => { setEmail(e.target.value); setError(''); }}
                placeholder="student@example.com"
                required
              />
            </div>

            <div className="register-field">
              <label htmlFor="signin-password-input">
                <Lock size={15} /> {isSw ? 'Nenosiri' : 'Password'}
              </label>
              <input
                id="signin-password-input"
                type="password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                placeholder="••••••••"
                required
              />
            </div>

            {error && <div className="feedback wrong">{error}</div>}

            <button type="submit" className="primary-button register-submit-btn" disabled={busy}>
              <LogIn size={18} />
              <span>{busy ? 'Signing in & syncing…' : isSw ? 'Ingia & Rejesha Data' : 'Sign In & Restore Data'}</span>
            </button>
          </form>
        ) : (
          <form className="register-form" onSubmit={e => void handleSignupOrSave(e)}>
            {isCloudSignedIn && (
              <div className="register-cloud-banner">
                <span><Cloud size={15} /> Cloud sync connected{email ? ` (${email})` : ''}</span>
                <div className="register-cloud-actions">
                  <button type="button" onClick={() => void onCloudSynced()} disabled={busy}>
                    <RefreshCw size={13} /> Sync now
                  </button>
                  <button type="button" onClick={() => void getGen3Client()?.auth.signOut()}>
                    Sign out
                  </button>
                </div>
              </div>
            )}

            <div className="register-two-col">
              <div className="register-field">
                <label htmlFor="explorer-name-input">
                  <User size={15} /> {isSw ? 'Jina lako' : 'Your Name'}
                </label>
                <input
                  id="explorer-name-input"
                  type="text"
                  maxLength={32}
                  autoFocus
                  value={displayName}
                  onChange={e => { setDisplayName(e.target.value); if (error) setError(''); }}
                  placeholder={isSw ? 'Mfano: Amina, Juma…' : 'e.g. Amina, Baraka…'}
                  required
                />
              </div>

              <div className="register-field">
                <label htmlFor="explorer-email-input">
                  <Mail size={15} /> {isSw ? 'Barua pepe' : 'Email'}
                </label>
                <input
                  id="explorer-email-input"
                  type="email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); if (error) setError(''); }}
                  placeholder="student@example.com"
                />
              </div>
            </div>

            {!isCloudSignedIn && (
              <div className="register-field">
                <label htmlFor="explorer-password-input">
                  <Lock size={15} />{' '}
                  {isSw
                    ? 'Nenosiri la Wingu (si lazima — kwa kusawazisha vifaa)'
                    : 'Cloud Password (optional — add to sync across devices)'}
                </label>
                <input
                  id="explorer-password-input"
                  type="password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); if (error) setError(''); }}
                  placeholder={isSw ? 'Angalau herufi 8' : 'Min 8 characters (leave blank for local only)'}
                />
              </div>
            )}

            <div className="register-field">
              <label>{isSw ? 'Picha yako' : 'Choose your avatar'}</label>
              <div className="register-avatar-row" role="radiogroup" aria-label="Avatar">
                {AVATAR_OPTIONS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    className={`register-avatar-btn ${avatar === emoji ? 'active' : ''}`}
                    onClick={() => setAvatar(emoji)}
                    aria-pressed={avatar === emoji}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div className="register-two-col">
              <div className="register-field">
                <label>
                  <GraduationCap size={15} /> {isSw ? 'Darasa' : 'Grade'}
                </label>
                <div className="register-pill-row">
                  {[7, 8, 9].map(g => (
                    <button
                      key={g}
                      type="button"
                      className={`register-pill ${grade === g ? 'active' : ''}`}
                      onClick={() => {
                        if (g > 7) {
                          setInfo(
                            isSw
                              ? `Maudhui ya Darasa ${g}: Kipengele kinakuja hivi karibuni!`
                              : `Grade ${g} content: Feature coming soon!`
                          );
                          return;
                        }
                        setGrade(g);
                        setInfo('');
                      }}
                    >
                      {g > 7 ? `🔒 ${isSw ? `Darasa ${g}` : `Grade ${g}`}` : isSw ? `Darasa ${g}` : `Grade ${g}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="register-field">
                <label>
                  <Globe size={15} /> {isSw ? 'Lugha' : 'Language'}
                </label>
                <div className="register-pill-row">
                  <button
                    type="button"
                    className={`register-pill ${preferredLanguage === 'en' ? 'active' : ''}`}
                    onClick={() => setPreferredLanguage('en')}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    className={`register-pill ${preferredLanguage === 'sw' ? 'active' : ''}`}
                    onClick={() => setPreferredLanguage('sw')}
                  >
                    Kiswahili
                  </button>
                </div>
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="explorer-school-input">
                <MapPin size={15} /> {isSw ? 'Shule au Mji (si lazima)' : 'School or Town (optional)'}
              </label>
              <input
                id="explorer-school-input"
                type="text"
                maxLength={48}
                value={schoolOrTown}
                onChange={e => setSchoolOrTown(e.target.value)}
                placeholder={isSw ? 'Mfano: Shule ya Upili ya Tumaini' : 'e.g. Kilimani Junior School'}
              />
            </div>

            <div
              className="register-field"
              style={{
                background: 'rgba(14, 135, 192, 0.08)',
                border: '1px solid rgba(14, 135, 192, 0.28)',
                borderRadius: '12px',
                padding: '10px 12px',
                fontSize: '0.82rem',
                lineHeight: 1.4,
              }}
            >
              <strong style={{ display: 'block', marginBottom: '4px' }}>
                {isSw ? 'Ilani ya Faragha na Idhini ya Mzazi' : 'Privacy Notice & Parent/Guardian Consent'}
              </strong>
              <p style={{ margin: '0 0 8px', opacity: 0.88 }}>
                {isSw
                  ? 'LearnQuest huhifadhi jina, darasa, lugha na maendeleo kwenye kifaa hiki. Barua pepe hutumika tu ukiunda akaunti ya wingu. Hatutangazi wala kuuza taarifa za watoto. (Kagua kulingana na Sheria ya Ulinzi wa Data ya Kenya.)'
                  : 'LearnQuest stores your display name, grade, language, and progress on this device. Email is only used if you create an optional cloud account to sync progress. We do not sell data or show ads. (Flagged for review against Kenya’s Data Protection Act.)'}
              </p>
              <label
                htmlFor="parent-consent-checkbox"
                style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontWeight: 600 }}
              >
                <input
                  id="parent-consent-checkbox"
                  type="checkbox"
                  checked={parentConsent}
                  onChange={e => setParentConsent(e.target.checked)}
                  style={{ marginTop: '3px', width: '16px', height: '16px', flexShrink: 0 }}
                />
                <span>
                  {isSw
                    ? 'Mimi ni mzazi/mlezi (au nimepata idhini yao) kuhifadhi taarifa hizi kwa ajili ya kujifunza.'
                    : 'I am a parent/guardian (or have their permission) to save these details for learning.'}
                </span>
              </label>
            </div>

            {error && <div className="feedback wrong">{error}</div>}

            <button
              type="submit"
              className="primary-button register-submit-btn"
              disabled={busy || (!isEditing && !parentConsent)}
            >
              {isEditing ? <Check size={18} /> : <Sparkles size={18} />}
              <span>
                {busy
                  ? isSw ? 'Inahifadhi…' : 'Saving…'
                  : password
                    ? isSw ? 'Sajili & Unganisha Wingu' : 'Sign Up & Sync Cloud'
                    : isEditing
                      ? isSw ? 'Hifadhi Mabadiliko' : 'Save Profile'
                      : isSw ? 'Anza Safari Yangu' : 'Save & Start Exploring'}
              </span>
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
