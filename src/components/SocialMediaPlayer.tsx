import React from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { parseSocialMediaUrl } from '../utils/mediaEmbed';
import { Language } from '../types';

interface SocialMediaPlayerProps {
  url?: string;
  title: string;
  lang: Language;
  compact?: boolean;
  autoPlayInline?: boolean;
}

export const SocialMediaPlayer: React.FC<SocialMediaPlayerProps> = ({
  url,
  title,
  lang,
  compact = false,
  autoPlayInline = false,
}) => {
  const parsed = parseSocialMediaUrl(url, { autoPlayMuted: autoPlayInline });
  if (!parsed) return null;

  if (parsed.platform === 'direct' && parsed.embedUrl) {
    const isAudio = /\.(mp3|wav|ogg)(\?.*)?$/i.test(parsed.embedUrl);
    if (isAudio) {
      return (
        <div
          onClick={(e) => e.stopPropagation()}
          className="border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 rounded-lg p-4"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
            <Play className="w-3.5 h-3.5 text-red-700 dark:text-red-400" />
            <span>{lang === 'bn' ? 'অডিও গল্প প্লেয়ার' : 'Audio Story Player'}</span>
          </div>
          <audio controls className="w-full" src={parsed.embedUrl}>
            {title}
          </audio>
        </div>
      );
    }
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="overflow-hidden rounded-lg border border-stone-200 dark:border-stone-800 bg-black"
      >
        <video
          controls
          autoPlay={autoPlayInline}
          muted={autoPlayInline}
          loop={autoPlayInline}
          playsInline
          preload="metadata"
          className={`w-full ${compact ? 'aspect-video' : 'aspect-video max-h-[480px]'}`}
          src={parsed.embedUrl}
        />
      </div>
    );
  }

  if (parsed.embedUrl) {
    const isVertical = parsed.platform === 'instagram' || parsed.platform === 'tiktok';
    return (
      <div onClick={(e) => e.stopPropagation()} className="w-full">
        <div
          className={`relative w-full overflow-hidden rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-950 ${
            isVertical
              ? compact
                ? 'aspect-[9/12] max-h-[360px] mx-auto'
                : 'max-w-md mx-auto aspect-[9/14]'
              : 'aspect-video'
          }`}
        >
          <iframe
            src={parsed.embedUrl}
            title={title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading={autoPlayInline ? 'eager' : 'lazy'}
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        {!compact && (
          <div className="mt-2 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span className="capitalize">
              {parsed.platform} {lang === 'bn' ? 'এমবেডেড প্লেয়ার' : 'Embedded Player'}
            </span>
            <a
              href={parsed.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-red-700 dark:hover:text-red-400 transition-colors"
            >
              <span>{lang === 'bn' ? 'মূল লিংক দেখুন' : 'Open Source'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 rounded-lg p-4 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">{title}</p>
        <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
          {parsed.originalUrl}
        </p>
      </div>
      <a
        href={parsed.originalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="px-3 py-1.5 text-xs font-medium bg-red-700 text-white rounded-md hover:bg-red-800 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
      >
        <span>{lang === 'bn' ? 'খুলুন' : 'Watch'}</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
};
