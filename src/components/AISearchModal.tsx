import React, { useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import { Language, Story } from '../types';
import { CATEGORY_LABELS, t } from '../i18n';

interface AISearchModalProps {
  stories: Story[];
  lang: Language;
  onClose: () => void;
  onOpenStory: (story: Story) => void;
}

export const AISearchModal: React.FC<AISearchModalProps> = ({
  stories,
  lang,
  onClose,
  onOpenStory,
}) => {
  const [queryText, setQueryText] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiMatchedIds, setAiMatchedIds] = useState<string[] | null>(null);
  const [aiSummary, setAiSummary] = useState('');
  const [suggestedTopics, setSuggestedTopics] = useState<string[]>([
    lang === 'bn' ? 'রহস্য ও সুন্দরবন' : 'Sundarbans Mystery',
    lang === 'bn' ? 'পুরান ঢাকার বৃষ্টি' : 'Old Dhaka Monsoon',
    lang === 'bn' ? 'ভৌতিক রেলস্টেশন' : 'Midnight Railway Horror',
    lang === 'bn' ? 'ভিডিও গল্প' : 'Video Stories',
  ]);
  const [errorMsg, setErrorMsg] = useState('');

  const qLower = queryText.trim().toLowerCase();
  const instantMatches = qLower
    ? stories.filter(
        (s) =>
          s.titleBn.toLowerCase().includes(qLower) ||
          s.titleEn.toLowerCase().includes(qLower) ||
          s.excerptBn.toLowerCase().includes(qLower) ||
          s.excerptEn.toLowerCase().includes(qLower) ||
          s.authorName.toLowerCase().includes(qLower) ||
          CATEGORY_LABELS[s.category]?.bn.toLowerCase().includes(qLower) ||
          CATEGORY_LABELS[s.category]?.en.toLowerCase().includes(qLower)
      )
    : stories.slice(0, 4);

  const displayedStories =
    aiMatchedIds && aiMatchedIds.length > 0
      ? aiMatchedIds
          .map((id) => stories.find((s) => s.id === id))
          .filter((s): s is Story => !!s)
      : instantMatches;

  const runAISearch = async (overrideQuery?: string) => {
    const activeQ = (overrideQuery ?? queryText).trim();
    if (!activeQ) return;
    if (overrideQuery) setQueryText(overrideQuery);
    setLoadingAI(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: activeQ,
          lang,
          stories: stories.map((s) => ({
            id: s.id,
            titleBn: s.titleBn,
            titleEn: s.titleEn,
            excerptBn: s.excerptBn,
            excerptEn: s.excerptEn,
            category: s.category,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'AI search unavailable');
        setAiMatchedIds(null);
      } else {
        setAiMatchedIds(Array.isArray(data.matchedIds) ? data.matchedIds : []);
        setAiSummary(typeof data.aiSummary === 'string' ? data.aiSummary : '');
        if (Array.isArray(data.suggestedQueries) && data.suggestedQueries.length > 0) {
          setSuggestedTopics(data.suggestedQueries);
        }
      }
    } catch {
      setErrorMsg(lang === 'bn' ? 'অফলাইন অবস্থায় শুধু লোকাল সার্চ কাজ করবে।' : 'Offline mode: showing local matches.');
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search stories"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto flex items-start justify-center p-4 pt-12"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#0D1117] border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-200 dark:border-stone-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-stone-400 shrink-0" />
          <input
            type="search"
            autoFocus
            value={queryText}
            onChange={(e) => {
              setQueryText(e.target.value);
              setAiMatchedIds(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void runAISearch();
              }
            }}
            placeholder={t(lang, 'searchPlaceholder')}
            className="flex-1 bg-transparent text-base text-stone-900 dark:text-stone-100 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void runAISearch()}
            disabled={loadingAI || !queryText.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-red-700 text-white rounded-lg hover:bg-red-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{loadingAI ? '...' : t(lang, 'aiSearchBtn')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Smart Recommendations */}
          <div>
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-2">
              {lang === 'bn' ? 'স্বয়ংক্রিয় সুপারিশকৃত বিষয়:' : 'Recommended Search Topics:'}
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestedTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => void runAISearch(topic)}
                  className="px-3 py-1 text-xs font-medium rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#161B22] text-stone-700 dark:text-stone-300 hover:border-red-700 dark:hover:border-red-500 transition-colors"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {aiSummary && (
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 text-xs text-stone-700 dark:text-stone-300">
              {aiSummary}
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-amber-700 dark:text-amber-400">{errorMsg}</p>
          )}

          <div className="space-y-3">
            {displayedStories.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400 py-4 text-center">
                {t(lang, 'noStoriesFound')}
              </p>
            ) : (
              displayedStories.map((story) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStory(story);
                  }}
                  className="w-full text-left p-3.5 rounded-lg border border-stone-200 dark:border-stone-800 hover:border-red-700 dark:hover:border-red-500 transition-colors flex items-start gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-red-700 dark:text-red-400">
                      {CATEGORY_LABELS[story.category]?.[lang]} · {story.authorName}
                    </div>
                    <h4 className="mt-1 font-editorial font-semibold text-base text-stone-900 dark:text-stone-100">
                      {lang === 'bn' ? story.titleBn : story.titleEn}
                    </h4>
                    <p className="mt-1 text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                      {lang === 'bn' ? story.excerptBn : story.excerptEn}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
