# Security Specification — Cholo Golpo Shuni (chologolposhuni.com)

## 1. Data Invariants
1. **Moderation Invariant**: Non-admin users can only create stories with `status == 'pending'`, `featured == false`, `isPremium == false`, `viewsCount == 0`, and `likesCount == 0`. Pending/rejected stories are readable only by their `authorId` or an `isAdmin()`.
2. **PII Isolation Invariant**: User email, subscription metadata, and encrypted personal notes live strictly inside `/users/{userId}/private/info` and are readable/writable only by `isOwner(userId)` or `isAdmin()`. `/users/{userId}` holds only public non-PII display metadata.
3. **RBAC Anti-Escalation Invariant**: Users cannot set `role != 'reader'` or `isPremium == true` on `/users/{userId}`. Only verified admin (`shoyeb832@gmail.com` with `email_verified == true` or `/admins/{uid}` record) can grant roles or verify subscriptions.
4. **Master Gate Invariant**: Comments and reactions under `/stories/{storyId}` require `exists(/databases/$(database)/documents/stories/$(storyId))` and parent `status == 'published'`.
5. **Temporal & ID Integrity**: All document IDs are validated with `isValidId()`, strings are bounded by `.size()`, and `createdAt` / `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Spoof**: `request.auth.token.email == 'shoyeb832@gmail.com'` with `email_verified == false` attempting to publish a story or edit `/ads/head` -> `PERMISSION_DENIED`.
2. **Self-Published Story Bypass**: Non-admin user creating `/stories/s1` with `status: 'published'` -> `PERMISSION_DENIED`.
3. **Self-Assigned Premium/Admin Escalation**: User creating `/users/{uid}` with `role: 'admin'` or `isPremium: true` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Story creation payload including extra ghost key `isVerified: true` -> `PERMISSION_DENIED`.
5. **PII Blanket Read**: Signed-in user `bob` attempting `get` on `/users/alice/private/info` -> `PERMISSION_DENIED`.
6. **Pending Story Scraping**: Anonymous or non-owner user executing `list` on `/stories` where `status == 'pending'` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/stories/invalid$id_2kb_string...` -> `PERMISSION_DENIED`.
8. **Comment on Pending Story**: Signed-in user posting a comment under an unpublished (`pending`) story -> `PERMISSION_DENIED`.
9. **Identity Spoofing on Comment**: Signed-in user `bob` creating a comment with `authorId: 'alice'` -> `PERMISSION_DENIED`.
10. **Subscription Self-Verification**: User creating `/subscriptions/ord1` with `status: 'verified'` -> `PERMISSION_DENIED`.
11. **Terminal State Override**: Non-admin user updating `/subscriptions/ord1` after creation -> `PERMISSION_DENIED`.
12. **Client Timestamp Tampering**: User creating a story or comment with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
