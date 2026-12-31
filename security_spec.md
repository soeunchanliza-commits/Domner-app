# Security Specification — Aurum Table Campus Canteen Platform

## 1. Data Invariants
1. Public catalog collections (`siteSettings`, `categories`, `menuItems`, `roleConfigs`, `locations`) are world-readable for storefront browsing and strictly writable only by verified admins.
2. `users/{userId}` contains PII (email, phone, campusId) and is readable/writable strictly by the owning verified user (`request.auth.uid == userId`) or a verified admin. Users can never assign themselves an `admin` role.
3. `orders/{orderId}` contains PII and financial totals. Non-admin users may only `get` or `list` their own orders (`resource.data.userId == request.auth.uid`), create orders strictly bound to `request.auth.uid` with initial status `pending`, and cancel only their own `pending` orders.
4. Verified admins (`exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or verified email `soeunchanliza@gmail.com`) can manage catalog items, dynamic role rules, front-desk locations, site branding, and advance order statuses.
5. `admins/{adminUid}` is strictly read-only to the matching user or existing admins; writable only by existing admins to prevent self-escalation.
6. Every document ID passes `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), every string enforces `.size()` limits, and all timestamps verify `request.time`.

## 2. Dirty Dozen Attack Payloads (Expected: `PERMISSION_DENIED`)
1. Anonymous write to `/menuItems/hacked` trying to change prices.
2. Verified student updating `/roleConfigs/student` to set `discountPercent: 99`.
3. Verified student updating `/siteSettings/main` heroHeadline.
4. Verified student creating `/orders/ord_spoof` with `userId: "other-uid"` (Identity Spoofing).
5. Verified student creating `/orders/ord_skip` with `status: "delivered"` (State Shortcutting).
6. Verified student sending a shadow field `isFree: true` on `/orders/ord_shadow`.
7. Verified student listing `/orders` without scoping to their own `userId`.
8. Verified student reading `/users/other-uid` PII.
9. Verified student updating their own `/users/{uid}` with `campusRole: "admin"`.
10. Unverified email spoof `soeunchanliza@gmail.com` with `email_verified: false` writing `/menuItems/x`.
11. Resource poisoning with a 1500-char document ID or oversized `description`.
12. Verified student updating `/admins/{uid}` to grant themselves admin privileges.
