import React, { useEffect, useState } from 'react';
import { Bookmark, Download, Lock, LogOut, MessageCircle, Shield, Trash2, X } from 'lucide-react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { BookmarkItem, Language, Story, SubscriptionOrder, UserPublicProfile } from '../types';
import { t } from '../i18n';
import { clampStr, db, handleFirestoreError, makeSafeId, OperationType } from '../firebase';
import { decryptVaultText, encryptVaultText } from '../utils/crypto';

interface AccountDashboardModalProps {
  user: User | null;
  profile: UserPublicProfile | null;
  bookmarks: BookmarkItem[];
  offlineStories: Story[];
  mySubmissions: Story[];
  myOrders: SubscriptionOrder[];
  allStories: Story[];
  lang: Language;
  onClose: () => void;
  onOpenStory: (story: Story) => void;
  onRemoveOffline: (storyId: string) => void;
  onOpenPremium: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const AccountDashboardModal: React.FC<AccountDashboardModalProps> = ({
  user,
  profile,
  bookmarks,
  offlineStories,
  mySubmissions,
  myOrders,
  allStories,
  lang,
  onClose,
  onOpenStory,
  onRemoveOffline,
  onOpenPremium,
  onSignIn,
  onSignOut,
}) => {
  const [tab, setTab] = useState<'bookmarks' | 'offline' | 'vault' | 'feedback'>('bookmarks');
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const [vaultPlainText, setVaultPlainText] = useState('');
  const [vaultCipher, setVaultCipher] = useState('');
  const [vaultStatus, setVaultStatus] = useState('');

  const [fbCategory, setFbCategory] = useState<'general' | 'feature' | 'content' | 'bug'>('general');
  const [fbRating, setFbRating] = useState(5);
  const [fbMessage, setFbMessage] = useState('');
  const [fbSent, setFbSent] = useState(false);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, `users/${user.uid}/private`, 'info'))
      .then((snap) => {
        if (snap.exists()) {
          const enc = snap.data().encryptedNotes;
          if (typeof enc === 'string') setVaultCipher(enc);
        }
      })
      .catch(() => {});
  }, [user]);

  const handleSaveEncryptedNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !vaultPassphrase.trim()) return;
    try {
      const cipher = await encryptVaultText(vaultPlainText, vaultPassphrase);
      await setDoc(
        doc(db, `users/${user.uid}/private`, 'info'),
        {
          uid: user.uid,
          email: user.email || '',
          subscriptionPlan: profile?.isPremium ? 'monthly' : 'free',
          encryptedNotes: clampStr(cipher, 16000),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setVaultCipher(cipher);
      setVaultStatus(
        lang === 'bn' ? 'এন্ড-টু-এন্ড এনক্রিপ্ট করে সংরক্ষিত হয়েছে।' : 'Saved with AES-GCM encryption.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/info`);
    }
  };

  const handleDecryptNote = async () => {
    if (!vaultCipher || !vaultPassphrase.trim()) return;
    try {
      const plain = await decryptVaultText(vaultCipher, vaultPassphrase);
      setVaultPlainText(plain);
      setVaultStatus(lang === 'bn' ? 'নোট সফলভাবে ডিক্রিপ্ট হয়েছে।' : 'Decrypted successfully.');
    } catch {
      setVaultStatus(lang === 'bn' ? 'ভুল পাসওয়ার্ড/পাসফ্রেজ।' : 'Incorrect passphrase.');
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !fbMessage.trim()) return;
    const fbId = makeSafeId('fb');
    try {
      await setDoc(doc(db, 'feedback', fbId), {
        id: fbId,
        userId: user.uid,
        userName: clampStr(user.displayName || 'পাঠক', 120),
        category: fbCategory,
        rating: fbRating,
        message: clampStr(fbMessage, 2000),
        createdAt: serverTimestamp(),
      });
      setFbMessage('');
      setFbSent(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `feedback/${fbId}`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'account')}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto flex items-center justify-center p-4"
    >
      <div className="w-full max-w-3xl bg-white dark:bg-[#0D1117] border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <div>
            <h2 className="font-editorial font-bold text-lg text-stone-900 dark:text-stone-100">
              {user ? user.displayName || t(lang, 'account') : t(lang, 'account')}
            </h2>
            {user && (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {profile?.isPremium
                  ? lang === 'bn'
                    ? 'প্রিমিয়াম বিজ্ঞাপন-মুক্ত সদস্য'
                    : 'Ad-Free Premium Member'
                  : lang === 'bn'
                    ? 'ফ্রি পাঠক অ্যাকাউন্ট'
                    : 'Free Reader Account'}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-stone-200 dark:border-stone-800 rounded-lg text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t(lang, 'logout')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 border-b border-stone-200 dark:border-stone-800 flex items-center gap-4 overflow-x-auto no-scrollbar text-sm">
          <button
            type="button"
            onClick={() => setTab('bookmarks')}
            className={`pb-3 inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 transition-colors ${
              tab === 'bookmarks'
                ? 'border-red-700 text-red-700 dark:text-red-400 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>{lang === 'bn' ? `বুকমার্ক (${bookmarks.length})` : `Bookmarks (${bookmarks.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('offline')}
            className={`pb-3 inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 transition-colors ${
              tab === 'offline'
                ? 'border-red-700 text-red-700 dark:text-red-400 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'bn' ? `অফলাইন (${offlineStories.length})` : `Offline (${offlineStories.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('vault')}
            className={`pb-3 inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 transition-colors ${
              tab === 'vault'
                ? 'border-red-700 text-red-700 dark:text-red-400 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>{lang === 'bn' ? 'সুরক্ষিত নোট (E2EE)' : 'Encrypted Vault'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('feedback')}
            className={`pb-3 inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 transition-colors ${
              tab === 'feedback'
                ? 'border-red-700 text-red-700 dark:text-red-400 font-semibold'
                : 'border-transparent text-stone-600 dark:text-stone-400'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t(lang, 'feedbackTitle')}</span>
          </button>
        </div>

        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-5">
          {tab === 'bookmarks' && (
            <div className="space-y-4">
              {!user ? (
                <div className="text-center py-6">
                  <p className="text-sm text-stone-600 dark:text-stone-400 mb-3">
                    {lang === 'bn' ? 'সকল ডিভাইসে বুকমার্ক সিঙ্ক করতে লগইন করুন।' : 'Sign in to sync bookmarks across devices.'}
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-lg"
                  >
                    {t(lang, 'login')}
                  </button>
                </div>
              ) : bookmarks.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  {lang === 'bn' ? 'এখনো কোনো গল্প বুকমার্ক করা হয়নি।' : 'No bookmarked stories yet.'}
                </p>
              ) : (
                bookmarks.map((bm) => {
                  const found = allStories.find((s) => s.id === bm.storyId);
                  return (
                    <div
                      key={bm.storyId}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-stone-200 dark:border-stone-800"
                    >
                      <div className="min-w-0">
                        <h4 className="font-editorial font-semibold text-base text-stone-900 dark:text-stone-100 truncate">
                          {lang === 'bn' ? bm.titleBn : bm.titleEn}
                        </h4>
                        <p className="text-xs text-stone-500 dark:text-stone-400">{bm.category}</p>
                      </div>
                      {found && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenStory(found);
                          }}
                          className="px-3 py-1.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md shrink-0"
                        >
                          {lang === 'bn' ? 'পড়ুন' : 'Read'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}

              {user && mySubmissions.length > 0 && (
                <div className="pt-4 border-t border-stone-200 dark:border-stone-800">
                  <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-2">
                    {lang === 'bn' ? 'আমার জমা দেওয়া গল্পসমূহ' : 'My Submitted Stories'}
                  </h4>
                  <div className="space-y-2">
                    {mySubmissions.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-stone-50 dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 text-xs"
                      >
                        <span className="font-medium text-stone-800 dark:text-stone-200 truncate">
                          {lang === 'bn' ? s.titleBn : s.titleEn}
                        </span>
                        <span className="font-mono-tabular uppercase text-stone-600 dark:text-stone-400">
                          {s.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {user && myOrders.length > 0 && (
                <div className="pt-4 border-t border-stone-200 dark:border-stone-800">
                  <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-2">
                    {lang === 'bn' ? 'সাবস্ক্রিপশন অর্ডার' : 'Subscription Orders'}
                  </h4>
                  <div className="space-y-2">
                    {myOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-stone-50 dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 text-xs"
                      >
                        <span className="font-mono-tabular">
                          {ord.paymentMethod.toUpperCase()} · {ord.transactionId} · ৳{ord.amountBdt}
                        </span>
                        <span className="font-semibold uppercase text-stone-700 dark:text-stone-300">
                          {ord.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'offline' && (
            <div className="space-y-3">
              {offlineStories.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  {lang === 'bn'
                    ? 'অফলাইনে পড়ার জন্য যেকোনো গল্পের ডাউনলোড বাটনে ক্লিক করুন।'
                    : 'Tap the download icon on any story card to read offline without internet.'}
                </p>
              ) : (
                offlineStories.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-stone-200 dark:border-stone-800"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStory(s);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <h4 className="font-editorial font-semibold text-base text-stone-900 dark:text-stone-100 truncate">
                        {lang === 'bn' ? s.titleBn : s.titleEn}
                      </h4>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {s.authorName} · {s.readTimeMin} {t(lang, 'minutesRead')}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveOffline(s.id)}
                      aria-label="Remove offline copy"
                      className="p-2 text-stone-400 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'vault' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg bg-stone-50 dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-400 flex items-start gap-2">
                <Shield className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {lang === 'bn'
                    ? 'আপনার ব্যক্তিগত গল্পের নোট বা ডায়েরি ব্রাউজারেই AES-GCM এন্ড-টু-এন্ড এনক্রিপ্ট হয়ে ক্লাউডে জমা থাকে। পাসফ্রেজ ছাড়া কেউ এটি পড়তে পারবে না।'
                    : 'Your private reading notes are encrypted client-side using AES-GCM before syncing. Only your passphrase can decrypt them.'}
                </span>
              </div>

              {!user ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-lg"
                >
                  {t(lang, 'login')}
                </button>
              ) : (
                <form onSubmit={handleSaveEncryptedNote} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                      {lang === 'bn' ? 'গোপন পাসফ্রেজ (কী)' : 'Encryption Passphrase'}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        required
                        value={vaultPassphrase}
                        onChange={(e) => setVaultPassphrase(e.target.value)}
                        placeholder="••••••••"
                        className="flex-1 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm"
                      />
                      {vaultCipher && (
                        <button
                          type="button"
                          onClick={handleDecryptNote}
                          className="px-3 py-2 text-xs font-medium border border-stone-200 dark:border-stone-800 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
                        >
                          {lang === 'bn' ? 'ডিক্রিপ্ট করুন' : 'Decrypt'}
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    value={vaultPlainText}
                    onChange={(e) => setVaultPlainText(e.target.value)}
                    placeholder={lang === 'bn' ? 'আপনার সুরক্ষিত নোট লিখুন...' : 'Write your encrypted note...'}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm"
                  />
                  {vaultStatus && <p className="text-xs text-emerald-700 dark:text-emerald-400">{vaultStatus}</p>}
                  <div className="flex justify-between items-center">
                    <button
                      type="button"
                      onClick={onOpenPremium}
                      className="text-xs text-red-700 dark:text-red-400 hover:underline"
                    >
                      {t(lang, 'navPremium')}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-lg hover:bg-red-800"
                    >
                      {lang === 'bn' ? 'এনক্রিপ্ট ও সেভ করুন' : 'Encrypt & Save'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {tab === 'feedback' && (
            <div>
              {!user ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-lg"
                >
                  {t(lang, 'login')}
                </button>
              ) : fbSent ? (
                <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-800 dark:text-emerald-300">
                  {lang === 'bn' ? 'আপনার মূল্যবান মতামতের জন্য ধন্যবাদ!' : 'Thank you for your feedback!'}
                </div>
              ) : (
                <form onSubmit={handleSendFeedback} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        {lang === 'bn' ? 'বিষয়' : 'Category'}
                      </label>
                      <select
                        value={fbCategory}
                        onChange={(e) => setFbCategory(e.target.value as typeof fbCategory)}
                        className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm"
                      >
                        <option value="general">{lang === 'bn' ? 'সাধারণ মতামত' : 'General'}</option>
                        <option value="feature">{lang === 'bn' ? 'নতুন ফিচার' : 'Feature Request'}</option>
                        <option value="content">{lang === 'bn' ? 'গল্প ও কন্টেন্ট' : 'Story Content'}</option>
                        <option value="bug">{lang === 'bn' ? 'টেকনিক্যাল সমস্যা' : 'Bug Report'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        {lang === 'bn' ? 'রেটিং (১-৫)' : 'Rating (1-5)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={fbRating}
                        onChange={(e) => setFbRating(Number(e.target.value))}
                        className="w-full font-mono-tabular rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    required
                    minLength={3}
                    maxLength={2000}
                    value={fbMessage}
                    onChange={(e) => setFbMessage(e.target.value)}
                    placeholder={lang === 'bn' ? 'আমাদের ওয়েবসাইট সম্পর্কে আপনার পরামর্শ লিখুন...' : 'Share your feedback...'}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-lg hover:bg-red-800"
                  >
                    {lang === 'bn' ? 'মতামত পাঠান' : 'Submit Feedback'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
