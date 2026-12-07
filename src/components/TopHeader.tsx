import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  Download,
  Globe,
  Moon,
  Search,
  Sun,
  User as UserIcon,
  Menu,
  X,
} from 'lucide-react';
import { Language, StoryCategory } from '../types';
import { CATEGORY_LABELS, t } from '../i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface TopHeaderProps {
  lang: Language;
  isDark: boolean;
  activeCategory: StoryCategory;
  activeSection: 'home' | 'live';
  isSignedIn: boolean;
  userName?: string;
  unreadNotifCount: number;
  bookmarkCount: number;
  offlineCount: number;
  onSelectCategory: (cat: StoryCategory) => void;
  onSelectSection: (sec: 'home' | 'live') => void;
  onToggleDark: () => void;
  onToggleLang: () => void;
  onOpenSearch: () => void;
  onOpenWrite: () => void;
  onOpenPremium: () => void;
  onOpenAccount: () => void;
  onOpenNotifications: () => void;
  onSignIn: () => void;
}

const CATEGORIES: StoryCategory[] = [
  'all',
  'mystery',
  'romantic',
  'horror',
  'inspiration',
  'history',
  'video',
  'audio',
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  lang,
  isDark,
  activeCategory,
  activeSection,
  isSignedIn,
  userName,
  unreadNotifCount,
  bookmarkCount,
  offlineCount,
  onSelectCategory,
  onSelectSection,
  onToggleDark,
  onToggleLang,
  onOpenSearch,
  onOpenWrite,
  onOpenPremium,
  onOpenAccount,
  onOpenNotifications,
  onSignIn,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="bg-white dark:bg-[#0D1117] border-b border-stone-200 dark:border-stone-800">
      {/* Zone-based Top Bar Contract: [Brand] — [4-5 single-line nav links] — [1 primary CTA] */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectSection('home');
            onSelectCategory('all');
          }}
          className="font-editorial font-bold text-xl sm:text-2xl tracking-tight text-red-700 dark:text-red-500 whitespace-nowrap shrink-0"
        >
          {t(lang, 'brand')}
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-700 dark:text-stone-300">
          <button
            type="button"
            onClick={() => onSelectSection('home')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activeSection === 'home'
                ? 'text-red-700 dark:text-red-400 border-b-2 border-red-700 dark:border-red-400'
                : 'hover:text-stone-950 dark:hover:text-white'
            }`}
          >
            {t(lang, 'navHome')}
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('live')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activeSection === 'live'
                ? 'text-red-700 dark:text-red-400 border-b-2 border-red-700 dark:border-red-400'
                : 'hover:text-stone-950 dark:hover:text-white'
            }`}
          >
            {t(lang, 'navLive')}
          </button>
          <button
            type="button"
            onClick={onOpenWrite}
            className="whitespace-nowrap shrink-0 hover:text-stone-950 dark:hover:text-white transition-colors"
          >
            {t(lang, 'navWrite')}
          </button>
          <button
            type="button"
            onClick={onOpenPremium}
            className="whitespace-nowrap shrink-0 hover:text-stone-950 dark:hover:text-white transition-colors"
          >
            {t(lang, 'navPremium')}
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA (plus compact mobile menu toggle) */}
        <div className="flex items-center gap-2 shrink-0">
          {isSignedIn ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span className="max-w-[110px] truncate">{userName || t(lang, 'account')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-lg hover:bg-red-800 transition-colors whitespace-nowrap shrink-0"
            >
              {t(lang, 'login')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="md:hidden p-2 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Nav */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 dark:border-stone-800 px-4 py-3 flex flex-wrap gap-3 text-sm font-medium bg-stone-50 dark:bg-[#161B22]">
          <button
            type="button"
            onClick={() => {
              onSelectSection('home');
              setMobileMenuOpen(false);
            }}
            className="px-2 py-1 text-stone-800 dark:text-stone-200"
          >
            {t(lang, 'navHome')}
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectSection('live');
              setMobileMenuOpen(false);
            }}
            className="px-2 py-1 text-stone-800 dark:text-stone-200"
          >
            {t(lang, 'navLive')}
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenWrite();
              setMobileMenuOpen(false);
            }}
            className="px-2 py-1 text-stone-800 dark:text-stone-200"
          >
            {t(lang, 'navWrite')}
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenPremium();
              setMobileMenuOpen(false);
            }}
            className="px-2 py-1 text-stone-800 dark:text-stone-200"
          >
            {t(lang, 'navPremium')}
          </button>
        </div>
      )}

      {/* Prothom Alo Style Category & Utility Strip (below main header, non-sticky to respect 15% mobile cap) */}
      <div className="border-t border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#11161D]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-11 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar py-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  onSelectSection('home');
                  onSelectCategory(cat);
                }}
                className={`text-sm whitespace-nowrap shrink-0 transition-colors ${
                  activeSection === 'home' && activeCategory === cat
                    ? 'font-bold text-red-700 dark:text-red-400'
                    : 'font-medium text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
                }`}
              >
                {CATEGORY_LABELS[cat][lang]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 rounded-md transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t(lang, 'searchBtn')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Bookmarks and offline"
              title={`${bookmarkCount} Bookmarks · ${offlineCount} Offline`}
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 text-xs font-mono-tabular text-stone-600 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800 rounded-md transition-colors"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{bookmarkCount}</span>
            </button>

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notifications"
              className="relative p-1.5 text-stone-600 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800 rounded-md transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifCount > 0 && (
                <span className="sr-only">{unreadNotifCount}</span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-700 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
            >
              <Globe className="w-3 h-3" />
              <span>{lang === 'bn' ? 'Eng' : 'বাংলা'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle dark mode"
              className="p-1.5 text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 rounded-md transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-red-700 text-white rounded hover:bg-red-800 transition-colors whitespace-nowrap"
              >
                <Download className="w-3 h-3" />
                <span>{lang === 'bn' ? 'অ্যাপ ইনস্টল' : 'Install'}</span>
              </button>
            )}
            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 rounded"
              >
                {lang === 'bn' ? 'iOS অ্যাপ' : 'Install iOS'}
              </button>
            )}
          </div>
        </div>
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 p-6 shadow-xl">
            <h3 className="text-lg font-editorial font-semibold text-stone-900 dark:text-white">
              {lang === 'bn' ? 'iPhone/iPad এ অ্যাপ ইনস্টল' : 'Install on iPhone / iPad'}
            </h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              {lang === 'bn'
                ? '১. Safari টুলবারের Share বাটনে ট্যাপ করুন।\n২. নিচে স্ক্রল করে Add to Home Screen নির্বাচন করুন।'
                : '1. Tap the Share button in Safari toolbar.\n2. Scroll down and tap Add to Home Screen.'}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-lg bg-stone-900 dark:bg-stone-100 py-2 text-sm font-medium text-white dark:text-stone-900"
            >
              {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
