import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Cpu,
  GraduationCap,
  Hammer,
  HardHat,
  Instagram,
  Layers,
  Lock,
  Menu,
  Moon,
  Play,
  Send,
  Sparkles,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_IMAGES,
  TRANSLATIONS,
  VIDEOS,
  type EditableImageKey,
  type Lang,
  type VideoItem,
} from './data/translations';
import {
  clearLocalImageOverrides,
  loadLocalImageOverrides,
  saveLocalImageOverrides,
  type ImageOverrideMap,
} from './lib/imageStore';
import { AboutVisualArt, EZLogoMark, HeroPortraitArt, KurdistanFlag } from './components/KurdistanFlag';
import { SpotlightCard } from './components/SpotlightCard';
import { AnimatedCounter } from './components/AnimatedCounter';
import { Reveal } from './components/Reveal';
import { QuickToolsSection } from './components/QuickToolsSection';
import { PromptLibrarySection } from './components/PromptLibrarySection';
import { GoogleChatSection } from './components/GoogleChatSection';
import { KurdishChatbot } from './components/KurdishChatbot';
import {
  AdminLoginModal,
  AdminStatusBar,
  EditableImageFrame,
  ImageEditorModal,
} from './components/AdminManager';

const THEME_STORAGE_KEY = 'eng_zana_theme';
const LANG_STORAGE_KEY = 'eng_zana_lang';
const TELEGRAM_URL = 'https://t.me/AI_with_Zana';
const INSTAGRAM_URL = 'https://www.instagram.com/eng.zana_/';

