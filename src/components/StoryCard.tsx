import React, { useState } from 'react';
import { Bookmark, BookmarkCheck, Download, Check, Play, Lock } from 'lucide-react';
import { Language, Story } from '../types';
import { CATEGORY_LABELS, t } from '../i18n';
import { SocialMediaPlayer } from './SocialMediaPlayer';
import { parseSocialMediaUrl } from '../utils/mediaEmbed';

interface StoryCardProps {
  story: Story;
  variant?: 'featured' | 'grid-2' | 'grid-3' | 'compact';
  lang: Language;
  isBookmarked: boolean;
  isOfflineSaved: boolean;
  onOpenStory: (story: Story) => void;
  onOpenAuthor: (authorId: string) => void;
  onToggleBookmark: (story: Story) => void;
  onToggleOffline: (story: Story) => void;
}

export const StoryCard: React.FC<StoryCardProps> = ({
  story,
  variant = 'grid-3',
  lang,
  isBookmarked,
  isOfflineSaved,
  onOpenStory,
  onOpenAuthor,
  onToggleBookmark,
  onToggleOffline,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const title = lang === 'bn' ? story.titleBn : story.titleEn;
  const excerpt = lang === 'bn' ? story.excerptBn : story.excerptEn;
  const categoryLabel = CATEGORY_LABELS[story.category]?.[lang] ?? story.category;
  const isVideo = story.mediaType === 'youtube' || story.mediaType === 'instagram' || story.mediaType === 'tiktok';
  const parsedMedia = story.mediaUrl ? parseSocialMediaUrl(story.mediaUrl) : null;
  const shouldPlayInline =
    variant !== 'compact' &&
    Boolean(story.mediaUrl) &&
    (isVideo || story.mediaType === 'audio' || parsedMedia?.platform === 'direct');

  const renderThumbnail = (aspectClass: string) => {
    if (shouldPlayInline && story.mediaUrl) {
      return (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full"
        >
          <SocialMediaPlayer
            url={story.mediaUrl}
            title={title}
            lang={lang}
            compact
            autoPlayInline={isVideo || parsedMedia?.platform === 'direct'}
          />
        </div>
      );
    }

    if (!story.coverImage || imgFailed) {
      return (
        <div
          className={`${aspectClass} w-full rounded-md bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-800 flex flex-col items-center justify-center p-4 text-center`}
        >
          <span className="text-xs text-stone-500 dark:text-stone-400">{categoryLabel}</span>
          <span className="mt-1 font-editorial font-semibold text-sm text-stone-800 dark:text-stone-200 line-clamp-2">
            {title}
          </span>
        </div>
      );
    }

    return (
      <div className={`relative ${aspectClass} w-full overflow-hidden rounded-md bg-stone-100 dark:bg-stone-900`}>
        <img
          src={story.coverImage}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {isVideo && (
          <span
            aria-label="Video story"
            className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-black/80 text-white rounded"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{lang === 'bn' ? 'ভিডিও' : 'Video'}</span>
          </span>
        )}
      </div>
    );
  };

  const renderMetadata = () => (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
      <span className="font-medium text-red-700 dark:text-red-400">{categoryLabel}</span>
      <span aria-hidden="true">·</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenAuthor(story.authorId);
        }}
        className="hover:text-stone-900 dark:hover:text-stone-200 hover:underline transition-colors"
      >
        {story.authorName}
      </button>
      <span aria-hidden="true">·</span>
      <span className="font-mono-tabular">
        {story.readTimeMin} {t(lang, 'minutesRead')}
      </span>
      {story.isPremium && (
        <>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
            <Lock className="w-3 h-3" />
            {lang === 'bn' ? 'প্রিমিয়াম' : 'Premium'}
          </span>
        </>
      )}
    </div>
  );

  const renderActions = () => (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleBookmark(story);
        }}
        aria-label={t(lang, 'bookmark')}
        title={isBookmarked ? t(lang, 'bookmarked') : t(lang, 'bookmark')}
        className={`p-2 rounded-md transition-colors ${
          isBookmarked
            ? 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40'
            : 'text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
        }`}
      >
        {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleOffline(story);
        }}
        aria-label={t(lang, 'saveOffline')}
        title={isOfflineSaved ? t(lang, 'savedOffline') : t(lang, 'saveOffline')}
        className={`p-2 rounded-md transition-colors ${
          isOfflineSaved
            ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
            : 'text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
        }`}
      >
        {isOfflineSaved ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
      </button>
    </div>
  );

  if (variant === 'featured') {
    return (
      <article
        onClick={() => onOpenStory(story)}
        className="group cursor-pointer grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch pb-6 border-b border-stone-200 dark:border-stone-800"
      >
        <div className="md:col-span-7 flex flex-col justify-between">
          <div>
            <div className="mb-2">{renderMetadata()}</div>
            <h2 className="font-editorial font-bold text-2xl sm:text-3xl lg:text-[34px] leading-[1.25] text-stone-900 dark:text-stone-50 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
              {title}
            </h2>
            <p className="mt-3 text-base text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-3">
              {excerpt}
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-800/70">
            <span className="text-xs font-mono-tabular text-stone-500 dark:text-stone-400">
              {story.viewsCount.toLocaleString()} {t(lang, 'views')}
            </span>
            {renderActions()}
          </div>
        </div>
        <div className="md:col-span-5">{renderThumbnail('aspect-[16/10] md:h-full')}</div>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article
        onClick={() => onOpenStory(story)}
        className="group cursor-pointer flex items-start justify-between gap-3.5 py-3.5 border-b border-stone-200 dark:border-stone-800 last:border-b-0"
      >
        <div className="flex-1 min-w-0">
          <div className="mb-1">{renderMetadata()}</div>
          <h3 className="font-editorial font-semibold text-base leading-snug text-stone-900 dark:text-stone-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors line-clamp-2">
            {title}
          </h3>
        </div>
        <div className="w-24 shrink-0">{renderThumbnail('aspect-[4/3]')}</div>
      </article>
    );
  }

  return (
    <article
      onClick={() => onOpenStory(story)}
      className="group cursor-pointer flex flex-col justify-between bg-white dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 rounded-lg p-4 hover:border-stone-300 dark:hover:border-stone-700 transition-colors"
    >
      <div>
        {renderThumbnail(variant === 'grid-2' ? 'aspect-[16/10]' : 'aspect-[4/3]')}
        <div className="mt-3">{renderMetadata()}</div>
        <h3
          className={`mt-1.5 font-editorial font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors ${
            variant === 'grid-2' ? 'text-xl' : 'text-lg'
          }`}
        >
          {title}
        </h3>
        <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-2">
          {excerpt}
        </p>
      </div>
      <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
        <span className="text-xs font-mono-tabular text-stone-500 dark:text-stone-400">
          {story.viewsCount.toLocaleString()} {t(lang, 'views')}
        </span>
        {renderActions()}
      </div>
    </article>
  );
};
