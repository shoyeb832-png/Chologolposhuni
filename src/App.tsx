import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { Radio, WifiOff } from 'lucide-react';
import {
  AdPlacement,
  AuthorProfile,
  BookmarkItem,
  FontSizeScale,
  Language,
  NotificationItem,
  SiteConfig,
  Story,
  StoryCategory,
  SubscriptionOrder,
  UserPublicProfile,
} from './types';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { SEED_ADS, SEED_AUTHORS, SEED_NOTIFICATIONS, SEED_SITE_CONFIG, SEED_STORIES } from './data/seedCatalog';
import {
  cacheCatalogSnapshot,
  getCachedCatalogSnapshot,
  getOfflineStories,
  removeOfflineStory,
  saveStoryOffline,
} from './utils/offlineDb';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { CATEGORY_LABELS, t } from './i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DateBar } from './components/DateBar';
import { TopHeader } from './components/TopHeader';
import { AdSlot } from './components/AdSlot';
import { StoryCard } from './components/StoryCard';
import { SocialMediaPlayer } from './components/SocialMediaPlayer';
import { StoryReaderModal } from './components/StoryReaderModal';
import { AuthorProfileModal } from './components/AuthorProfileModal';
import { AISearchModal } from './components/AISearchModal';
import { SubmitStoryModal } from './components/SubmitStoryModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { AccountDashboardModal } from './components/AccountDashboardModal';
import { NotificationsModal } from './components/NotificationsModal';

function toIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem('cgs_lang') === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );
  const [fontSize, setFontSize] = useState<FontSizeScale>('md');
  const [activeCategory, setActiveCategory] = useState<StoryCategory>('all');
  const [activeSection, setActiveSection] = useState<'home' | 'live'>('home');

  // Auth & User State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserPublicProfile | null>(null);
  const [authError, setAuthError] = useState('');

  // Catalog & Portal Data
  const [stories, setStories] = useState<Story[]>(() => {
    const cached = getCachedCatalogSnapshot();
    return cached.length > 0 ? cached : SEED_STORIES;
  });
  const [authors, setAuthors] = useState<AuthorProfile[]>(SEED_AUTHORS);
  const [ads, setAds] = useState<AdPlacement[]>(SEED_ADS);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(SEED_SITE_CONFIG);
  const [notifications, setNotifications] = useState<NotificationItem[]>(SEED_NOTIFICATIONS);

  // User Collections
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [offlineStories, setOfflineStories] = useState<Story[]>(() => getOfflineStories());
  const [mySubmissions, setMySubmissions] = useState<Story[]>([]);
  const [orders, setOrders] = useState<SubscriptionOrder[]>([]);

  // Active Modals
  const [readingStory, setReadingStory] = useState<Story | null>(null);
  const [activeAuthor, setActiveAuthor] = useState<AuthorProfile | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showWrite, setShowWrite] = useState(false);
  const [showPremium, setShowPremium] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const isPremiumUser = Boolean(userProfile?.isPremium);

  // Sync Dark Mode Class on <html>
  const toggleDark = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('cgs_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('cgs_theme', 'light');
      }
      return next;
    });
  };

  const toggleLang = () => {
    setLang((prev) => {
      const next = prev === 'bn' ? 'en' : 'bn';
      localStorage.setItem('cgs_lang', next);
      return next;
    });
  };

  // Dynamic SEO Document Title & Description
  useEffect(() => {
    if (readingStory) {
      document.title = readingStory.seoTitle || `${readingStory.titleBn} | চলো গল্প শুনি`;
    } else {
      document.title =
        siteConfig.seoDefaultTitle || 'চলো গল্প শুনি | Cholo Golpo Shuni – বাংলা গল্প ও সাহিত্য পোর্টাল';
    }
  }, [readingStory, siteConfig.seoDefaultTitle]);

  // Firebase Auth Listener & Profile Bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setUserProfile(null);
        setBookmarks([]);
        setMySubmissions([]);
        setOrders([]);
        return;
      }
      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName || 'পাঠক').slice(0, 120),
            avatarUrl: (firebaseUser.photoURL || '').slice(0, 600),
            bio: '',
            role: 'reader',
            isPremium: false,
            preferredLang: lang,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, `users/${firebaseUser.uid}/private`, 'info'), {
            uid: firebaseUser.uid,
            email: (firebaseUser.email || '').slice(0, 254),
            subscriptionPlan: 'free',
            updatedAt: serverTimestamp(),
          });
          setUserProfile({
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || 'পাঠক',
            avatarUrl: firebaseUser.photoURL || '',
            role: 'reader',
            isPremium: false,
            preferredLang: lang,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        } else {
          const d = snap.data();
          setUserProfile({
            uid: firebaseUser.uid,
            displayName: String(d.displayName ?? firebaseUser.displayName ?? 'পাঠক'),
            avatarUrl: typeof d.avatarUrl === 'string' ? d.avatarUrl : '',
            bio: typeof d.bio === 'string' ? d.bio : '',
            role: (d.role as UserPublicProfile['role']) ?? 'reader',
            isPremium: Boolean(d.isPremium),
            preferredLang: d.preferredLang === 'en' ? 'en' : 'bn',
            createdAt: toIso(d.createdAt),
            updatedAt: toIso(d.updatedAt),
          });
        }
      } catch (err) {
        console.error('Profile sync error:', err);
      }
    });
    return unsub;
  }, []);

  // Load Published Stories & Public Portal Config from Firestore (with offline cache fallback)
  useEffect(() => {
    const loadPublicCatalog = async () => {
      try {
        const storiesQuery = query(
          collection(db, 'stories'),
          where('status', '==', 'published'),
          orderBy('createdAt', 'desc'),
          limit(40)
        );
        const storiesSnap = await getDocs(storiesQuery);
        if (!storiesSnap.empty) {
          const loadedStories: Story[] = storiesSnap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              titleBn: String(x.titleBn ?? ''),
              titleEn: String(x.titleEn ?? ''),
              excerptBn: String(x.excerptBn ?? ''),
              excerptEn: String(x.excerptEn ?? ''),
              contentBn: String(x.contentBn ?? ''),
              contentEn: String(x.contentEn ?? ''),
              category: x.category ?? 'mystery',
              coverImage: String(x.coverImage ?? ''),
              mediaType: x.mediaType ?? 'article',
              mediaUrl: typeof x.mediaUrl === 'string' ? x.mediaUrl : undefined,
              authorId: String(x.authorId ?? ''),
              authorName: String(x.authorName ?? ''),
              authorAvatar: typeof x.authorAvatar === 'string' ? x.authorAvatar : undefined,
              status: x.status ?? 'published',
              featured: Boolean(x.featured),
              isPremium: Boolean(x.isPremium),
              readTimeMin: Number(x.readTimeMin ?? 5),
              viewsCount: Number(x.viewsCount ?? 0),
              likesCount: Number(x.likesCount ?? 0),
              seoTitle: typeof x.seoTitle === 'string' ? x.seoTitle : undefined,
              seoDescription: typeof x.seoDescription === 'string' ? x.seoDescription : undefined,
              seoKeywords: Array.isArray(x.seoKeywords) ? x.seoKeywords : undefined,
              createdAt: toIso(x.createdAt),
              updatedAt: toIso(x.updatedAt),
            };
          });
          setStories(loadedStories);
          cacheCatalogSnapshot(loadedStories);
        }

        const authorsSnap = await getDocs(query(collection(db, 'authors'), limit(30)));
        if (!authorsSnap.empty) {
          setAuthors(
            authorsSnap.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                displayName: String(x.displayName ?? ''),
                bioBn: String(x.bioBn ?? ''),
                bioEn: String(x.bioEn ?? ''),
                avatarUrl: typeof x.avatarUrl === 'string' ? x.avatarUrl : undefined,
                badge: typeof x.badge === 'string' ? x.badge : undefined,
                followersCount: Number(x.followersCount ?? 0),
                storiesCount: Number(x.storiesCount ?? 0),
                updatedAt: toIso(x.updatedAt),
              };
            })
          );
        }

        const adsSnap = await getDocs(query(collection(db, 'ads'), limit(20)));
        if (!adsSnap.empty) {
          setAds(
            adsSnap.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                slot: x.slot,
                title: String(x.title ?? ''),
                mode: x.mode === 'code' ? 'code' : 'link',
                targetUrl: typeof x.targetUrl === 'string' ? x.targetUrl : '',
                imageUrl: typeof x.imageUrl === 'string' ? x.imageUrl : '',
                htmlCode: typeof x.htmlCode === 'string' ? x.htmlCode : '',
                enabled: Boolean(x.enabled),
                clicksCount: Number(x.clicksCount ?? 0),
                impressionsCount: Number(x.impressionsCount ?? 0),
                updatedAt: toIso(x.updatedAt),
              };
            })
          );
        }

        const cfgSnap = await getDoc(doc(db, 'site_config', 'main'));
        if (cfgSnap.exists()) {
          const x = cfgSnap.data();
          setSiteConfig({
            id: cfgSnap.id,
            liveStreamTitleBn: typeof x.liveStreamTitleBn === 'string' ? x.liveStreamTitleBn : SEED_SITE_CONFIG.liveStreamTitleBn,
            liveStreamTitleEn: typeof x.liveStreamTitleEn === 'string' ? x.liveStreamTitleEn : SEED_SITE_CONFIG.liveStreamTitleEn,
            liveStreamUrl: typeof x.liveStreamUrl === 'string' ? x.liveStreamUrl : SEED_SITE_CONFIG.liveStreamUrl,
            isLiveActive: Boolean(x.isLiveActive),
            seoDefaultTitle: typeof x.seoDefaultTitle === 'string' ? x.seoDefaultTitle : SEED_SITE_CONFIG.seoDefaultTitle,
            seoDefaultDescription:
              typeof x.seoDefaultDescription === 'string' ? x.seoDefaultDescription : SEED_SITE_CONFIG.seoDefaultDescription,
            seoKeywords: Array.isArray(x.seoKeywords) ? x.seoKeywords : SEED_SITE_CONFIG.seoKeywords,
            updatedAt: toIso(x.updatedAt),
          });
        }
      } catch (err) {
        console.warn('Using offline/seed catalog:', err);
      }
    };

    void loadPublicCatalog();
  }, []);

  // Real-time listeners gated on authReady & user
  useEffect(() => {
    if (!authReady || !user) return;
    const bmPath = `users/${user.uid}/bookmarks`;
    const unsubBm = onSnapshot(
      query(collection(db, bmPath), limit(50)),
      (snap) => {
        setBookmarks(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              storyId: String(x.storyId ?? d.id),
              userId: String(x.userId ?? user.uid),
              titleBn: String(x.titleBn ?? ''),
              titleEn: String(x.titleEn ?? ''),
              category: String(x.category ?? ''),
              coverImage: typeof x.coverImage === 'string' ? x.coverImage : undefined,
              savedAt: toIso(x.savedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, bmPath)
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('targetUserId', 'in', ['all', user.uid]),
      limit(20)
    );
    const unsubNotif = onSnapshot(
      notifQuery,
      (snap) => {
        if (!snap.empty) {
          setNotifications(
            snap.docs.map((d) => {
              const x = d.data();
              return {
                id: d.id,
                titleBn: String(x.titleBn ?? ''),
                titleEn: String(x.titleEn ?? ''),
                messageBn: String(x.messageBn ?? ''),
                messageEn: String(x.messageEn ?? ''),
                storyId: typeof x.storyId === 'string' ? x.storyId : undefined,
                type: x.type ?? 'new_story',
                targetUserId: String(x.targetUserId ?? 'all'),
                createdAt: toIso(x.createdAt),
              };
            })
          );
        }
      },
      () => {}
    );

    const myStoriesQuery = query(
      collection(db, 'stories'),
      where('authorId', '==', user.uid),
      limit(25)
    );
    const unsubMyStories = onSnapshot(
      myStoriesQuery,
      (snap) => {
        setMySubmissions(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              titleBn: String(x.titleBn ?? ''),
              titleEn: String(x.titleEn ?? ''),
              excerptBn: String(x.excerptBn ?? ''),
              excerptEn: String(x.excerptEn ?? ''),
              contentBn: String(x.contentBn ?? ''),
              contentEn: String(x.contentEn ?? ''),
              category: x.category ?? 'mystery',
              coverImage: String(x.coverImage ?? ''),
              mediaType: x.mediaType ?? 'article',
              mediaUrl: typeof x.mediaUrl === 'string' ? x.mediaUrl : undefined,
              authorId: String(x.authorId ?? user.uid),
              authorName: String(x.authorName ?? ''),
              status: x.status ?? 'pending',
              featured: Boolean(x.featured),
              isPremium: Boolean(x.isPremium),
              readTimeMin: Number(x.readTimeMin ?? 5),
              viewsCount: Number(x.viewsCount ?? 0),
              likesCount: Number(x.likesCount ?? 0),
              createdAt: toIso(x.createdAt),
              updatedAt: toIso(x.updatedAt),
            };
          })
        );
      },
      () => {}
    );

    const ordersQuery = query(collection(db, 'subscriptions'), where('userId', '==', user.uid), limit(20));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        setOrders(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              userId: String(x.userId ?? ''),
              plan: x.plan === 'yearly' ? 'yearly' : 'monthly',
              paymentMethod: x.paymentMethod === 'rocket' ? 'rocket' : 'bkash',
              transactionId: String(x.transactionId ?? ''),
              senderLast4: String(x.senderLast4 ?? ''),
              amountBdt: Number(x.amountBdt ?? 0),
              status: x.status ?? 'pending',
              createdAt: toIso(x.createdAt),
              updatedAt: toIso(x.updatedAt),
            };
          })
        );
      },
      () => {}
    );

    return () => {
      unsubBm();
      unsubNotif();
      unsubMyStories();
      unsubOrders();
    };
  }, [authReady, user]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setShowAccount(false);
  };

  const handleToggleBookmark = async (story: Story) => {
    if (!user) {
      void handleSignIn();
      return;
    }
    const bmPath = `users/${user.uid}/bookmarks/${story.id}`;
    const already = bookmarks.some((b) => b.storyId === story.id);
    try {
      if (already) {
        await deleteDoc(doc(db, bmPath));
      } else {
        await setDoc(doc(db, bmPath), {
          storyId: story.id,
          userId: user.uid,
          titleBn: story.titleBn.slice(0, 200),
          titleEn: story.titleEn.slice(0, 200),
          category: story.category,
          coverImage: story.coverImage.slice(0, 600),
          savedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, bmPath);
    }
  };

  const handleToggleOffline = (story: Story) => {
    const exists = offlineStories.some((s) => s.id === story.id);
    if (exists) {
      setOfflineStories(removeOfflineStory(story.id));
    } else {
      setOfflineStories(saveStoryOffline(story));
    }
  };

  const handleOpenAuthor = (authorId: string) => {
    const found =
      authors.find((a) => a.id === authorId) || {
        id: authorId,
        displayName: stories.find((s) => s.authorId === authorId)?.authorName || 'তানভীর আহমেদ চৌধুরী',
        bioBn: 'চলো গল্প শুনি পোর্টালের নিয়মিত গল্পকার।',
        bioEn: 'Contributing writer at Cholo Golpo Shuni.',
        followersCount: 320,
        storiesCount: stories.filter((s) => s.authorId === authorId).length,
        updatedAt: new Date().toISOString(),
      };
    setActiveAuthor(found);
  };

  const handleAdClick = (adId: string) => {
    if (!user || !user.emailVerified) return;
    updateDoc(doc(db, 'ads', adId), { clicksCount: increment(1) }).catch(() => {});
  };

  const publishedStories = useMemo(
    () => stories.filter((s) => s.status === 'published'),
    [stories]
  );

  const filteredStories = useMemo(() => {
    if (activeCategory === 'all') return publishedStories;
    return publishedStories.filter((s) => s.category === activeCategory);
  }, [publishedStories, activeCategory]);

  const leadStory = useMemo(
    () => filteredStories.find((s) => s.featured) || filteredStories[0] || null,
    [filteredStories]
  );

  const secondaryTwoCol = useMemo(
    () => filteredStories.filter((s) => s.id !== leadStory?.id).slice(0, 2),
    [filteredStories, leadStory]
  );

  const remainingGridStories = useMemo(
    () => filteredStories.filter((s) => s.id !== leadStory?.id).slice(2),
    [filteredStories, leadStory]
  );

  const trendingStories = useMemo(
    () => [...publishedStories].sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 5),
    [publishedStories]
  );

  const videoStories = useMemo(
    () => publishedStories.filter((s) => s.mediaType !== 'article' && s.mediaUrl),
    [publishedStories]
  );

  const isBookmarked = (id: string) => bookmarks.some((b) => b.storyId === id);
  const isOfflineSaved = (id: string) => offlineStories.some((s) => s.id === id);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-white dark:bg-[#0D1117] text-stone-900 dark:text-stone-100">
        <DateBar lang={lang} />
        <TopHeader
          lang={lang}
          isDark={isDark}
          activeCategory={activeCategory}
          activeSection={activeSection}
          isSignedIn={Boolean(user)}
          userName={user?.displayName || undefined}
          unreadNotifCount={notifications.length}
          bookmarkCount={bookmarks.length}
          offlineCount={offlineStories.length}
          onSelectCategory={setActiveCategory}
          onSelectSection={setActiveSection}
          onToggleDark={toggleDark}
          onToggleLang={toggleLang}
          onOpenSearch={() => setShowSearch(true)}
          onOpenWrite={() => setShowWrite(true)}
          onOpenPremium={() => setShowPremium(true)}
          onOpenAccount={() => setShowAccount(true)}
          onOpenNotifications={() => setShowNotifications(true)}
          onSignIn={() => void handleSignIn()}
        />

        {!isOnline && (
          <div className="bg-amber-600 text-white text-xs font-medium py-2 px-4 flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            <span>{t(lang, 'offlineModeBanner')}</span>
          </div>
        )}

        {authError && (
          <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 pt-3">
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {authError}
            </div>
          </div>
        )}

        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 pb-12">
          {/* Topmost Strip Ad Slot */}
          <AdSlot
            slot="top"
            ads={ads}
            isPremiumUser={isPremiumUser}
            lang={lang}
            onUpgradeClick={() => setShowPremium(true)}
            onAdClick={handleAdClick}
          />

          {/* Head Leaderboard Ad Slot */}
          <AdSlot
            slot="head"
            ads={ads}
            isPremiumUser={isPremiumUser}
            lang={lang}
            onUpgradeClick={() => setShowPremium(true)}
            onAdClick={handleAdClick}
          />

          {/* Live Section View OR Front Page */}
          {activeSection === 'live' ? (
            <section className="py-4 space-y-5">
              <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <Radio className="w-5 h-5 text-red-700 dark:text-red-400" />
                  <h1 className="font-editorial font-bold text-2xl sm:text-3xl text-stone-900 dark:text-stone-100">
                    {t(lang, 'liveTitle')}
                  </h1>
                </div>
                <span className="text-xs font-semibold text-red-700 dark:text-red-400">
                  {siteConfig.isLiveActive ? t(lang, 'liveBadge') : lang === 'bn' ? 'অফলাইন' : 'Offline'}
                </span>
              </div>

              <div className="bg-stone-50 dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 rounded-xl p-4 sm:p-6">
                <h2 className="font-editorial font-semibold text-xl mb-4 text-stone-900 dark:text-stone-100">
                  {lang === 'bn' ? siteConfig.liveStreamTitleBn : siteConfig.liveStreamTitleEn}
                </h2>
                {siteConfig.liveStreamUrl ? (
                  <SocialMediaPlayer
                    url={siteConfig.liveStreamUrl}
                    title={siteConfig.liveStreamTitleBn || 'Live Broadcast'}
                    lang={lang}
                  />
                ) : (
                  <p className="text-sm text-stone-500">
                    {lang === 'bn' ? 'লাইভ লিংক এখনো সেট করা হয়নি।' : 'No live stream link configured yet.'}
                  </p>
                )}
              </div>
            </section>
          ) : (
            <div className="space-y-10 pt-2">
              {/* Prothom Alo Broadsheet Hero Split: Left Featured + 2-Col | Right Trending + Live Strip */}
              {leadStory ? (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-8 space-y-6">
                    <StoryCard
                      story={leadStory}
                      variant="featured"
                      lang={lang}
                      isBookmarked={isBookmarked(leadStory.id)}
                      isOfflineSaved={isOfflineSaved(leadStory.id)}
                      onOpenStory={setReadingStory}
                      onOpenAuthor={handleOpenAuthor}
                      onToggleBookmark={handleToggleBookmark}
                      onToggleOffline={handleToggleOffline}
                    />

                    {/* 2-Column Editorial Story Grid */}
                    {secondaryTwoCol.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {secondaryTwoCol.map((story) => (
                          <StoryCard
                            key={story.id}
                            story={story}
                            variant="grid-2"
                            lang={lang}
                            isBookmarked={isBookmarked(story.id)}
                            isOfflineSaved={isOfflineSaved(story.id)}
                            onOpenStory={setReadingStory}
                            onOpenAuthor={handleOpenAuthor}
                            onToggleBookmark={handleToggleBookmark}
                            onToggleOffline={handleToggleOffline}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Sidebar: Box Ad + Live Stream Mini Theater + Trending Stories */}
                  <aside className="lg:col-span-4 space-y-6 lg:border-l lg:border-stone-200 dark:lg:border-stone-800 lg:pl-6">
                    <AdSlot
                      slot="sidebar"
                      ads={ads}
                      isPremiumUser={isPremiumUser}
                      lang={lang}
                      onUpgradeClick={() => setShowPremium(true)}
                      onAdClick={handleAdClick}
                    />
                    {siteConfig.isLiveActive && siteConfig.liveStreamUrl && (
                      <div className="border border-stone-200 dark:border-stone-800 rounded-lg p-4 bg-stone-50 dark:bg-[#161B22]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 dark:text-red-400">
                            <Radio className="w-3.5 h-3.5" />
                            <span>{t(lang, 'liveBadge')}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveSection('live')}
                            className="text-xs text-stone-600 dark:text-stone-400 hover:underline"
                          >
                            {lang === 'bn' ? 'বড় পর্দায় দেখুন' : 'Expand'}
                          </button>
                        </div>
                        <SocialMediaPlayer
                          url={siteConfig.liveStreamUrl}
                          title={siteConfig.liveStreamTitleBn || 'Live'}
                          lang={lang}
                          compact
                        />
                        <p className="mt-2 text-xs font-medium text-stone-800 dark:text-stone-200 line-clamp-2">
                          {lang === 'bn' ? siteConfig.liveStreamTitleBn : siteConfig.liveStreamTitleEn}
                        </p>
                      </div>
                    )}

                    <div>
                      <h2 className="font-editorial font-bold text-lg pb-2 border-b-2 border-red-700 dark:border-red-500 text-stone-900 dark:text-stone-100">
                        {t(lang, 'trendingLabel')}
                      </h2>
                      <div className="mt-1">
                        {trendingStories.map((story) => (
                          <StoryCard
                            key={story.id}
                            story={story}
                            variant="compact"
                            lang={lang}
                            isBookmarked={isBookmarked(story.id)}
                            isOfflineSaved={isOfflineSaved(story.id)}
                            onOpenStory={setReadingStory}
                            onOpenAuthor={handleOpenAuthor}
                            onToggleBookmark={handleToggleBookmark}
                            onToggleOffline={handleToggleOffline}
                          />
                        ))}
                      </div>
                    </div>
                  </aside>
                </section>
              ) : (
                <div className="py-12 text-center border border-stone-200 dark:border-stone-800 rounded-xl">
                  <p className="text-stone-600 dark:text-stone-400">{t(lang, 'noStoriesFound')}</p>
                </div>
              )}

              {/* Middle Ad Placement */}
              <AdSlot
                slot="middle"
                ads={ads}
                isPremiumUser={isPremiumUser}
                lang={lang}
                onUpgradeClick={() => setShowPremium(true)}
                onAdClick={handleAdClick}
              />

              {/* 3-Column Stories Section */}
              {remainingGridStories.length > 0 && (
                <section>
                  <div className="flex items-center justify-between pb-3 mb-5 border-b border-stone-200 dark:border-stone-800">
                    <h2 className="font-editorial font-bold text-2xl text-stone-900 dark:text-stone-100">
                      {activeCategory === 'all'
                        ? t(lang, 'latestStories')
                        : CATEGORY_LABELS[activeCategory][lang]}
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {remainingGridStories.map((story) => (
                      <StoryCard
                        key={story.id}
                        story={story}
                        variant="grid-3"
                        lang={lang}
                        isBookmarked={isBookmarked(story.id)}
                        isOfflineSaved={isOfflineSaved(story.id)}
                        onOpenStory={setReadingStory}
                        onOpenAuthor={handleOpenAuthor}
                        onToggleBookmark={handleToggleBookmark}
                        onToggleOffline={handleToggleOffline}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Embedded Social Video Stories Showcase (YouTube / Instagram / TikTok) */}
              {videoStories.length > 0 && (
                <section className="pt-4 border-t border-stone-200 dark:border-stone-800">
                  <h2 className="font-editorial font-bold text-2xl text-stone-900 dark:text-stone-100 mb-5">
                    {t(lang, 'videoStories')}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {videoStories.slice(0, 4).map((vs) => (
                      <div
                        key={vs.id}
                        className="border border-stone-200 dark:border-stone-800 rounded-xl p-4 bg-stone-50/50 dark:bg-[#161B22]"
                      >
                        <SocialMediaPlayer
                          url={vs.mediaUrl}
                          title={lang === 'bn' ? vs.titleBn : vs.titleEn}
                          lang={lang}
                          compact
                          autoPlayInline
                        />
                        <button
                          type="button"
                          onClick={() => setReadingStory(vs)}
                          className="mt-3 text-left font-editorial font-bold text-lg text-stone-900 dark:text-stone-100 hover:text-red-700 dark:hover:text-red-400 transition-colors"
                        >
                          {lang === 'bn' ? vs.titleBn : vs.titleEn}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Bottom Ad Slot */}
          <AdSlot
            slot="bottom"
            ads={ads}
            isPremiumUser={isPremiumUser}
            lang={lang}
            onUpgradeClick={() => setShowPremium(true)}
            onAdClick={handleAdClick}
          />
        </main>

        {/* Social Pop Ad (shown after dwell, hidden for Ad-Free Premium) */}
        <AdSlot
          slot="social_pop"
          ads={ads}
          isPremiumUser={isPremiumUser}
          lang={lang}
          onUpgradeClick={() => setShowPremium(true)}
          onAdClick={handleAdClick}
        />

        {/* Editorial Footer */}
        <footer className="border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#090D12]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-600 dark:text-stone-400">
            <div>
              <span className="font-editorial font-bold text-base text-red-700 dark:text-red-500">
                {t(lang, 'brand')}
              </span>
              <p className="mt-1">
                © ২০২৬ chologolposhuni.com · {t(lang, 'editionTag')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 font-medium">
              <button type="button" onClick={() => setShowWrite(true)} className="hover:text-red-700 dark:hover:text-red-400">
                {t(lang, 'navWrite')}
              </button>
              <button type="button" onClick={() => setShowPremium(true)} className="hover:text-red-700 dark:hover:text-red-400">
                {t(lang, 'navPremium')}
              </button>
              <button type="button" onClick={() => setShowAccount(true)} className="hover:text-red-700 dark:hover:text-red-400">
                {lang === 'bn' ? 'অফলাইন ও বুকমার্ক' : 'Offline & Bookmarks'}
              </button>
              <button type="button" onClick={() => setShowSearch(true)} className="hover:text-red-700 dark:hover:text-red-400">
                {t(lang, 'aiSearchBtn')}
              </button>
            </div>
          </div>
        </footer>

        {/* Modals */}
        {readingStory && (
          <StoryReaderModal
            story={readingStory}
            lang={lang}
            fontSize={fontSize}
            isPremiumUser={isPremiumUser}
            isBookmarked={isBookmarked(readingStory.id)}
            isOfflineSaved={isOfflineSaved(readingStory.id)}
            user={user}
            ads={ads}
            onChangeFontSize={setFontSize}
            onClose={() => setReadingStory(null)}
            onOpenAuthor={(authorId) => {
              setReadingStory(null);
              handleOpenAuthor(authorId);
            }}
            onToggleBookmark={handleToggleBookmark}
            onToggleOffline={handleToggleOffline}
            onOpenPremium={() => {
              setReadingStory(null);
              setShowPremium(true);
            }}
            onSignIn={() => void handleSignIn()}
            onAdClick={handleAdClick}
          />
        )}

        {activeAuthor && (
          <AuthorProfileModal
            author={activeAuthor}
            stories={publishedStories}
            lang={lang}
            onClose={() => setActiveAuthor(null)}
            onOpenStory={setReadingStory}
          />
        )}

        {showSearch && (
          <AISearchModal
            stories={publishedStories}
            lang={lang}
            onClose={() => setShowSearch(false)}
            onOpenStory={setReadingStory}
          />
        )}

        {showWrite && (
          <SubmitStoryModal
            user={user}
            lang={lang}
            onClose={() => setShowWrite(false)}
            onSignIn={() => void handleSignIn()}
            onSubmitted={() => {}}
          />
        )}

        {showPremium && (
          <SubscriptionModal
            user={user}
            isPremiumUser={isPremiumUser}
            lang={lang}
            onClose={() => setShowPremium(false)}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {showAccount && (
          <AccountDashboardModal
            user={user}
            profile={userProfile}
            bookmarks={bookmarks}
            offlineStories={offlineStories}
            mySubmissions={mySubmissions}
            myOrders={orders}
            allStories={publishedStories}
            lang={lang}
            onClose={() => setShowAccount(false)}
            onOpenStory={setReadingStory}
            onRemoveOffline={(id) => setOfflineStories(removeOfflineStory(id))}
            onOpenPremium={() => {
              setShowAccount(false);
              setShowPremium(true);
            }}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
          />
        )}

        {showNotifications && (
          <NotificationsModal
            notifications={notifications}
            stories={publishedStories}
            lang={lang}
            onClose={() => setShowNotifications(false)}
            onOpenStory={setReadingStory}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
