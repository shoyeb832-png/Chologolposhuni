import React, { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, ShieldCheck, Sparkles, X } from 'lucide-react';
import { AdPlacement, AdSlot as AdSlotType, Language } from '../types';
import { isSafeHttpUrl } from '../utils/mediaEmbed';
import { t } from '../i18n';

const DEFAULT_SLOT_IMAGES: Record<AdSlotType, string> = {
  top: '/src/assets/images/ad_bookfair_banner_1796647534030.jpg',
  head: '/src/assets/images/ad_audiobook_banner_1796647534009.jpg',
  sidebar: '/src/assets/images/ad_premium_club_1796647534054.jpg',
  middle: '/src/assets/images/ad_bookfair_banner_1796647534030.jpg',
  story_top: '/src/assets/images/ad_audiobook_banner_1796647534009.jpg',
  story_middle: '/src/assets/images/ad_premium_club_1796647534054.jpg',
  story_bottom: '/src/assets/images/ad_audiobook_banner_1796647534009.jpg',
  social_pop: '/src/assets/images/ad_premium_club_1796647534054.jpg',
  bottom: '/src/assets/images/ad_bookfair_banner_1796647534030.jpg',
};

interface AdSlotProps {
  slot: AdSlotType;
  ads: AdPlacement[];
  isPremiumUser: boolean;
  lang: Language;
  onUpgradeClick: () => void;
  onAdClick?: (adId: string) => void;
}

