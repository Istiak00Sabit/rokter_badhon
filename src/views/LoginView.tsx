import React, { useState } from 'react';
import { AtSign, ChevronDown, Eye, EyeOff, Lock, ClipboardCheck, HeartHandshake } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { BloodDropParticles } from '../components/BloodDropParticles';
import { sanitizeImageUrl } from '../lib/urlSecurity';
import { roleLabel } from '../lib/translations';
import crimsonDropArt from '../assets/images/crimson_drop_art_1798487075508.jpg';
import heroBanner from '../assets/images/blood_hero_banner_1798487077233.jpg';

interface LoginViewProps {
  onOpenRegistration: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onOpenRegistration }) => {
  const { t, language, login, loginAsUser, demoUsers, signInWithGoogle, heroImageUrl } = useApp();
  const activeHeroBanner = sanitizeImageUrl(heroImageUrl) ?? heroBanner;
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showDemoAccess, setShowDemoAccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorKey(null);
    setGoogleError(null);
    setIsSubmitting(true);
    const result = await login(identifier, password);
    setIsSubmitting(false);
    if (!result.ok) {
      if (result.error) {
        setGoogleError(result.error);
      } else if (result.errorKey) {
        setErrorKey(result.errorKey);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorKey(null);
    setGoogleError(null);
    setIsGoogleLoading(true);
    const result = await signInWithGoogle();
    setIsGoogleLoading(false);
    if (!result.ok && result.error) {
      setGoogleError(result.error);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4F3] flex flex-col lg:flex-row">
      {/* Left / Top Signature Crimson Showcase */}
      <section className="relative crimson-hero-bg text-white rounded-b-[32px] lg:rounded-b-none lg:w-[46%] xl:w-[48%] flex flex-col justify-between px-6 sm:px-10 pt-safe pb-10 lg:py-12 overflow-hidden shrink-0">
        {/* Background editorial photography scrim on desktop */}
        <img
          src={activeHeroBanner}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="hidden lg:block absolute inset-0 w-full h-full object-cover opacity-22 mix-blend-luminosity pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute inset-0 bg-gradient-to-t from-[#5C080F]/95 via-[#8F111B]/72 to-[#9E1420]/70 pointer-events-none"
        />
        <BloodDropParticles tall />

        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between pt-4 lg:pt-0">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white/90">
            <HeartHandshake className="w-4 h-4 shrink-0" />
            <span className="truncate">{t('org_location')}</span>
          </div>
          <LanguageSwitch onPrimary />
        </div>

        {/* Center Brand Anchor */}
        <div className="relative z-10 flex flex-col items-center lg:items-start text-center lg:text-left mt-8 lg:my-auto animate-fade-up">
          <div className="w-[92px] h-[92px] lg:w-[104px] lg:h-[104px] rounded-[26px] overflow-hidden shadow-[0_18px_40px_rgba(32,0,4,0.42)] ring-2 ring-white/25 mb-5 animate-gentle-float bg-[#8F111B]">
            <img
              src={crimsonDropArt}
              alt={t('app_name')}
              className="w-full h-full object-cover"
            />
          </div>

          <h1 className="text-[30px] sm:text-[34px] lg:text-[42px] font-extrabold tracking-tight leading-[1.15]">
            {t('app_name')}
          </h1>
          <p className="text-sm sm:text-base lg:text-lg text-white/90 mt-2.5 max-w-md leading-relaxed">
            {t('tagline')}
          </p>

          {/* Animated ECG lifeline signature */}
          <svg
            aria-hidden="true"
            viewBox="0 0 440 52"
            fill="none"
            className="w-full max-w-sm h-10 mt-5 opacity-80"
          >
            <path
              d="M0 28 H125 L142 28 L156 10 L172 44 L188 6 L202 38 L216 28 H440"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M0 28 H125 L142 28 L156 10 L172 44 L188 6 L202 38 L216 28 H440"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-lifeline"
            />
          </svg>
        </div>

        {/* Bottom quiet civic note on desktop */}
        <div className="relative z-10 hidden lg:flex items-center gap-3 text-xs text-white/75 pt-6 border-t border-white/15">
          <span>{language === 'bn' ? 'স্বেচ্ছায় রক্তদান নেটওয়ার্ক' : 'Voluntary Donor Network'}</span>
          <span aria-hidden="true">·</span>
          <span>{language === 'bn' ? 'জরুরি রক্তের অনুরোধ' : 'Emergency Blood Requests'}</span>
          <span aria-hidden="true">·</span>
          <span>{language === 'bn' ? 'ঘাটাইল, টাঙ্গাইল' : 'Ghatail, Tangail'}</span>
        </div>
      </section>

      {/* Right / Bottom Form Section */}
      <section className="flex-1 flex items-center justify-center px-5 py-8 sm:px-8 lg:px-14">
        <div className="w-full max-w-md animate-fade-up-delay-1">
          <div className="surface-card rounded-[24px] p-6 sm:p-8 border border-[#181314]/5">
            <h2 className="text-2xl font-bold text-[#181314] tracking-tight">
              {t('login_title')}
            </h2>
            <p className="text-sm text-[#635B5C] mt-1.5 leading-relaxed">{t('login_subtitle')}</p>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isGoogleLoading}
                className="w-full h-12 rounded-xl bg-white border border-[#181314]/15 hover:border-[#C81E2B]/40 hover:bg-[#FDE8EA]/25 text-[#181314] text-sm font-semibold flex items-center justify-center gap-3 transition-all active:scale-[0.985] disabled:opacity-60 cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>
                  {isGoogleLoading
                    ? t('loading')
                    : language === 'bn'
                      ? 'Google দিয়ে লগইন করুন'
                      : 'Sign in with Google'}
                </span>
              </button>
              {googleError && (
                <div className="mt-2.5 w-full rounded-xl bg-[#FDE8EA] px-3.5 py-2.5 text-xs text-[#8F111B] break-words">
                  {googleError}
                </div>
              )}
              <div className="my-5 flex items-center gap-3 text-xs text-[#635B5C]">
                <span className="h-px flex-1 bg-[#181314]/10" />
                <span>{language === 'bn' ? 'অথবা স্থানীয় প্রিভিউ' : 'or local preview'}</span>
                <span className="h-px flex-1 bg-[#181314]/10" />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-sm font-medium text-[#181314] mb-1.5"
                >
                  {t('email_or_phone')}
                </label>
                <div className="relative">
                  <AtSign className="h-4.5 w-4.5 text-[#C81E2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-xl bg-[#F7F4F3]/70 border border-[#181314]/12 pl-11 pr-4 py-3.5 text-[#181314] placeholder:text-[#635B5C]/50 focus:bg-white focus:outline-none focus:border-[#C81E2B] focus:ring-2 focus:ring-[#C81E2B]/15 transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[#181314] mb-1.5"
                >
                  {t('password')}
                </label>
                <div className="relative">
                  <Lock className="h-4.5 w-4.5 text-[#C81E2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl bg-[#F7F4F3]/70 border border-[#181314]/12 pl-11 pr-12 py-3.5 text-[#181314] placeholder:text-[#635B5C]/50 focus:bg-white focus:outline-none focus:border-[#C81E2B] focus:ring-2 focus:ring-[#C81E2B]/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-lg flex items-center justify-center text-[#635B5C] hover:text-[#181314] hover:bg-black/5 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                  </button>
                </div>
              </div>

              {errorKey && (
                <div className="w-full rounded-xl bg-[#FDE8EA] px-3.5 py-3 text-sm text-[#8F111B]">
                  {t(errorKey)}
                </div>
              )}

              {(errorKey === 'registration_login_pending' ||
                errorKey === 'registration_login_rejected') && (
                <button
                  type="button"
                  onClick={onOpenRegistration}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#C81E2B] hover:underline cursor-pointer"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  {t('registration_view_status')}
                </button>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="blood-hover-btn w-full h-[52px] rounded-xl crimson-hero-bg hover:brightness-105 text-white text-base font-bold transition-all active:scale-[0.985] shadow-[0_10px_24px_-10px_rgba(143,17,27,0.65)] disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? t('loading') : t('login')}
              </button>
            </form>

            <div className="mt-5 text-center text-sm text-[#181314]">
              <span>{t('new_user')}</span>{' '}
              <button
                type="button"
                onClick={onOpenRegistration}
                className="font-semibold text-[#C81E2B] hover:underline cursor-pointer"
              >
                {t('register')}
              </button>
            </div>
          </div>

          {/* Collapsible Role Preview Quick Sign-in for offline evaluation */}
          <div className="mt-6 pt-5 border-t border-[#181314]/8">
            <button
              type="button"
              onClick={() => setShowDemoAccess((v) => !v)}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-[#635B5C] hover:text-[#181314] cursor-pointer py-1 transition-colors"
              aria-expanded={showDemoAccess}
            >
              <span>
                {language === 'bn'
                  ? 'অফলাইন ডেমো প্রিভিউ (শুধু দেখার জন্য)'
                  : 'Offline Demo Preview (local only)'}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showDemoAccess ? 'rotate-180' : ''}`}
              />
            </button>
            {showDemoAccess && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {demoUsers.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => loginAsUser(user.id)}
                    className="text-left rounded-xl bg-white border border-[#181314]/8 hover:border-[#C81E2B]/35 hover:bg-[#FDE8EA]/25 px-3.5 py-2.5 transition-all active:scale-[0.98] cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                  >
                    <p className="text-xs font-bold text-[#C81E2B] truncate">
                      {roleLabel(language, user.accessRole)}
                    </p>
                    <p className="text-xs text-[#181314] font-medium truncate mt-0.5">{user.name}</p>
                    <p className="text-[11px] text-[#635B5C] font-mono tabular-nums">{user.phone}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-[#635B5C]">
            © {t('org_name')} {new Date().getFullYear()}
          </p>
        </div>
      </section>
    </div>
  );
};
