export type Language = 'bn' | 'en';
export type FontSizeScale = 'sm' | 'md' | 'lg' | 'xl';
export type StoryCategory =
  | 'all'
  | 'mystery'
  | 'romantic'
  | 'horror'
  | 'inspiration'
  | 'history'
  | 'video'
  | 'audio';

export type MediaType = 'article' | 'youtube' | 'instagram' | 'tiktok' | 'audio';
export type StoryStatus = 'published' | 'pending' | 'rejected';
export type AdSlot =
  | 'top'
  | 'head'
  | 'sidebar'
  | 'middle'
  | 'story_top'
  | 'story_middle'
  | 'story_bottom'
  | 'social_pop'
  | 'bottom';

export interface Story {
  id: string;
  titleBn: string;
  titleEn: string;
  excerptBn: string;
  excerptEn: string;
  contentBn: string;
  contentEn: string;
  category: Exclude<StoryCategory, 'all'>;
  coverImage: string;
  mediaType: MediaType;
  mediaUrl?: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  status: StoryStatus;
  featured: boolean;
  isPremium: boolean;
  readTimeMin: number;
  viewsCount: number;
  likesCount: number;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CommentItem {
  id: string;
  storyId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  content: string;
  createdAt: string;
}

export type ReactionType = 'like' | 'love' | 'emotional' | 'thoughtful';

export interface AuthorProfile {
  id: string;
  displayName: string;
  bioBn: string;
  bioEn: string;
  avatarUrl?: string;
  badge?: string;
  followersCount: number;
  storiesCount: number;
  updatedAt: string;
}

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
  role: 'reader' | 'author' | 'admin';
  isPremium: boolean;
  preferredLang: Language;
  createdAt: string;
  updatedAt: string;
}

export interface UserPrivateInfo {
  uid: string;
  email?: string;
  subscriptionPlan: 'free' | 'monthly' | 'yearly';
  encryptedNotes?: string;
  updatedAt: string;
}

export interface BookmarkItem {
  storyId: string;
  userId: string;
  titleBn: string;
  titleEn: string;
  category: string;
  coverImage?: string;
  savedAt: string;
}

export interface SubscriptionOrder {
  id: string;
  userId: string;
  plan: 'monthly' | 'yearly';
  paymentMethod: 'bkash' | 'rocket';
  transactionId: string;
  senderLast4: string;
  amountBdt: number;
  status: 'pending' | 'verified' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface AdPlacement {
  id: string;
  slot: AdSlot;
  title: string;
  mode: 'link' | 'code';
  targetUrl?: string;
  imageUrl?: string;
  htmlCode?: string;
  enabled: boolean;
  clicksCount: number;
  impressionsCount: number;
  updatedAt: string;
}

export interface SiteConfig {
  id: string;
  liveStreamTitleBn?: string;
  liveStreamTitleEn?: string;
  liveStreamUrl?: string;
  isLiveActive: boolean;
  seoDefaultTitle?: string;
  seoDefaultDescription?: string;
  seoKeywords?: string[];
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  titleBn: string;
  titleEn: string;
  messageBn: string;
  messageEn: string;
  storyId?: string;
  type: 'new_story' | 'live' | 'approval' | 'system';
  targetUserId: string;
  createdAt: string;
}

export interface FeedbackItem {
  id: string;
  userId: string;
  userName: string;
  category: 'bug' | 'feature' | 'content' | 'general';
  rating: number;
  message: string;
  createdAt: string;
}
