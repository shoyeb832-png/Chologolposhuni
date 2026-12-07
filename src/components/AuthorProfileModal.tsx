import React from 'react';
import { BookOpen, Users, X } from 'lucide-react';
import { AuthorProfile, Language, Story } from '../types';
import { CATEGORY_LABELS, t } from '../i18n';

interface AuthorProfileModalProps {
  author: AuthorProfile;
  stories: Story[];
  lang: Language;
  onClose: () => void;
  onOpenStory: (story: Story) => void;
}

export const AuthorProfileModal: React.FC<AuthorProfileModalProps> = ({
  author,
  stories,
  lang,
  onClose,
  onOpenStory,
}) => {
  const authorStories = stories.filter((s) => s.authorId === author.id || s.authorName === author.displayName);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={author.displayName}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#0D1117] border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <h2 className="font-editorial font-bold text-lg text-stone-900 dark:text-stone-100">
            {lang === 'bn' ? 'লেখক পরিচিতি' : 'Author Profile'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-md text-stone-500 hover:text-stone-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
            <img
              src={author.avatarUrl || '/src/assets/images/author_editorial_portrait_1796644362251.jpg'}
              alt={author.displayName}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-full object-cover border border-stone-200 dark:border-stone-700"
            />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-red-700 dark:text-red-400 font-medium">
                <span>{author.badge || (lang === 'bn' ? 'লেখক' : 'Author')}</span>
              </div>
              <h3 className="mt-1 font-editorial font-bold text-2xl text-stone-900 dark:text-stone-100">
                {author.displayName}
              </h3>
              <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                {lang === 'bn' ? author.bioBn : author.bioEn}
              </p>
              <div className="mt-3 flex items-center gap-4 text-xs font-mono-tabular text-stone-500 dark:text-stone-400">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {author.followersCount.toLocaleString()} {lang === 'bn' ? 'অনুসারী' : 'followers'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  {authorStories.length} {lang === 'bn' ? 'টি গল্প' : 'stories'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-3">
              {t(lang, 'authorStories')}
            </h4>
            <div className="space-y-3 max-h-[320px] overflow-y-auto">
              {authorStories.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStory(s);
                  }}
                  className="w-full text-left p-3.5 rounded-lg border border-stone-200 dark:border-stone-800 hover:border-red-700 dark:hover:border-red-500 transition-colors"
                >
                  <div className="text-xs text-red-700 dark:text-red-400">
                    {CATEGORY_LABELS[s.category]?.[lang]} · {s.readTimeMin} {t(lang, 'minutesRead')}
                  </div>
                  <div className="mt-1 font-editorial font-semibold text-base text-stone-900 dark:text-stone-100">
                    {lang === 'bn' ? s.titleBn : s.titleEn}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
