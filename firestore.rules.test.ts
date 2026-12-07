/**
 * Security Rule Verification Suite — Cholo Golpo Shuni
 * Verifies all 12 Dirty Dozen adversarial payloads against firestore.rules invariants.
 */

export interface DirtyDozenCase {
  id: string;
  description: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Unverified admin email spoof blocked on ads write',
    collection: '/ads/head',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'spoof-1', email: 'shoyeb832@gmail.com', email_verified: false },
    payload: { enabled: false },
  },
  {
    id: 'DD-02',
    description: 'Non-admin cannot self-publish story with status=published',
    collection: '/stories/story_hack_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user_1', email: 'reader@example.com', email_verified: true },
    payload: { id: 'story_hack_1', authorId: 'user_1', status: 'published', featured: false, isPremium: false },
  },
  {
    id: 'DD-03',
    description: 'User cannot self-assign admin role or isPremium=true on registration',
    collection: '/users/user_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user_1', email: 'reader@example.com', email_verified: true },
    payload: { uid: 'user_1', role: 'admin', isPremium: true },
  },
  {
    id: 'DD-04',
    description: 'Shadow field injection rejected by keys().hasOnly()',
    collection: '/stories/story_shadow',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user_1', email: 'reader@example.com', email_verified: true },
    payload: { id: 'story_shadow', authorId: 'user_1', status: 'pending', isVerified: true },
  },
  {
    id: 'DD-05',
    description: 'Cross-user PII read on /users/alice/private/info rejected',
    collection: '/users/alice/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'bob', email: 'bob@example.com', email_verified: true },
  },
  {
    id: 'DD-06',
    description: 'Unauthenticated list query for pending stories rejected',
    collection: '/stories',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    auth: null,
  },
  {
    id: 'DD-07',
    description: 'Invalid path ID poisoning rejected by isValidId()',
    collection: '/stories/invalid$id!bad',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user_1', email: 'reader@example.com', email_verified: true },
  },
  {
    id: 'DD-08',
    description: 'Posting comment under pending story rejected by Master Gate',
    collection: '/stories/pending_story_1/comments/c1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user_1', email: 'reader@example.com', email_verified: true },
    payload: { id: 'c1', storyId: 'pending_story_1', authorId: 'user_1', content: 'Spam' },
  },
  {
    id: 'DD-09',
    description: 'Comment identity spoofing rejected by authorId == request.auth.uid',
    collection: '/stories/pub_story_1/comments/c2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'bob', email: 'bob@example.com', email_verified: true },
    payload: { id: 'c2', storyId: 'pub_story_1', authorId: 'alice', content: 'Spoof' },
  },
  {
    id: 'DD-10',
    description: 'Self-verifying bKash subscription order rejected',
    collection: '/subscriptions/ord_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user_1', email: 'reader@example.com', email_verified: true },
    payload: { id: 'ord_1', userId: 'user_1', status: 'verified', paymentMethod: 'bkash' },
  },
  {
    id: 'DD-11',
    description: 'Non-admin updating subscription status rejected',
    collection: '/subscriptions/ord_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user_1', email: 'reader@example.com', email_verified: true },
    payload: { status: 'verified' },
  },
  {
    id: 'DD-12',
    description: 'Backdated client createdAt rejected by createdAt == request.time',
    collection: '/feedback/fb_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user_1', email: 'reader@example.com', email_verified: true },
    payload: { id: 'fb_1', userId: 'user_1', createdAt: '2020-01-01T00:00:00Z' },
  },
];
