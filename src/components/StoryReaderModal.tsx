import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  Heart,
  Lock,
  MessageSquare,
  Send,
  Share2,
  Smile,
  Sparkles,
  ThumbsUp,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  increment,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { AdPlacement, CommentItem, FontSizeScale, Language, ReactionType, Story } from '../types';
import { CATEGORY_LABELS, t } from '../i18n';
import { db, handleFirestoreError, makeSafeId, OperationType, clampStr } from '../firebase';
import { AdSlot } from './AdSlot';
import { SocialMediaPlayer } from './SocialMediaPlayer';

interface StoryReaderModalProps {
  story: Story;
  lang: Language;
  fontSize: FontSizeScale;
  isPremiumUser: boolean;
  isBookmarked: boolean;
  isOfflineSaved: boolean;
  user: User | null;
  ads: AdPlacement[];
  onChangeFontSize: (size: FontSizeScale) => void;
  onClose: () => void;
  onOpenAuthor: (authorId: string) => void;
  onToggleBookmark: (story: Story) => void;
  onToggleOffline: (story: Story) => void;
  onOpenPremium: () => void;
  onSignIn: () => void;
  onAdClick: (adId: string) => void;
}

const FONT_SIZE_CLASSES: Record<FontSizeScale, string> = {
  sm: 'text-[15px] leading-[1.75]',
  md: 'text-[17px] leading-[1.8]',
  lg: 'text-[19px] leading-[1.85]',
  xl: 'text-[22px] leading-[1.9]',
};

