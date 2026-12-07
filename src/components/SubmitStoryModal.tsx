import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { Language, MediaType, StoryCategory } from '../types';
import { CATEGORY_LABELS, t } from '../i18n';
import { clampStr, db, handleFirestoreError, makeSafeId, OperationType } from '../firebase';

interface SubmitStoryModalProps {
  user: User | null;
  lang: Language;
  onClose: () => void;
  onSignIn: () => void;
  onSubmitted: () => void;
}

export const SubmitStoryModal: React.FC<SubmitStoryModalProps> = ({
  user,
  lang,
  onClose,
  onSignIn,
  onSubmitted,
}) => {
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [excerptBn, setExcerptBn] = useState('');
  const [contentBn, setContentBn] = useState('');
  const [category, setCategory] = useState<Exclude<StoryCategory, 'all'>>('mystery');
  const [mediaType, setMediaType] = useState<MediaType>('article');
  const [mediaUrl, setMediaUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [doneMessage, setDoneMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    setSubmitting(true);
    const storyId = makeSafeId('usr_story');
    const cleanTitleBn = clampStr(titleBn, 200);
    const cleanTitleEn = clampStr(titleEn || cleanTitleBn, 200);
    const cleanExcerptBn = clampStr(excerptBn || contentBn.slice(0, 180), 500);
    const cleanContentBn = clampStr(contentBn, 40000);
    const wordCount = cleanContentBn.split(/\s+/).length;
    const readTimeMin = Math.max(1, Math.min(60, Math.ceil(wordCount / 160)));

    try {
      await setDoc(doc(db, 'stories', storyId), {
        id: storyId,
        titleBn: cleanTitleBn,
        titleEn: cleanTitleEn,
        excerptBn: cleanExcerptBn,
        excerptEn: cleanExcerptBn,
        contentBn: cleanContentBn,
        contentEn: cleanContentBn,
        category,
        coverImage: '/src/assets/images/story_village_library_1796644363257.jpg',
        mediaType,
        mediaUrl: mediaUrl.trim() ? clampStr(mediaUrl, 600) : '',
        authorId: user.uid,
        authorName: clampStr(user.displayName || 'পাঠক লেখক', 120),
        authorAvatar: clampStr(user.photoURL || '', 600),
        status: 'pending',
        featured: false,
        isPremium: false,
        readTimeMin,
        viewsCount: 0,
        likesCount: 0,
        seoTitle: clampStr(cleanTitleBn, 160),
        seoDescription: clampStr(cleanExcerptBn, 320),
        seoKeywords: [CATEGORY_LABELS[category].bn, 'চলো গল্প শুনি'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setDoneMessage(
        lang === 'bn'
          ? 'আপনার গল্পটি সফলভাবে জমা হয়েছে! অ্যাডমিন রিভিউয়ের পর এটি প্রকাশিত হবে।'
          : 'Your story has been submitted for editorial review before publication.'
      );
      onSubmitted();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `stories/${storyId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'submitStoryTitle')}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#0D1117] border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <h2 className="font-editorial font-bold text-lg text-stone-900 dark:text-stone-100">
            {t(lang, 'submitStoryTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto">
          <p className="text-xs text-stone-600 dark:text-stone-400 bg-stone-50 dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 rounded-lg p-3 mb-5">
            {t(lang, 'submitStoryNote')}
          </p>

          {!user ? (
            <div className="text-center py-6">
              <p className="text-sm text-stone-600 dark:text-stone-400 mb-4">
                {lang === 'bn' ? 'গল্প জমা দিতে অনুগ্রহ করে Google দিয়ে লগইন করুন।' : 'Please sign in with Google to submit a story.'}
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-2.5 text-sm font-medium bg-red-700 text-white rounded-lg hover:bg-red-800"
              >
                {t(lang, 'login')}
              </button>
            </div>
          ) : doneMessage ? (
            <div className="p-5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-800 dark:text-emerald-300">
              <p>{doneMessage}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 px-4 py-2 text-xs font-medium bg-emerald-700 text-white rounded-lg"
              >
                {lang === 'bn' ? 'ঠিক আছে' : 'Done'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    {lang === 'bn' ? 'গল্পের শিরোনাম (বাংলা) *' : 'Story Title (Bengali) *'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={200}
                    value={titleBn}
                    onChange={(e) => setTitleBn(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    {lang === 'bn' ? 'ইংরেজি শিরোনাম (ঐচ্ছিক)' : 'English Title (Optional)'}
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Exclude<StoryCategory, 'all'>)}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  >
                    {(['mystery', 'romantic', 'horror', 'inspiration', 'history', 'video', 'audio'] as const).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat][lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    {lang === 'bn' ? 'মাধ্যম (লেখা বা ভিডিও লিংক)' : 'Format'}
                  </label>
                  <select
                    value={mediaType}
                    onChange={(e) => setMediaType(e.target.value as MediaType)}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  >
                    <option value="article">{lang === 'bn' ? 'লিখিত গল্প' : 'Written Story'}</option>
                    <option value="youtube">YouTube Link</option>
                    <option value="instagram">Instagram Reel/Post</option>
                    <option value="tiktok">TikTok Video</option>
                    <option value="audio">{lang === 'bn' ? 'অডিও লিংক' : 'Audio URL'}</option>
                  </select>
                </div>
              </div>

              {mediaType !== 'article' && (
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    {lang === 'bn' ? 'YouTube / Instagram / TikTok লিংক' : 'Video / Audio URL'}
                  </label>
                  <input
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  {lang === 'bn' ? 'সংক্ষিপ্ত বিবরণ *' : 'Short Excerpt *'}
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={500}
                  value={excerptBn}
                  onChange={(e) => setExcerptBn(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  {lang === 'bn' ? 'সম্পূর্ণ গল্প *' : 'Full Story Content *'}
                </label>
                <textarea
                  rows={7}
                  required
                  minLength={10}
                  maxLength={40000}
                  value={contentBn}
                  onChange={(e) => setContentBn(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm text-stone-900 dark:text-stone-100 leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 rounded-lg"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-red-700 text-white rounded-lg hover:bg-red-800 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? '...' : lang === 'bn' ? 'রিভিউয়ের জন্য জমা দিন' : 'Submit for Review'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