export const AdSlot: React.FC<AdSlotProps> = ({
  slot,
  ads,
  isPremiumUser,
  lang,
  onUpgradeClick,
  onAdClick,
}) => {
  const [dismissedPop, setDismissedPop] = useState(false);
  const [dwellReady, setDwellReady] = useState(slot !== 'social_pop');
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (slot !== 'social_pop') return;
    const timer = window.setTimeout(() => setDwellReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, [slot]);

  if (isPremiumUser) return null;

  const ad = ads.find((item) => item.slot === slot && item.enabled);
  if (!ad) return null;
  if (slot === 'social_pop' && (dismissedPop || !dwellReady)) return null;

  const safeTarget: string =
    ad.targetUrl && isSafeHttpUrl(ad.targetUrl) ? ad.targetUrl : 'https://chologolposhuni.com';
  const candidateImage: string =
    ad.imageUrl && (ad.imageUrl.startsWith('/') || isSafeHttpUrl(ad.imageUrl)) ? ad.imageUrl : '';
  const displayImage =
    candidateImage && failedUrl !== candidateImage ? candidateImage : DEFAULT_SLOT_IMAGES[slot];

  // Sandboxed HTML/Script Ad Code (isolated iframe srcDoc so scripts cannot tamper with parent DOM)
  if (ad.mode === 'code' && ad.htmlCode?.trim()) {
    const srcDoc = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:0;display:flex;align-items:center;justify-content:center;font-family:sans-serif;overflow:hidden;background:transparent;}</style></head><body>${ad.htmlCode}</body></html>`;

    if (slot === 'social_pop') {
      return (
        <aside
          aria-label={t(lang, 'sponsoredAd')}
          className="fixed bottom-4 right-4 z-40 w-[300px] bg-white dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 rounded-xl shadow-lg p-3"
        >
          <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400 mb-2">
            <span>{t(lang, 'sponsoredAd')}</span>
            <button
              onClick={() => setDismissedPop(true)}
              aria-label="Close ad"
              className="p-1 hover:text-stone-900 dark:hover:text-stone-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <iframe
            title={ad.title}
            srcDoc={srcDoc}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            className="w-full h-[180px] border-0 rounded"
          />
        </aside>
      );
    }

    if (slot === 'sidebar') {
      return (
        <aside
          aria-label={t(lang, 'sponsoredAd')}
          className="border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#161B22] rounded-lg p-3"
        >
          <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400 mb-2">
            <span>{t(lang, 'sponsoredAd')}</span>
            <button
              onClick={onUpgradeClick}
              className="hover:text-red-700 dark:hover:text-red-400 transition-colors"
            >
              {t(lang, 'upgradeAdFree')}
            </button>
          </div>
          <iframe
            title={ad.title}
            srcDoc={srcDoc}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            className="w-full h-[250px] border-0 rounded"
          />
        </aside>
      );
    }

    return (
      <div className="my-4 border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#161B22] rounded-lg p-3">
        <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400 mb-2">
          <span>{t(lang, 'sponsoredAd')}</span>
          <button
            onClick={onUpgradeClick}
            className="hover:text-red-700 dark:hover:text-red-400 transition-colors"
          >
            {t(lang, 'upgradeAdFree')}
          </button>
        </div>
        <iframe
          title={ad.title}
          srcDoc={srcDoc}
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          className="w-full h-[96px] border-0 rounded"
        />
      </div>
    );
  }

  // Social Pop Card (Direct Link mode)
  if (slot === 'social_pop') {
    return (
      <aside
        aria-label={t(lang, 'sponsoredAd')}
        className="fixed bottom-4 right-4 z-40 w-[310px] bg-white dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-3.5 py-2 bg-stone-50 dark:bg-stone-900/70 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
          <span className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
            <Sparkles className="w-3 h-3" />
            <span>{t(lang, 'sponsoredAd')}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onUpgradeClick}
              className="text-stone-600 dark:text-stone-400 hover:text-red-700 dark:hover:text-red-400 hover:underline"
            >
              {t(lang, 'upgradeAdFree')}
            </button>
            <button
              onClick={() => setDismissedPop(true)}
              aria-label="Close ad"
              className="p-0.5 hover:text-stone-900 dark:hover:text-stone-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <a
          href={safeTarget}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onAdClick?.(ad.id)}
          className="block group"
        >
          <div className="relative h-36 overflow-hidden bg-stone-900">
            <img
              src={displayImage}
              alt={ad.title}
              referrerPolicy="no-referrer"
              onError={() => setFailedUrl(candidateImage)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <span className="absolute bottom-2.5 left-3 right-3 font-editorial font-bold text-sm text-white leading-snug line-clamp-2">
              {ad.title}
            </span>
          </div>
          <div className="px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-red-700 dark:text-red-400">
            <span>{lang === 'bn' ? 'অফারটি দেখতে ক্লিক করুন' : 'Explore Featured Offer'}</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </a>
      </aside>
    );
  }

  // Sidebar Square / Box Ad (300x250 Prothom Alo style)
  if (slot === 'sidebar') {
    return (
      <aside
        aria-label={t(lang, 'sponsoredAd')}
        className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] rounded-xl overflow-hidden shadow-xs"
      >
        <div className="px-3.5 py-2 bg-stone-50 dark:bg-stone-900/60 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
          <span>{t(lang, 'sponsoredAd')}</span>
          <button
            onClick={onUpgradeClick}
            className="inline-flex items-center gap-1 text-stone-600 dark:text-stone-400 hover:text-red-700 dark:hover:text-red-400 transition-colors"
          >
            <ShieldCheck className="w-3 h-3" />
            <span>{t(lang, 'upgradeAdFree')}</span>
          </button>
        </div>
        <a
          href={safeTarget}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onAdClick?.(ad.id)}
          className="block group"
        >
          <div className="relative aspect-[16/10] overflow-hidden bg-stone-900">
            <img
              src={displayImage}
              alt={ad.title}
              referrerPolicy="no-referrer"
              onError={() => setFailedUrl(candidateImage)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          </div>
          <div className="p-3.5">
            <p className="font-editorial font-bold text-base leading-snug text-stone-900 dark:text-stone-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
              {ad.title}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[11px] text-stone-500 dark:text-stone-400 truncate max-w-[140px]">
                {safeTarget.replace(/^https?:\/\//, '')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-red-700 group-hover:bg-red-800 text-white rounded-md transition-colors">
                <span>{lang === 'bn' ? 'এখনই দেখুন' : 'Visit Now'}</span>
                <ExternalLink className="w-3 h-3" />
              </span>
            </div>
          </div>
        </a>
      </aside>
    );
  }

  // Top Strip Ad (compact strip with attractive thumbnail + CTA right below header/category bar)
  if (slot === 'top') {
    return (
      <div className="mt-3 mb-2 border border-stone-200 dark:border-stone-800 bg-gradient-to-r from-amber-50/70 via-white to-red-50/60 dark:from-[#161B22] dark:via-[#161B22] dark:to-[#1C1417] rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-3">
        <a
          href={safeTarget}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onAdClick?.(ad.id)}
          className="flex items-center gap-3 min-w-0 flex-1 group"
        >
          <img
            src={displayImage}
            alt={ad.title}
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(candidateImage)}
            className="w-12 h-9 rounded-md object-cover shrink-0 border border-stone-200 dark:border-stone-700"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-medium text-stone-500 dark:text-stone-400">
              {t(lang, 'sponsoredAd')}
            </div>
            <p className="text-xs sm:text-sm font-editorial font-semibold text-stone-900 dark:text-stone-100 group-hover:text-red-700 dark:group-hover:text-red-400 truncate transition-colors">
              {ad.title}
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold bg-red-700 group-hover:bg-red-800 text-white rounded-md shrink-0 transition-colors">
            <span>{lang === 'bn' ? 'দেখুন' : 'Open'}</span>
            <ArrowRight className="w-3 h-3" />
          </span>
        </a>
        <button
          onClick={onUpgradeClick}
          className="text-[11px] text-stone-600 dark:text-stone-400 hover:text-red-700 dark:hover:text-red-400 hover:underline whitespace-nowrap shrink-0"
        >
          {t(lang, 'upgradeAdFree')}
        </button>
      </div>
    );
  }

  // Standard Editorial Banner Slot (head, middle, story_top, story_middle, story_bottom, bottom)
  return (
    <div className="my-4 border border-stone-200 dark:border-stone-800 bg-gradient-to-r from-stone-50 via-white to-amber-50/40 dark:from-[#161B22] dark:via-[#161B22] dark:to-[#181B22] rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 py-1.5 border-b border-stone-200/70 dark:border-stone-800/80 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
        <span>{t(lang, 'sponsoredAd')}</span>
        <button
          onClick={onUpgradeClick}
          className="inline-flex items-center gap-1 text-stone-600 dark:text-stone-400 hover:text-red-700 dark:hover:text-red-400 transition-colors"
        >
          <ShieldCheck className="w-3 h-3" />
          <span>{t(lang, 'upgradeAdFree')}</span>
        </button>
      </div>
      <a
        href={safeTarget}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onAdClick?.(ad.id)}
        className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-3 sm:p-4 group"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 min-w-0 flex-1">
          <div className="relative w-full sm:w-52 md:w-64 h-32 sm:h-24 overflow-hidden rounded-lg shrink-0 bg-stone-900 border border-stone-200 dark:border-stone-700">
            <img
              src={displayImage}
              alt={ad.title}
              referrerPolicy="no-referrer"
              onError={() => setFailedUrl(candidateImage)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-base sm:text-lg font-editorial font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors line-clamp-2">
              {ad.title}
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-1">
              {safeTarget.replace(/^https?:\/\//, '')}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-red-700 group-hover:bg-red-800 text-white rounded-lg whitespace-nowrap shrink-0 transition-colors shadow-xs">
          <span>{lang === 'bn' ? 'বিস্তারিত দেখুন' : 'Learn More'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </span>
      </a>
    </div>
  );
};