export default function App() {
  // Default language on load: Kurdish (ku) RTL
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ku' || saved === 'ar' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'ku';
  });

  // Default theme: Dark Mode
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore
    }
    return true;
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [toast, setToast] = useState<string | null>(null);
  const [chatbotOpen, setChatbotOpen] = useState(false);

  // Admin Image Manager state (session token held strictly in memory)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [editingImageKey, setEditingImageKey] = useState<EditableImageKey | null>(null);
  const [imageOverrides, setImageOverrides] = useState<ImageOverrideMap>(() =>
    loadLocalImageOverrides()
  );

  const isAdmin = Boolean(adminToken);
  const t = TRANSLATIONS[lang];

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Sync language direction & HTML lang attribute
  useEffect(() => {
    const dir = lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.dir = dir;
    document.documentElement.lang = lang === 'ku' ? 'ckb' : lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  // Sync Light / Dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Scroll progress bar & Back to Top button visibility
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setScrollProgress(pct);
      setShowBackToTop(scrollTop > 400);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Hidden keyboard shortcut Ctrl+Shift+A / Cmd+Shift+A for Admin Login
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (!adminToken) {
          setLoginModalOpen(true);
        }
      }
      if (e.key === 'Escape') {
        setSelectedVideo(null);
        setLoginModalOpen(false);
        setEditingImageKey(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adminToken]);

  const getImageUrl = (key: EditableImageKey): string | null =>
    imageOverrides[key] ?? DEFAULT_IMAGES[key];

  const handleSaveImage = (key: EditableImageKey, newUrl: string) => {
    const next: ImageOverrideMap = { ...imageOverrides, [key]: newUrl };
    setImageOverrides(next);
    saveLocalImageOverrides(next);
    showToast(t.admin.updatedToast);
  };

  const handleResetOneImage = (key: EditableImageKey) => {
    const next: ImageOverrideMap = { ...imageOverrides };
    delete next[key];
    setImageOverrides(next);
    saveLocalImageOverrides(next);
    showToast(t.admin.resetToast);
  };

  const handleResetAllImages = () => {
    setImageOverrides({});
    clearLocalImageOverrides();
    showToast(t.admin.resetToast);
  };

  const handleAdminExit = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setEditingImageKey(null);
  };

  const navItems = [
    { href: '#home', label: t.nav.home },
    { href: '#about', label: t.nav.about },
    { href: '#tools', label: t.nav.services },
    { href: '#videos', label: t.nav.videos },
    { href: '#ai-course', label: t.nav.aiCourse },
  ];

  const bentoIcons = [Layers, HardHat, Sparkles, Zap];

  return (
    <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#0A0814] text-[#12121A] dark:text-white blueprint-bg relative overflow-x-clip transition-colors duration-300">
      {/* Top Scroll Progress Bar */}
      <div
        className="fixed top-0 start-0 h-[3px] z-[60] bg-gradient-to-r from-[#7B2CBF] via-[#9D4EDD] to-[#00F5D4] shadow-[0_0_12px_rgba(0,245,212,0.55)] transition-[width] duration-75"
        style={{ width: `${scrollProgress}%` }}
        aria-hidden="true"
      />

      {/* Admin Status Bar (only visible when unlocked) */}
      {isAdmin && (
        <AdminStatusBar lang={lang} onResetAll={handleResetAllImages} onExit={handleAdminExit} />
      )}

      {/* Ambient Aurora Blobs & Subtle Floating Blueprint Shapes */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute -top-32 start-1/4 w-[480px] h-[480px] rounded-full bg-[#7B2CBF]/15 dark:bg-[#7B2CBF]/22 blur-[120px] animate-float-slow" />
        <div className="absolute top-1/3 -end-24 w-[420px] h-[420px] rounded-full bg-[#3F51B5]/12 dark:bg-[#00F5D4]/12 blur-[120px] animate-float-reverse" />
        <div className="absolute bottom-12 start-8 w-[360px] h-[360px] rounded-full bg-[#6A1B9A]/10 dark:bg-[#9D4EDD]/15 blur-[110px]" />
      </div>

      {/* Sticky Glass Header */}
      <header
        className={`sticky z-30 border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#0A0814]/80 backdrop-blur-xl transition-all ${
          isAdmin ? 'top-[4.5rem] sm:top-10' : 'top-0'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <a
            href="#home"
            className="inline-flex items-center gap-2.5 text-[#12121A] dark:text-white whitespace-nowrap shrink-0"
          >
            <EZLogoMark className="w-9 h-9" />
            <span className="text-lg font-extrabold tracking-tight font-sans">{t.brand}</span>
          </a>

          {/* Center Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#4B5563] dark:text-[#C7C1E3]">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 hover:text-[#12121A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:start-0 after:h-[2px] after:w-0 hover:after:w-full after:bg-gradient-to-r after:from-[#7B2CBF] after:to-[#00F5D4] after:transition-all"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Language Switcher Pills */}
            <div className="hidden sm:flex items-center p-0.5 rounded-xl bg-slate-200/75 dark:bg-white/[0.06] border border-slate-300/60 dark:border-white/10">
              {(['ku', 'ar', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer uppercase ${
                    lang === code
                      ? 'bg-white dark:bg-[#7B2CBF] text-[#12121A] dark:text-white shadow-sm'
                      : 'text-[#4B5563] dark:text-[#A8A2C5] hover:text-[#12121A] dark:hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            {/* Day/Night Theme Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? t.nav.themeLight : t.nav.themeDark}
              title={darkMode ? t.nav.themeLight : t.nav.themeDark}
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-200/75 dark:bg-white/[0.06] border border-slate-300/60 dark:border-white/10 text-[#12121A] dark:text-[#00F5D4] hover:border-[#7B2CBF] transition-colors cursor-pointer shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Quick Kurdish Chatbot Header Trigger */}
            <button
              type="button"
              onClick={() => setChatbotOpen(true)}
              aria-label={t.chatbot.title}
              title={t.chatbot.title}
              className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl bg-slate-200/75 dark:bg-white/[0.06] border border-slate-300/60 dark:border-white/10 hover:border-[#00F5D4] transition-colors cursor-pointer shrink-0"
            >
              <KurdistanFlag className="w-5 h-3.5" />
            </button>

            {/* Primary CTA */}
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#6A1B9A] to-[#3F51B5] dark:from-[#7B2CBF] dark:to-[#9D4EDD] shadow-[0_6px_20px_rgba(123,44,191,0.35)] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
            >
              {t.nav.joinTelegram}
            </a>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center bg-slate-200/75 dark:bg-white/[0.06] border border-slate-300/60 dark:border-white/10 text-[#12121A] dark:text-white cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0D0A1B]/95 backdrop-blur-xl px-4 py-4 space-y-3">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-xl text-sm font-semibold text-[#12121A] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <div className="flex items-center p-0.5 rounded-xl bg-slate-200/75 dark:bg-white/[0.06]">
                {(['ku', 'ar', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg uppercase cursor-pointer ${
                      lang === code
                        ? 'bg-white dark:bg-[#7B2CBF] text-[#12121A] dark:text-white'
                        : 'text-[#4B5563] dark:text-[#A8A2C5]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
              <a
                href={TELEGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#6A1B9A] to-[#3F51B5] dark:from-[#7B2CBF] dark:to-[#9D4EDD]"
              >
                {t.nav.joinTelegram}
              </a>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setChatbotOpen(true);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-[#6A1B9A]/10 dark:bg-[#9D4EDD]/20 text-[#12121A] dark:text-white cursor-pointer"
              >
                <KurdistanFlag className="w-5 h-3.5" />
                {t.chatbot.title}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setLoginModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-white/15 text-[#4B5563] dark:text-[#C7C1E3] cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                {t.nav.adminBtn}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* HERO SECTION */}
        <section
          id="home"
          className="pt-14 pb-16 sm:pt-20 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Text Column */}
            <div className="lg:col-span-7 flex flex-col justify-center gap-6">
              <p className="inline-flex items-center gap-2 self-start text-xs sm:text-sm font-semibold text-[#6A1B9A] dark:text-[#00F5D4]">
                <span>{t.hero.badge}</span>
              </p>

              <h1 className="text-[clamp(2rem,4.5vw,3.5rem)] font-extrabold leading-[1.18] tracking-tight text-[#12121A] dark:text-white">
                {t.hero.headline}
              </h1>

              <p className="text-base sm:text-lg text-[#4B5563] dark:text-[#B8B2D4] leading-relaxed max-w-2xl">
                {t.hero.subheading}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <a
                  href={TELEGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-[#6A1B9A] via-[#7B2CBF] to-[#3F51B5] dark:from-[#7B2CBF] dark:to-[#9D4EDD] shadow-[0_10px_28px_rgba(123,44,191,0.42)] hover:brightness-110 hover:-translate-y-0.5 transition-all whitespace-nowrap"
                >
                  {t.hero.ctaPrimary}
                </a>
                <a
                  href="#videos"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold glass-card text-[#12121A] dark:text-white hover:border-[#7B2CBF] dark:hover:border-[#00F5D4]/60 hover:-translate-y-0.5 transition-all whitespace-nowrap"
                >
                  <Play className="w-4 h-4 text-[#6A1B9A] dark:text-[#00F5D4]" />
                  {t.hero.ctaSecondary}
                </a>
                <button
                  type="button"
                  onClick={() => setChatbotOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold border border-[#7B2CBF]/40 dark:border-[#00F5D4]/45 bg-[#6A1B9A]/10 dark:bg-[#00F5D4]/10 text-[#12121A] dark:text-white hover:brightness-110 hover:-translate-y-0.5 transition-all whitespace-nowrap cursor-pointer"
                >
                  <KurdistanFlag className="w-5 h-3.5" />
                  {t.chatbot.title}
                </button>
              </div>
            </div>

            {/* Visual Column */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              <EditableImageFrame
                imageKey="hero_portrait"
                isAdmin={isAdmin}
                lang={lang}
                onEdit={(key) => setEditingImageKey(key)}
                className="w-full h-full max-w-md mx-auto"
              >
                <div className="relative h-full min-h-[380px] rounded-3xl overflow-hidden border border-[#7B2CBF]/35 dark:border-[#9D4EDD]/45 shadow-[0_24px_60px_-15px_rgba(123,44,191,0.38)] bg-[#0E0C22]">
                  {getImageUrl('hero_portrait') ? (
                    <img
                      src={getImageUrl('hero_portrait')!}
                      alt="Eng. Zana"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover min-h-[380px]"
                    />
                  ) : (
                    <HeroPortraitArt caption={t.hero.portraitCaption} />
                  )}
                </div>
              </EditableImageFrame>

              {/* Floating glass labels around the portrait */}
              <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl glass-card text-xs font-semibold text-[#12121A] dark:text-white shadow-xl absolute -top-3 end-2 lg:-end-4 animate-float-slow pointer-events-none">
                <span>{t.hero.topFloat}</span>
              </div>
              <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl glass-card text-xs font-semibold text-[#12121A] dark:text-white shadow-xl absolute -bottom-3 start-2 lg:-start-4 animate-float-reverse pointer-events-none">
                <span>{t.hero.bottomFloat}</span>
              </div>
            </div>
          </div>

          {/* Full-width Stats Strip */}
          <Reveal delayMs={100} className="mt-14">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <SpotlightCard className="p-5 text-center">
                <p className="text-3xl sm:text-4xl font-extrabold text-[#6A1B9A] dark:text-[#00F5D4] font-mono">
                  <AnimatedCounter target={53} suffix="+" />
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] dark:text-[#A8A2C5]">
                  {t.hero.stats.posts}
                </p>
              </SpotlightCard>
              <SpotlightCard className="p-5 text-center">
                <p className="text-3xl sm:text-4xl font-extrabold text-[#6A1B9A] dark:text-[#C084FC] font-mono">
                  <AnimatedCounter target={1691} suffix="+" />
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] dark:text-[#A8A2C5]">
                  {t.hero.stats.followers}
                </p>
              </SpotlightCard>
              <SpotlightCard className="p-5 text-center">
                <p className="text-3xl sm:text-4xl font-extrabold text-[#3F51B5] dark:text-[#00F5D4] font-mono">
                  <AnimatedCounter target={2.2} decimals={1} suffix="K+" />
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] dark:text-[#A8A2C5]">
                  {t.hero.stats.views}
                </p>
              </SpotlightCard>
              <SpotlightCard className="p-5 text-center">
                <p className="text-3xl sm:text-4xl font-extrabold text-[#12121A] dark:text-white font-mono">
                  UoD
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] dark:text-[#A8A2C5]">
                  {t.hero.stats.uod}
                </p>
              </SpotlightCard>
            </div>
          </Reveal>
        </section>

        {/* AFFILIATION & FOCUS MARQUEE BAR */}
        <div className="border-y border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] py-4 overflow-hidden">
          <div className="marquee-track flex items-center gap-10">
            {[...t.marquee, ...t.marquee].map((label, idx) => {
              const Icon = [GraduationCap, Layers, Hammer, Zap, Cpu, Send][idx % 6];
              return (
                <div
                  key={`${label}-${idx}`}
                  className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#4B5563] dark:text-[#C7C1E3] whitespace-nowrap"
                >
                  <Icon className="w-4 h-4 text-[#6A1B9A] dark:text-[#00F5D4] shrink-0" />
                  <span>{label}</span>
                  <span className="text-slate-300 dark:text-white/20 ms-6" aria-hidden="true">
                    ·
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ABOUT & EXPERTISE BENTO GRID */}
        <section id="about" className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-8">
              <SpotlightCard className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center gap-4">
                <p className="text-sm font-semibold text-[#6A1B9A] dark:text-[#00F5D4]">
                  {t.about.eyebrow}
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#12121A] dark:text-white">
                  {t.about.title}
                </h2>
                <p className="text-[#4B5563] dark:text-[#B8B2D4] leading-relaxed text-base">
                  {t.about.story}
                </p>
              </SpotlightCard>

              <EditableImageFrame
                imageKey="about_image"
                isAdmin={isAdmin}
                lang={lang}
                onEdit={(key) => setEditingImageKey(key)}
                className="lg:col-span-5"
              >
                <div className="h-full min-h-[240px] rounded-2xl overflow-hidden border border-slate-200 dark:border-[#9D4EDD]/25 shadow-lg">
                  {getImageUrl('about_image') ? (
                    <img
                      src={getImageUrl('about_image')!}
                      alt="Structural Engineering at UoD"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover min-h-[240px]"
                    />
                  ) : (
                    <AboutVisualArt />
                  )}
                </div>
              </EditableImageFrame>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.about.cards.map((card, idx) => {
              const Icon = bentoIcons[idx % bentoIcons.length];
              return (
                <Reveal key={card.title} delayMs={idx * 65}>
                  <SpotlightCard className="p-6 h-full flex flex-col gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#6A1B9A]/10 dark:bg-[#9D4EDD]/20 text-[#6A1B9A] dark:text-[#00F5D4] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-[#12121A] dark:text-white leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#4B5563] dark:text-[#A8A2C5] leading-relaxed">
                      {card.desc}
                    </p>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* FEATURED EDUCATIONAL VIDEOS & POSTS */}
        <section id="videos" className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <Reveal>
            <div className="mb-10">
              <p className="text-sm font-semibold text-[#6A1B9A] dark:text-[#00F5D4] mb-2">
                {t.videos.eyebrow}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#12121A] dark:text-white">
                {t.videos.title}
              </h2>
              <p className="mt-2 text-[#4B5563] dark:text-[#A8A2C5] max-w-2xl">
                {t.videos.subtitle}
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {VIDEOS.map((video, idx) => {
              const imgUrl = getImageUrl(video.id);
              return (
                <Reveal key={video.id} delayMs={idx * 65}>
                  <SpotlightCard
                    className="group h-full flex flex-col cursor-pointer"
                    onClick={() => setSelectedVideo(video)}
                  >
                    <EditableImageFrame
                      imageKey={video.id}
                      isAdmin={isAdmin}
                      lang={lang}
                      onEdit={(key) => setEditingImageKey(key)}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-2xl bg-slate-900">
                        {imgUrl && (
                          <img
                            src={imgUrl}
                            alt={video.title[lang]}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-center justify-center">
                          <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md border border-white/40 flex items-center justify-center text-white group-hover:scale-110 group-hover:bg-[#7B2CBF]/85 transition-all">
                            <Play className="w-6 h-6 fill-current ms-0.5" />
                          </div>
                        </div>
                      </div>
                    </EditableImageFrame>

                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-[#4B5563] dark:text-[#A8A2C5]">
                          <span className="font-semibold text-[#6A1B9A] dark:text-[#00F5D4]">
                            {t.videos.categories[video.categoryKey]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{video.views}</span>
                        </div>
                        <h3 className="text-xl font-bold text-[#12121A] dark:text-white leading-snug">
                          {video.title[lang]}
                        </h3>
                        <p className="text-sm text-[#4B5563] dark:text-[#A8A2C5] leading-relaxed">
                          {video.summary[lang]}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6A1B9A] dark:text-[#C084FC]">
                        {t.videos.watchOnIg}
                      </span>
                    </div>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* DEDICATED AI COURSE & PROMPTS BANNER */}
        <section id="ai-course" className="py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <Reveal>
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#2B1055] via-[#4C1D95] to-[#1E3A8A] text-white p-8 sm:p-12 shadow-[0_24px_70px_-20px_rgba(123,44,191,0.55)] border border-white/15">
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-4">
                  <p className="text-sm font-semibold text-[#00F5D4]">{t.aiCourse.eyebrow}</p>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    {t.aiCourse.title}
                  </h2>
                  <p className="text-white/85 text-base leading-relaxed max-w-2xl">
                    {t.aiCourse.desc}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-sm text-white/90">
                    {t.aiCourse.highlights.map((item, idx) => (
                      <React.Fragment key={item}>
                        {idx > 0 && (
                          <span className="text-white/35" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <span className="font-medium">{item}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-4 flex lg:justify-end">
                  <a
                    href={TELEGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-white text-[#2B1055] font-extrabold text-sm shadow-xl hover:bg-[#00F5D4] hover:text-[#0A0814] transition-all hover:-translate-y-0.5 whitespace-nowrap"
                  >
                    {t.aiCourse.cta}
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* INTERACTIVE QUICK ENGINEERING TOOLS */}
        <QuickToolsSection lang={lang} />

        {/* COPYABLE AI PROMPT LIBRARY ("تێک پرۆمت") */}
        <PromptLibrarySection lang={lang} onToast={showToast} />

        {/* REAL GOOGLE CHAT STUDY ROOMS */}
        <GoogleChatSection lang={lang} onToast={showToast} />

        {/* INTERACTIVE FAQ ACCORDION */}
        <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          <Reveal>
            <div className="text-center mb-10">
              <p className="text-sm font-semibold text-[#6A1B9A] dark:text-[#00F5D4] mb-2">
                {t.faq.eyebrow}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#12121A] dark:text-white">
                {t.faq.title}
              </h2>
            </div>
          </Reveal>

          <div className="space-y-3">
            {t.faq.items.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <Reveal key={item.q} delayMs={idx * 45}>
                  <SpotlightCard className="overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-5 flex items-center justify-between gap-4 text-start font-bold text-[#12121A] dark:text-white cursor-pointer"
                    >
                      <span className="text-base leading-snug">{item.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#6A1B9A] dark:text-[#00F5D4] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-[#4B5563] dark:text-[#B8B2D4] leading-relaxed border-t border-slate-200/70 dark:border-white/10 pt-4">
                        {item.a}
                      </div>
                    )}
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* FINAL CTA BANNER */}
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <Reveal>
            <SpotlightCard className="p-8 sm:p-12 text-center space-y-6">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#12121A] dark:text-white">
                {t.ctaFooter.title}
              </h2>
              <p className="text-[#4B5563] dark:text-[#A8A2C5] max-w-xl mx-auto text-base">
                {t.ctaFooter.subtitle}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <a
                  href={TELEGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-[#6A1B9A] to-[#3F51B5] dark:from-[#7B2CBF] dark:to-[#9D4EDD] shadow-lg hover:brightness-110 transition-all whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  {t.ctaFooter.telegramBtn}
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold border border-slate-300 dark:border-white/20 text-[#12121A] dark:text-white hover:border-[#7B2CBF] dark:hover:border-[#00F5D4] transition-all whitespace-nowrap"
                >
                  <Instagram className="w-4 h-4" />
                  {t.ctaFooter.instagramBtn}
                </a>
                <button
                  type="button"
                  onClick={() => setChatbotOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold glass-card border border-[#7B2CBF]/40 dark:border-[#00F5D4]/45 text-[#12121A] dark:text-white hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
                >
                  <KurdistanFlag className="w-5 h-3.5" />
                  {t.chatbot.title}
                </button>
              </div>
            </SpotlightCard>
          </Reveal>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-slate-200 dark:border-white/10 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-[#4B5563] dark:text-[#A8A2C5]">
          <p className="text-center sm:text-start">{t.ctaFooter.copyright}</p>
          <div className="flex items-center gap-4">
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#12121A] dark:hover:text-white transition-colors"
            >
              Telegram
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#12121A] dark:hover:text-white transition-colors"
            >
              Instagram
            </a>
            {/* Owner Admin Access Lock Button (accessible on iPad, mobile & desktop) */}
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              title={t.ctaFooter.adminLockTooltip}
              aria-label={t.ctaFooter.adminLockTooltip}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg opacity-80 hover:opacity-100 bg-slate-200/70 dark:bg-white/[0.06] hover:bg-slate-300/70 dark:hover:bg-white/15 transition-all cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="text-xs font-semibold">{t.nav.adminBtn}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Video Preview Modal */}
      {selectedVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedVideo(null)}
        >
          <div
            className="glass-card w-full max-w-xl rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-video w-full bg-slate-900">
              {getImageUrl(selectedVideo.id) && (
                <img
                  src={getImageUrl(selectedVideo.id)!}
                  alt={selectedVideo.title[lang]}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => setSelectedVideo(null)}
                aria-label={t.videos.close}
                className="absolute top-3 end-3 w-9 h-9 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/85 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-[#4B5563] dark:text-[#A8A2C5]">
                <span className="font-semibold text-[#6A1B9A] dark:text-[#00F5D4]">
                  {t.videos.categories[selectedVideo.categoryKey]}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{selectedVideo.views}</span>
              </div>
              <h3 className="text-2xl font-bold text-[#12121A] dark:text-white">
                {selectedVideo.title[lang]}
              </h3>
              <p className="text-sm text-[#4B5563] dark:text-[#B8B2D4] leading-relaxed">
                {selectedVideo.details[lang]}
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedVideo(null)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-[#4B5563] dark:text-[#A8A2C5] hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
                >
                  {t.videos.close}
                </button>
                <a
                  href={selectedVideo.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#6A1B9A] to-[#3F51B5] dark:from-[#7B2CBF] dark:to-[#9D4EDD] hover:brightness-110"
                >
                  {t.videos.watchOnIg}
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Smooth "Back to Top" Button positioned opposite chatbot so zero overlap */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label={t.ctaFooter.backToTop}
        title={t.ctaFooter.backToTop}
        className={`fixed bottom-5 start-5 z-30 w-11 h-11 rounded-full glass-card flex items-center justify-center text-[#12121A] dark:text-[#00F5D4] shadow-lg transition-all duration-300 cursor-pointer ${
          showBackToTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-4 h-4" />
      </button>

      {/* Floating "چات بوتی کوردی" Chatbot with Kurdistan Flag */}
      <KurdishChatbot
        lang={lang}
        onToast={showToast}
        open={chatbotOpen}
        onOpenChange={setChatbotOpen}
      />

      {/* Admin Login / First-Run Setup Modal */}
      <AdminLoginModal
        open={loginModalOpen}
        lang={lang}
        onClose={() => setLoginModalOpen(false)}
        onAuthenticated={(token) => setAdminToken(token)}
      />

      {/* Image Upload / Replace Modal */}
      <ImageEditorModal
        imageKey={editingImageKey}
        currentUrl={editingImageKey ? getImageUrl(editingImageKey) : null}
        lang={lang}
        onClose={() => setEditingImageKey(null)}
        onSave={handleSaveImage}
        onResetOne={handleResetOneImage}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[70] px-5 py-2.5 rounded-full bg-[#12121A] dark:bg-white text-white dark:text-[#0A0814] text-sm font-bold shadow-2xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