export const StoryReaderModal: React.FC<StoryReaderModalProps> = ({
  story,
  lang,
  fontSize,
  isPremiumUser,
  isBookmarked,
  isOfflineSaved,
  user,
  ads,
  onChangeFontSize,
  onClose,
  onOpenAuthor,
  onToggleBookmark,
  onToggleOffline,
  onOpenPremium,
  onSignIn,
  onAdClick,
}) => {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [userReaction, setUserReaction] = useState<ReactionType | null>(null);
  const [reactionCount, setReactionCount] = useState(story.likesCount);
  const [copiedLink, setCopiedLink] = useState(false);

  const title = lang === 'bn' ? story.titleBn : story.titleEn;
  const excerpt = lang === 'bn' ? story.excerptBn : story.excerptEn;
  const content = lang === 'bn' ? story.contentBn : story.contentEn;
  const paragraphs = content.split(/\n+/).filter((p) => p.trim().length > 0);
  const midIndex = Math.max(1, Math.floor(paragraphs.length / 2));
  const locked = story.isPremium && !isPremiumUser;

  useEffect(() => {
    setReactionCount(story.likesCount);
  }, [story.id, story.likesCount]);

  // Increment read count once for signed-in reader if story exists in Firestore
  useEffect(() => {
    if (!user || !user.emailVerified) return;
    const storyRef = doc(db, 'stories', story.id);
    updateDoc(storyRef, { viewsCount: increment(1) }).catch(() => {
      // Story may be local-only fallback if catalog not yet seeded
    });
  }, [story.id, user]);

  // Subscribe to comments on published story
  useEffect(() => {
    const path = `stories/${story.id}/comments`;
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: CommentItem[] = snap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            storyId: String(data.storyId ?? story.id),
            authorId: String(data.authorId ?? ''),
            authorName: String(data.authorName ?? 'Reader'),
            authorAvatar: typeof data.authorAvatar === 'string' ? data.authorAvatar : undefined,
            content: String(data.content ?? ''),
            createdAt: created,
          };
        });
        setComments(items);
      },
      () => {
        // Silently tolerate if story doc hasn't been seeded to Firestore yet
      }
    );
    return unsub;
  }, [story.id]);

  // Subscribe to user's own reaction
  useEffect(() => {
    if (!user) {
      setUserReaction(null);
      return;
    }
    const reactionRef = doc(db, `stories/${story.id}/reactions`, user.uid);
    const unsub = onSnapshot(
      reactionRef,
      (snap) => {
        if (snap.exists()) {
          setUserReaction((snap.data().type as ReactionType) ?? null);
        } else {
          setUserReaction(null);
        }
      },
      () => {}
    );
    return unsub;
  }, [story.id, user]);

  const handleReact = async (type: ReactionType) => {
    if (!user) {
      onSignIn();
      return;
    }
    const reactionPath = `stories/${story.id}/reactions`;
    try {
      await setDoc(doc(db, reactionPath, user.uid), {
        storyId: story.id,
        userId: user.uid,
        type,
        createdAt: serverTimestamp(),
      });
      if (!userReaction) {
        setReactionCount((c) => c + 1);
        await updateDoc(doc(db, 'stories', story.id), { likesCount: increment(1) }).catch(() => {});
      }
      setUserReaction(type);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${reactionPath}/${user.uid}`);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const cleanText = clampStr(commentText, 1500);
    if (!cleanText) return;
    setSubmittingComment(true);
    const commentId = makeSafeId('cmt');
    const path = `stories/${story.id}/comments`;
    try {
      await setDoc(doc(db, path, commentId), {
        id: commentId,
        storyId: story.id,
        authorId: user.uid,
        authorName: clampStr(user.displayName || 'পাঠক', 120),
        authorAvatar: clampStr(user.photoURL || '', 600),
        content: cleanText,
        createdAt: serverTimestamp(),
      });
      setCommentText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `${path}/${commentId}`);
    } finally {
      setSubmittingComment(false);
    }
  };

  const shareUrl = `${window.location.origin}/?story=${encodeURIComponent(story.id)}`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {}
  };

  const openSocialShare = (network: 'facebook' | 'twitter' | 'whatsapp') => {
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(title);
    const urls = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      whatsapp: `https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`,
    };
    window.open(urls[network], '_blank', 'noopener,noreferrer');
  };

  const reactions: { type: ReactionType; labelBn: string; labelEn: string; Icon: React.FC<{ className?: string }> }[] = [
    { type: 'like', labelBn: 'ভালো লেগেছে', labelEn: 'Like', Icon: ThumbsUp },
    { type: 'love', labelBn: 'অসাধারণ', labelEn: 'Love', Icon: Heart },
    { type: 'emotional', labelBn: 'আবেগপ্রবণ', labelEn: 'Touching', Icon: Smile },
    { type: 'thoughtful', labelBn: 'ভাবনার খোরাক', labelEn: 'Insightful', Icon: Sparkles },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="min-h-screen px-2 sm:px-6 py-4 sm:py-8 flex justify-center">
        <div className="w-full max-w-3xl bg-white dark:bg-[#0D1117] border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
          {/* Reader Sticky Toolbar */}
          <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D1117]/95 backdrop-blur border-b border-stone-200 dark:border-stone-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-stone-500 dark:text-stone-400">{t(lang, 'fontSize')}:</span>
              {(['sm', 'md', 'lg', 'xl'] as FontSizeScale[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onChangeFontSize(sz)}
                  className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                    fontSize === sz
                      ? 'bg-red-700 text-white'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {sz.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onToggleBookmark(story)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  isBookmarked
                    ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                {isBookmarked ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isBookmarked ? t(lang, 'bookmarked') : t(lang, 'bookmark')}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleOffline(story)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  isOfflineSaved
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                {isOfflineSaved ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isOfflineSaved ? t(lang, 'savedOffline') : t(lang, 'saveOffline')}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close reader"
                className="p-1.5 rounded-md text-stone-500 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Story Body */}
          <article className="px-4 sm:px-8 py-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400 mb-3">
              <span className="font-semibold text-red-700 dark:text-red-400">
                {CATEGORY_LABELS[story.category]?.[lang] ?? story.category}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenAuthor(story.authorId)}
                className="font-medium text-stone-800 dark:text-stone-200 hover:underline"
              >
                {story.authorName}
              </button>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {story.readTimeMin} {t(lang, 'minutesRead')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {story.viewsCount.toLocaleString()} {t(lang, 'views')}
              </span>
            </div>

            <h1 className="font-editorial font-bold text-2xl sm:text-4xl leading-[1.25] text-stone-900 dark:text-stone-50">
              {title}
            </h1>
            <p className="mt-3 text-base sm:text-lg text-stone-600 dark:text-stone-300 leading-relaxed">
              {excerpt}
            </p>

            {/* Social Share Row */}
            <div className="mt-4 pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                <Share2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'shareStory')}:</span>
                <button
                  type="button"
                  onClick={() => openSocialShare('facebook')}
                  className="px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700"
                >
                  Facebook
                </button>
                <button
                  type="button"
                  onClick={() => openSocialShare('twitter')}
                  className="px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700"
                >
                  X
                </button>
                <button
                  type="button"
                  onClick={() => openSocialShare('whatsapp')}
                  className="px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedLink ? t(lang, 'copied') : t(lang, 'copyLink')}</span>
                </button>
              </div>
            </div>

            {/* Ad Slot: Story Top */}
            <AdSlot
              slot="story_top"
              ads={ads}
              isPremiumUser={isPremiumUser}
              lang={lang}
              onUpgradeClick={onOpenPremium}
              onAdClick={onAdClick}
            />

            {/* Cover Photo or Embedded Social Video */}
            {story.mediaUrl ? (
              <div className="my-5">
                <SocialMediaPlayer url={story.mediaUrl} title={title} lang={lang} />
              </div>
            ) : story.coverImage ? (
              <figure className="my-5">
                <img
                  src={story.coverImage}
                  alt={title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[420px] object-cover rounded-lg border border-stone-200 dark:border-stone-800"
                />
              </figure>
            ) : null}

            {/* Story Content (with Premium gate if locked, and Story Middle Ad) */}
            {locked ? (
              <div className="mt-6">
                <p className={`font-editorial text-stone-800 dark:text-stone-200 ${FONT_SIZE_CLASSES[fontSize]}`}>
                  {paragraphs[0]}
                </p>
                <div className="mt-6 border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#161B22] rounded-xl p-6 text-center">
                  <Lock className="w-6 h-6 text-amber-600 mx-auto" />
                  <h3 className="mt-2 font-editorial font-bold text-lg text-stone-900 dark:text-stone-100">
                    {lang === 'bn' ? 'প্রিমিয়াম গল্প — সম্পূর্ণ পড়তে সাবস্ক্রাইব করুন' : 'Premium Story — Subscribe to Read Full Edition'}
                  </h3>
                  <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
                    {lang === 'bn'
                      ? 'বিকাশ বা রকেটের মাধ্যমে প্রিমিয়াম সদস্যপদ নিলে সব প্রিমিয়াম গল্প ও বিজ্ঞাপন-মুক্ত পাঠ উপভোগ করতে পারবেন।'
                      : 'Unlock all premium stories and an ad-free reading experience via bKash or Rocket.'}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenPremium}
                    className="mt-4 px-5 py-2.5 text-sm font-medium bg-red-700 text-white rounded-lg hover:bg-red-800 transition-colors"
                  >
                    {t(lang, 'navPremium')}
                  </button>
                </div>
              </div>
            ) : (
              <div className={`mt-6 max-w-prose mx-auto space-y-5 font-editorial text-stone-800 dark:text-stone-200 ${FONT_SIZE_CLASSES[fontSize]}`}>
                {paragraphs.slice(0, midIndex).map((para, idx) => (
                  <p
                    key={`p1-${idx}`}
                    className={
                      idx === 0
                        ? 'first-letter:text-5xl first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:leading-none first-letter:text-red-700 dark:first-letter:text-red-400'
                        : ''
                    }
                  >
                    {para}
                  </p>
                ))}

                {/* Ad Slot: Story Middle */}
                <AdSlot
                  slot="story_middle"
                  ads={ads}
                  isPremiumUser={isPremiumUser}
                  lang={lang}
                  onUpgradeClick={onOpenPremium}
                  onAdClick={onAdClick}
                />

                {paragraphs.slice(midIndex).map((para, idx) => (
                  <p key={`p2-${idx}`}>{para}</p>
                ))}
              </div>
            )}

            {/* Ad Slot: Story Bottom */}
            <AdSlot
              slot="story_bottom"
              ads={ads}
              isPremiumUser={isPremiumUser}
              lang={lang}
              onUpgradeClick={onOpenPremium}
              onAdClick={onAdClick}
            />

            {/* Reactions Bar */}
            <div className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {reactions.map(({ type, labelBn, labelEn, Icon }) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleReact(type)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        userReaction === type
                          ? 'border-red-700 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400'
                          : 'border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? labelBn : labelEn}</span>
                    </button>
                  ))}
                </div>
                <span className="text-xs font-mono-tabular text-stone-500 dark:text-stone-400">
                  {reactionCount} {lang === 'bn' ? 'টি রিঅ্যাক্ট' : 'reactions'}
                </span>
              </div>
            </div>

            {/* Comments Section */}
            <section className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800">
              <div className="flex items-center gap-2 mb-4">
                <MessageSquare className="w-4 h-4 text-red-700 dark:text-red-400" />
                <h3 className="font-editorial font-bold text-lg text-stone-900 dark:text-stone-100">
                  {t(lang, 'commentsTitle')} ({comments.length})
                </h3>
              </div>

              {user ? (
                <form onSubmit={handlePostComment} className="mb-6">
                  <textarea
                    rows={3}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={t(lang, 'writeCommentPlaceholder')}
                    maxLength={1500}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#161B22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-700"
                  />
                  <div className="mt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={submittingComment || !commentText.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-lg hover:bg-red-800 disabled:opacity-50 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{t(lang, 'postComment')}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mb-6 p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#161B22] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-stone-600 dark:text-stone-400">{t(lang, 'signInToComment')}</p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-lg hover:bg-red-800"
                  >
                    {t(lang, 'login')}
                  </button>
                </div>
              )}

              <div className="space-y-4">
                {comments.length === 0 ? (
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    {lang === 'bn' ? 'প্রথম মন্তব্যটি আপনার হতে পারে।' : 'Be the first reader to comment.'}
                  </p>
                ) : (
                  comments.map((cmt) => (
                    <div
                      key={cmt.id}
                      className="pb-4 border-b border-stone-100 dark:border-stone-800/80 last:border-b-0"
                    >
                      <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {cmt.authorName}
                        </span>
                        <span className="font-mono-tabular">
                          {new Date(cmt.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US')}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                        {cmt.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
};
