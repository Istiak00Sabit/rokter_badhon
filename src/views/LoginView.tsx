import React, { useState } from 'react';
import { AtSign, Droplet, Eye, EyeOff, Lock, ClipboardCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { roleLabel } from '../lib/translations';

interface LoginViewProps {
  onOpenRegistration: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onOpenRegistration }) => {
  const { t, language, login, loginAsUser, demoUsers } = useApp();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorKey(null);
    setIsSubmitting(true);
    const result = login(identifier, password);
    setIsSubmitting(false);
    if (!result.ok && result.errorKey) {
      setErrorKey(result.errorKey);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col lg:flex-row">
      {/* Left / Top Crimson Hero Brand Section */}
      <div className="relative bg-[#E53935] text-white rounded-b-[40px] lg:rounded-b-none lg:w-[44%] xl:w-[46%] flex flex-col items-center justify-center px-8 py-14 lg:py-20 shrink-0">
        <div className="absolute top-4 right-4">
          <LanguageSwitch onPrimary />
        </div>
        <div className="w-[90px] h-[90px] rounded-full bg-white/20 flex items-center justify-center mb-4">
          <Droplet className="w-12 h-12 text-white fill-white" />
        </div>
        <h1 className="text-[28px] lg:text-[34px] font-bold text-center leading-tight">
          {t('app_name')}
        </h1>
        <p className="text-sm lg:text-base text-white/95 mt-1.5 text-center">
          {t('org_location')}
        </p>
        <p className="hidden lg:block text-sm text-white/80 mt-6 max-w-sm text-center leading-relaxed">
          {t('tagline')}
        </p>
      </div>

      {/* Right / Bottom Form Section */}
      <div className="flex-1 flex items-center justify-center px-6 py-10 lg:px-14">
        <div className="w-full max-w-md">
          <h2 className="text-2xl font-bold text-[#212121]">{t('login_title')}</h2>
          <p className="text-sm text-[#757575] mt-1.5">{t('login_subtitle')}</p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-sm font-medium text-[#212121] mb-1.5"
              >
                {t('email_or_phone')}
              </label>
              <div className="relative">
                <AtSign className="h-5 w-5 text-[#E53935] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full rounded-xl bg-white border border-[#BDBDBD] pl-11 pr-4 py-3.5 text-[#212121] placeholder:text-[#BDBDBD] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#212121] mb-1.5"
              >
                {t('password')}
              </label>
              <div className="relative">
                <Lock className="h-5 w-5 text-[#E53935] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-xl bg-white border border-[#BDBDBD] pl-11 pr-12 py-3.5 text-[#212121] placeholder:text-[#BDBDBD] focus:outline-none focus:border-[#E53935] focus:ring-2 focus:ring-[#E53935]/20 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#757575] hover:text-[#212121] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {errorKey && (
              <div className="w-full rounded-lg bg-[#FFCDD2] px-3.5 py-3 text-sm text-[#B71C1C]">
                {t(errorKey)}
              </div>
            )}

            {(errorKey === 'registration_login_pending' ||
              errorKey === 'registration_login_rejected') && (
              <button
                type="button"
                onClick={onOpenRegistration}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#E53935] hover:underline cursor-pointer"
              >
                <ClipboardCheck className="h-4 w-4" />
                {t('registration_view_status')}
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-[52px] rounded-xl bg-[#E53935] hover:bg-[#B71C1C] text-white text-lg font-bold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? t('loading') : t('login')}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-[#212121]">
            <span>{t('new_user')}</span>{' '}
            <button
              type="button"
              onClick={onOpenRegistration}
              className="font-semibold text-[#E53935] hover:underline cursor-pointer"
            >
              {t('register')}
            </button>
          </div>

          {/* Role Preview Quick Sign-in for local evaluation */}
          <div className="mt-8 pt-6 border-t border-black/10">
            <p className="text-xs text-[#757575] mb-3 text-center">{t('quick_demo_access')}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {demoUsers.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => loginAsUser(user.id)}
                  className="text-left rounded-lg border border-[#E53935]/20 bg-white hover:bg-[#FFCDD2]/25 px-3 py-2 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-bold text-[#E53935] truncate">
                    {roleLabel(language, user.accessRole)}
                  </p>
                  <p className="text-xs text-[#212121] truncate">{user.name}</p>
                  <p className="text-[11px] text-[#757575] font-mono tabular-nums">{user.phone}</p>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-[#757575]">
            © {t('org_name')} {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </div>
  );
};
