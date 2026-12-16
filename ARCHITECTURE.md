# TANDAVV — System Architecture

TANDAVV is a multi-tenant SaaS website builder, template marketplace, and e-commerce storefront platform built with React, Vite, Express.js, and MongoDB.

---

## 1. Tech Stack

### Backend (`backend/package.json`)
- **Runtime & Framework**: Node.js (CommonJS), Express `^5.3.0`
- **Database & ODM**: MongoDB with Mongoose `^9.11.4`
- **Authentication & Security**: `jsonwebtoken` (`^9.0.3`), `bcryptjs` (`^3.0.3`), `cookie-parser` (`^1.4.7`), `cors` (`^2.8.6`), `passport` (`^0.7.0`), `passport-google-oauth20` (`^2.0.0`)
- **Payments & Billing**: `razorpay` (`^2.9.8`), `pdfkit` (`^0.21.0`)
- **Email Delivery**: `resend` (`^6.41.0`), `nodemailer` (`^10.6.2`)
- **Configuration**: `dotenv` (`^18.0.10`)

### Frontend (`frontend/package.json`)
- **Framework & Build**: React `^19.3.1`, Vite `^8.3.4`, `@vitejs/plugin-react` `^6.1.2`
- **Routing & SEO**: `react-router-dom` `^7.18.4`, `react-helmet-async` `^3.1.0`
- **Styling & Icons**: Tailwind CSS `^4.3.3` (`@tailwindcss/vite`), `lucide-react` `^1.67.0`, `react-icons` `^5.7.0`
- **Code Quality**: ESLint `^10.13.0` (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

### Infrastructure Topology
- **Domain Registrar**: GoDaddy (`tandavv.in`)
- **DNS & Frontend Hosting**: Vercel (wildcard `*.tandavv.in` + SPA rewrite in `frontend/vercel.json`: `/(.*) -> /index.html`)
- **Backend Hosting**: Render (`backend/server.js`, reverse proxy trust via `TRUST_PROXY`)
- **Database**: MongoDB Atlas

---

## 2. Repository Structure

```text
Tandavv/
├── backend/
│   ├── app.js                  # Express setup, dynamic CORS, webhook raw body, route mounting
│   ├── server.js               # Startup checks, index migration, template seed, expiry scheduler
│   ├── config/
│   │   ├── db.js               # Mongoose connection
│   │   ├── invoice.js          # Business identity & GST defaults
│   │   ├── passport.js         # Google OAuth 2.0 strategy
│   │   ├── paymentGateway.js   # Lazy Razorpay SDK client & HMAC verification helpers
│   │   └── plans.js            # Starter / Pro / Business Growth catalog + DB & template overrides
│   ├── controllers/            # HTTP controllers (auth, storeAuth, config, admin*, domains, payments, etc.)
│   ├── middleware/
│   │   ├── authMiddleware.js   # Platform JWT cookie verification, role & admin permission guards
│   │   ├── rbacMiddleware.js   # Per-store team RBAC (owner, admin, manager, employee, viewer)
│   │   └── errorHandler.js     # 404 & centralized API error formatter
│   ├── models/                 # 17 Mongoose schemas
│   ├── routes/                 # 16 Express routers mounted under /api/*
│   ├── scripts/                # Standalone template seeding & product migration scripts
│   ├── services/               # Business logic layer for merchants, admins, billing, domains, inbox
│   ├── tests/                  # phase1.test.js, phase3.test.js, fakeDb.js, run.js
│   ├── uploads/                # Local uploaded media served at /uploads
│   └── utils/                  # authCookie, domainUtils, dnsVerification, rateLimit, sanitize, sendEmail, seedTemplates
│
└── frontend/
    ├── vercel.json             # SPA fallback rewrite rule
    ├── vite.config.js          # Vite configuration
    └── src/
        ├── App.jsx             # Hostname-aware router (main, dashboard, admin, inbox, tenant)
        ├── admin/              # Super Admin & Sub-Admin portal UI, layouts, permissions, pages
        ├── components/         # Shared UI: RequireAuth, SEO, InternalInbox, StoreAuthModal, BusinessDashboard/*
        ├── Editor/             # Visual storefront builder (TemplateEditor, Sidebar, Canvas, Properties)
        ├── pages/              # Public pages, Auth, PublicStore, InboxPortal, BusinessDashboard/*
        ├── Templates/          # Storefront renderer, Common_Templates/*, Hero/*, Custom/*, Website_Templates/*
        └── utils/              # api.js, portalHost.js, authRedirect.js, storeUrl.js, templateApi.js, billingApi.js, theme.js
```

---

## 3. Multi-Host, Portal & Multi-Tenant Routing Architecture

TANDAVV serves five distinct runtime experiences from a single React SPA bundle deployed to Vercel (`tandavv.in` + wildcard `*.tandavv.in` + verified merchant custom domains).

### Host Classification (`frontend/src/utils/portalHost.js` & `frontend/src/App.jsx`)

1. **`main` (`tandavv.in`, `www.tandavv.in`, `localhost`, `127.0.0.1`)**
   - Marketing site (`/`), `/templates`, `/templates/:slug`, `/templates/:slug/preview`, `/pricing`, `/about`
   - Platform auth routes: `/login`, `/signup`, `/forgot-password`, `/auth/google/callback`
   - Path-based published storefronts: `/s/:slug` and `/s/:slug/product/:productId`
   - Local development fallback routes (`/dashboard/*`, `/admin/*`, `/inbox/*`)
2. **`dashboard` (`dashboard.tandavv.in`)**
   - Merchant Business Dashboard (`DashboardLayout`), `/editor/:storeId` (`TemplateEditor`), `/dashboard/templates/:templateId/preview`
   - `/login`, `/signup`, `/forgot-password`, `/auth/google/callback` redirect automatically to `https://tandavv.in/...` via `PortalPathRedirect`
   - Unauthenticated requests in `RequireAuth` redirect to `https://tandavv.in/login?redirect=...`
   - Logout triggers `redirectAfterLogout` back to `https://tandavv.in/login`
   - Notification routes redirect to `https://inbox.tandavv.in`
3. **`admin` (`admin.tandavv.in`)**
   - Super Admin & Sub-Admin Portal (`SuperAdminLayout`, role-gated to `superadmin` | `subadmin`)
   - Auth routes redirect to `https://tandavv.in/...`; logout returns to `https://tandavv.in/login`
   - Notification routes redirect to `https://inbox.tandavv.in`
4. **`inbox` (`inbox.tandavv.in`)**
   - Dedicated full-viewport TANDAVV Internal Mail Portal (`InboxPortal` -> `InternalInbox`)
   - Auth routes redirect to `https://tandavv.in/...`; logout returns to `https://tandavv.in/login`
5. **`tenant` (`<slug>.tandavv.in` or custom domain e.g. `www.example.com`)**
   - Reserved subdomains (`www`, `api`, `admin`, `dashboard`, `inbox`) are blocked from tenant registration in `backend/utils/domainUtils.js` and `portalHost.js`
   - Routes all paths (`/` and `/product/:productId`, etc.) to `<PublicStore domainMode />`
   - Calls `GET /api/public/domain/resolve?host=<hostname>` (`publicService.resolvePublishedStoreByDomain`)

### Dynamic Multi-Tenant CORS (`backend/app.js`)
- Allows configured `CLIENT_URL` / `FRONTEND_URL` origins and localhost in non-production
- Allows any `https://<subdomain>.tandavv.in` origin (including portal hosts and tenant subdomains)
- Queries `StoreDomain.exists({ domain, status: "active", isRoutingReady: true, isVerified: true })` to dynamically allow verified custom merchant domains with `credentials: true`

---

## 4. Dual Authentication & Refresh Token Security

TANDAVV maintains two strictly isolated cookie-based authentication systems so merchant/admin platform sessions never collide with end-customer storefront sessions.

### A. Platform User Auth (`/api/auth` — Merchants, Sub-Admins, Super Admin)
- **Model**: `User` (`role`: `"superadmin" | "subadmin" | "user"`)
- **Signup & Password Reset**:
  - 6-digit email OTP stored hashed (`EmailOTP` model with MongoDB TTL expiration and max 5 attempts) sent via Resend/SMTP (`sendEmail.js`)
  - Google OAuth 2.0 via Passport (`backend/config/passport.js`) with one-time hashed exchange code (`GoogleAuthCode` TTL model)
- **Dual `HttpOnly` Cookies (`backend/utils/authCookie.js`, `backend/services/authService.js`)**:
  - `token`: JWT (`scope: "platform_access"`, TTL `15m`)
  - `refresh_token`: JWT (`scope: "platform_refresh"`, unique `jti`, TTL `30d`)
  - SHA-256 hash of each issued refresh token is persisted in `User.refreshTokenHashes` (capped at 10 concurrent sessions via `MAX_REFRESH_SESSIONS`)
- **Token Rotation & Automatic Client Refresh**:
  - `POST /api/auth/refresh` verifies JWT signature & `scope === "platform_refresh"`, validates hash membership in `User.refreshTokenHashes`, ensures user is `active`, and rotates both `token` and `refresh_token`
  - `POST /api/auth/logout` and password resets revoke refresh token hashes and clear both cookies
  - `frontend/src/utils/api.js` (`apiFetch`) intercepts `401` responses (excluding `/auth/login`, `/auth/signup*`, `/auth/refresh`, `/auth/logout`), deduplicates concurrent refresh calls via a shared in-flight promise, calls `POST /api/auth/refresh`, and retries the original request transparently

### B. Isolated Storefront Customer Auth (`/api/store-auth`)
- **Purpose**: End-customer signup/login isolated per merchant storefront (`{ storeId, userId, templateSlug }`) so customers signing up on one merchant's purchased template store do not gain access to another store or to the merchant's own platform account.
- **Model**: `StoreCustomer` with compound unique index `{ storeId: 1, email: 1 }` and fields `storeId`, `userId` (store owner), `templateSlug`, `name`, `email`, `phone`, `password` (`select: false`), `status` (`"active" | "blocked"`), `lastLoginAt`, `refreshTokenHashes` (`select: false`), `metadata`.
- **Store-Scoped `HttpOnly` Cookies (`backend/services/storeAuthService.js`)**:
  - `store_customer_access_<storeId>`: JWT (`scope: "store_customer_access"`, TTL `15m`)
  - `store_customer_refresh_<storeId>`: JWT (`scope: "store_customer_refresh"`, `jti`, TTL `30d`, SHA-256 stored in `StoreCustomer.refreshTokenHashes`, max 10 sessions)
- **Endpoints**:
  - Public storefront auth: `POST /api/store-auth/signup`, `POST /api/store-auth/login`, `POST /api/store-auth/refresh`, `GET /api/store-auth/me`, `PATCH /api/store-auth/me`, `POST /api/store-auth/logout` (automatically retries `401` via `/api/store-auth/refresh` in `frontend/src/components/StoreAuth/StoreAuthModal.jsx`)
  - Merchant management (`verifyToken`): `GET /api/store-auth/customers`, `POST /api/store-auth/customers`, `PATCH /api/store-auth/customers/:customerId/status`, `DELETE /api/store-auth/customers/:customerId`

---

## 5. Role-Based Access Control (RBAC)

### Platform Admin & Sub-Admin RBAC (`backend/middleware/authMiddleware.js`, `frontend/src/admin/constants/permissions.js`)
- **Super Admin (`role === "superadmin"`)**: Unrestricted access to all `/api/admin/*` routes, Sub-Admin creation/editing/suspension, and Domain activation/disabling.
- **Sub-Admin (`role === "subadmin"`)**: Gated by `requirePermission(...)` and `requireAnyPermission(...)` across granular permission strings grouped into:
  - **User Management**: `View Users`, `Create Users`, `Edit Users`, `Delete Users`
  - **Store Management**: `View Stores`, `Edit Stores`, `Suspend Stores`
  - **Template Management**: `View Templates`, `Create Templates`, `Edit Templates`, `Delete Templates`, `Manage Template Plans`
  - **Product Management**: `View Products`, `Create Products`, `Edit Products`, `Delete Products`
  - **Finance Management**: `View Payments`, `Manage Payments`, `View Subscriptions`, `Manage Subscriptions`
  - **System Management**: `View Activity Logs`, `View Coupons`, `Manage Coupons`, `View Notifications`, `Manage Notifications`, `Use Tandavv Inbox`, `Manage Inbox Settings`, `View Support`, `Manage Support`

### Storefront Team RBAC (`backend/middleware/rbacMiddleware.js`)
- **Model**: `StoreMember` (unique index `{ storeId: 1, userId: 1 }`) with roles `owner`, `admin`, `manager`, `employee`, `viewer` mapped via `ROLE_PERMISSIONS` plus per-member `permissions` overrides.
- Actions are audited in `ActivityLog`.

---

## 6. MongoDB Data Model (17 Schemas)

| Model | Collection Role & Key Fields / Indexes |
| --- | --- |
| `User` | Platform users (`superadmin`, `subadmin`, `user`); unique `email` & `username`, `permissions[]`, `canUseInbox`, `inboxStorageLimitMb` (default `2048`), `billingDetails`, `refreshTokenHashes[]` |
| `StoreConfig` | Tenant website configuration (`userId`, `storeName`, `slug` unique sparse, `published`, `templateId`, `isPrimary`, `plan`, `status`, `navbar`, `hero`, `products`, `about`, `testimonials`, `footer`, `theme`, `seo`, `sectionsOrder[]`, `customSections`, `pages[]`) |
| `Product` | Store products (`storeId`, `createdBy`, `name`, `slug`, `price`, `compareAtPrice`, `images[]`, `category`, `status`); unique `{ storeId: 1, slug: 1 }` |
| `StoreMember` | Store team access (`storeId`, `userId`, `role`, `permissions[]`, `status`); unique `{ storeId: 1, userId: 1 }` |
| `StoreDomain` | Storefront domains (`storeId`, `userId`, `domain` unique, `plan`, `domainType` (`subdomain` \| `custom`), `isVerified`, `isRoutingReady`, `isPrimary`, `status` (`pending` \| `active` \| `disabled`)); unique partial primary index on `{ storeId: 1 }` where `isPrimary: true` |
| `StoreCustomer` | Per-store end customers (`storeId`, `userId`, `templateSlug`, `email`, `password`, `status`, `refreshTokenHashes[]`); unique `{ storeId: 1, email: 1 }` |
| `Template` | Marketplace templates (`name`, `slug` unique, `category`, `price` paise, `isFree`, `isPublished`, `isActive`, `version`, `templateConfig`, `planOverrides`) |
| `TemplatePurchase` | Template orders/activations (`userId`, `templateId`, `templateSlug`, `storeId`, `paymentId`, `subscriptionId`, `amount`, `totalAmount`, `plan`, `billingCycle`, `status`) |
| `Subscription` | Store billing lifecycle (`userId`, `storeId`, `plan`, `billingCycle`, `amount`, `status` (`active` \| `grace_period` \| `expired` \| `cancelled` \| `pending`), `paymentId`, `startDate`, `expiryDate`, `graceUntil`, `cancelAtPeriodEnd`, `renewalCount`, `renewalPaymentIds[]`) |
| `Payment` | Razorpay payment ledger (`userId`, `orderId` unique, `gatewayPaymentId` sparse, `amount`, `templateAmount`, `planAmount`, `status`, `purpose`, `metadata`, `webhookEvents[]`) |
| `Invoice` | GST invoices (`invoiceNumber` unique, `userId`, `paymentId` unique, `purchaseId`, `subscriptionId`, `storeId`, `invoiceType`, `buyerSnapshot`, `businessSnapshot`, `lineItems[]`, `taxableAmount`, `taxRatePercent`, `taxAmount`, `gstBreakdown` (`cgst`/`sgst`/`igst`), `totalAmount`) |
| `PlanConfig` | Persistent Super Admin overrides for `starter`, `pro`, and `business_growth` (`monthlyPricePaise`, `yearlyPricePaise`, duration days, `allowPaidTemplates`, `templateLicenseType`, `maxFreeTemplates`, `maxStores`, `maxProducts`, `gstRatePercent`, `gstMode`, `allowSeo`, `seoLevel`, `allowSubdomain`, `allowCustomDomain`) |
| `Notification` | Internal mail & system alerts (`userId`, `senderId`, `storeId`, `type`, `title`, `message`, `deliveryRole` (`to` \| `cc`), `ccUsers[]`, `sizeBytes`, `deletedByRecipientAt`, `deletedBySenderAt`, `purgedByRecipientAt`, `purgedBySenderAt`) |
| `EmailOTP` | Hashed 6-digit signup/verification OTPs with TTL index on `expiresAt` |
| `GoogleAuthCode` | Short-lived hashed OAuth exchange codes with TTL index on `expiresAt` |
| `ActivityLog` | Store team audit trail (`storeId`, `userId`, `action`, `description`) |
| `Counter` | Atomic sequence generator (sequential invoice numbers) |

---

## 7. Plans, Razorpay Billing, Subscriptions & Entitlements

### Plan Tiers (`backend/config/plans.js` & `backend/utils/storeUrl.js`)
Plan settings resolve hierarchically: **Code/Env defaults -> Global `PlanConfig` DB overrides -> Per-Template `Template.planOverrides`**.

| Capability | `starter` | `pro` | `business_growth` |
| --- | --- | --- | --- |
| Default Monthly / Yearly (INR paise) | `0` / `0` (Lifetime `0` days) | `49900` / `478800` (`30` / `365` days) | `149900` / `1438800` (`30` / `365` days) |
| Max Storefronts / Products | `1` / `10` | `1` / Unlimited | `3` / Unlimited |
| `/s/:slug` Path URL | Allowed | Allowed | Allowed |
| `<slug>.tandavv.in` Subdomain | Blocked (`allowSubdomain: false`) | Allowed | Allowed |
| Custom Domain (`example.com`) | Blocked (`allowCustomDomain: false`) | Blocked | Allowed |
| Team Roles & Permissions | Blocked | Blocked | Allowed |
| Free Template Limit (`maxFreeTemplates`) | `1` (default) | Unlimited | Unlimited |
| License Type / Paid Templates | `single_site` / Configurable | `single_site` / Allowed | `multi_site` / Allowed |
| SEO Level | `basic` | `advanced` | `advanced` |

### Razorpay Checkout & GST Invoice Flow
1. **Checkout Summary & Order Creation (`POST /api/purchases/checkout`, `POST /api/payments/create-order`, `POST /api/create-order`)**:
   - Server computes authoritative template price, plan price, GST (`inclusive` or `exclusive` per plan config) in integer INR paise.
   - If upgrading an existing store's plan (`upgradeOnly` / `preserveStoreConfig` or same-template store), `purchaseService.js` preserves the store's customized `StoreConfig` and upgrades `plan` without overwriting content or double-charging template price.
   - Creates Razorpay order (`amount >= 100` paise) via `paymentGateway.getRazorpayClient().orders.create(...)` and records a `Payment` document (`status: "created"`).
2. **Payment Verification & Fulfillment (`POST /api/purchases/verify`, `POST /api/payments/verify`, `POST /api/verify-payment`)**:
   - Verifies `HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` using constant-time comparison (`timingSafeHexEqual`).
   - Atomically marks `Payment` as `captured` (idempotent on duplicate verification), creates/updates `TemplatePurchase`, creates/upgrades `Subscription`, updates/creates `StoreConfig` inside `runWithOptionalTransaction`, and generates an `Invoice` with atomic `Counter` numbering and CGST/SGST/IGST breakdown (`invoiceService.js`).
   - Users can download PDF GST invoices via `GET /api/invoices/:invoiceId/download` (`pdfkit`).
3. **Webhook (`POST /api/payments/webhook/razorpay`)**:
   - Mounted in `backend/app.js` **before** `express.json()` using `express.raw({ type: "application/json" })` so raw request bytes are verified against `RAZORPAY_WEBHOOK_SECRET`.

### Subscription Expiry Scheduler & Lazy Enforcement
- **`backend/server.js`**: Starts `startSubscriptionExpiryScheduler()` once DB connects; runs immediately and on `SUBSCRIPTION_EXPIRY_SWEEP_INTERVAL_MS` (default `60` minutes, min `1` minute) guarded by an in-process `isRunning` flag.
- **`backend/services/subscriptionService.js`**:
  - `active` subscription past `expiryDate` with `cancelAtPeriodEnd: true` -> transitions directly to `cancelled` and downgrades `StoreConfig.plan` to `starter`.
  - `active` subscription past `expiryDate` without cancellation -> transitions to `grace_period` for `SUBSCRIPTION_GRACE_DAYS` (default `7` days) while preserving paid features, or directly to `expired` if grace already elapsed.
  - `grace_period` subscription past `graceUntil` -> transitions to `expired` and downgrades `StoreConfig.plan` to `starter`.
  - Lifetime subscriptions (`expiryDate: null`) remain `active`.
- **`backend/services/entitlementService.js`**: Lazily syncs subscription lifecycle on every entitlement/domain read before returning effective capabilities.

---

## 8. Template Marketplace, Visual Editor & Storefront Engine

### Marketplace Catalog (`backend/utils/seedTemplates.js`)
Default seeded templates verified on server startup:
1. `modern-store` (E-commerce, Free)
2. `portfolio-minimal` (Portfolio, Free)
3. `creative-agency` (Creative Agency, Free)
4. `health-care` (Healthcare, Free)
5. `education` (Education, Free)
6. `business-pro` (Corporate, Free)
7. `real-estate-hub` (Real Estate, Free)
8. `fashion-store` (Fashion, ₹499 / `49900` paise)
9. `restaurant-pro` (Restaurant, ₹699 / `69900` paise)
10. `electronics-store` (Electronics, ₹999 / `99900` paise)

Free users are restricted by `maxFreeTemplates` (default 1 free template); merchants with multiple stores can designate one store as primary (`PATCH /api/config/:id/primary`), which Overview & Quick Edit actions target.

### Visual Editor & Multi-Page Store Config (`frontend/src/Editor/*`)
- **`TemplateEditor.jsx`**: Split studio with `TopToolbar`, `EditorSidebar` (Pages, Sections, Add Elements, Layers, Settings/Theme tabs), interactive `CanvasWorkspace`/`CanvasRenderer` (desktop/mobile/tablet preview + undo/redo history via `useHistoryState`), and `PropertiesInspector` (Content, Style, and Layout with `DirectionalBoxControl` Top/Right/Bottom/Left `+` box controls).
- **Direct Element Selection**: Clicking rendered storefront DOM elements in edit mode uses `resolveClickedElement` in `Storefront.jsx` to map elements back to their section/item/element target for inline property editing (including images, button text, typography, spacing).
- **Config Sanitization (`backend/utils/sanitize.js`)**: Enforces bounds across all `StoreConfig` fields (up to 30 `pages`, 60 `sectionsOrder`, 60 `customSections`, reserved slug validation across `StoreConfig` and `StoreDomain`).

### Storefront Rendering Engine (`frontend/src/Templates/*`)
- **Primary Shared Engine (`Storefront.jsx`)**: Renders multi-page navigation, theme variables/Google Fonts (`useGoogleFont`), custom CSS injection per section/element, `Navbar`, 9 `HeroSection` variants (`Banner`, `Centered`, `Ecommerce`, `Gradient`, `Portfolio`, `ProductShowCase`, `Slider`, `Split`, `Video`), `Products` (backed by `/api/config` + `Product` model), `About`, `Testimonials`, `Footer`, and 14 `CustomSection` block types (`CardsGrid`, `ContainerBlock`, `CountdownSection`, `Cta`, `ElementBlock` with `ElementRenderer`, `Faq`, `Features`, `FormSection`, `Gallery`, `LogosStrip`, `Pricing`, `StatsGrid`, `TeamGrid`, `TextBlock`).
- **Specialized Template Renderers**: `ModernStore.jsx` and `CreativeAgency.jsx` under `frontend/src/Templates/Website_Templates/`.
- **Public Consumption (`PublicStore.jsx`, `ProductDetails.jsx`, `SEO.jsx`)**: Resolves live data via `/api/public/:slug` or `/api/public/domain/resolve`, injects plan-gated SEO tags, and integrates `StoreAuthModal` for customer sessions.

---

## 9. Internal Mail Inbox Architecture

- **Backend**: `backend/routes/notificationRoutes.js` (protected by `verifyToken` + `requireInboxAccess`) & `backend/services/notificationService.js`.
- **Frontend**: `frontend/src/pages/InboxPortal.jsx` (`inbox.tandavv.in`) and `frontend/src/components/Notifications/InternalInbox.jsx`.
- **Capabilities**:
  - Outlook-inspired full-viewport 3-pane layout (`Folders` -> `Message List` -> `Reading Pane`) with responsive mobile switching and collapsible portal sidebars.
  - Folders: **Inbox**, **Unread**, **Sent**, **Domains**, and **Bin**.
  - Internal recipient directory lookup by typed query (`GET /api/notifications/recipients`) supporting `To` and `Cc` (`ccUsers[]`), strictly scoped to TANDAVV users (Super Admin, Sub-Admins, Merchants).
  - Storage & Quota Governance: Soft-deletes move mail to **Bin** (`deletedByRecipientAt` / `deletedBySenderAt`); recovery restores items; deleting from Bin triggers permanent purge (`purgedByRecipientAt` / `purgedBySenderAt`); storage consumption (`sizeBytes`) is tracked against configurable `User.inboxStorageLimitMb` (up to `2048` MB = 2 GB) manageable alongside `canUseInbox` by Super Admin / authorized Sub-Admins (`PATCH /api/admin/users/:userId/inbox-settings`).
  - Domain Registration Alerts: Subdomain and custom domain requests automatically dispatch `subdomain_requested` / `domain_requested` notifications to Super Admins and authorized Sub-Admins.

---

## 10. REST API Route Map (`backend/app.js`)

| Base Path | Auth / Guard | Responsibility |
| --- | --- | --- |
| `/api/auth` | Public + OTP / OAuth + `verifyToken` | Platform user signup/login, OTP, Google OAuth, `refresh`, `logout`, `/me` |
| `/api/store-auth` | Per-store cookie + `verifyToken` | Isolated storefront customer auth (`signup`, `login`, `refresh`, `me`, `logout`) + merchant customer directory |
| `/api/config` | `verifyToken` | Storefront CRUD, `/check-slug`, `/all`, `/export`, `/:id/duplicate`, `/:id/publish`, `/:id/primary` |
| `/api/public` | Public | Published storefront lookup by slug (`/s/:slug` -> `GET /:slug`) and domain (`GET /domain/resolve`) |
| `/api/domains` | `verifyToken` | Merchant domain availability, registration, TXT/DNS verification, primary domain toggle, removal |
| `/api/templates` | Public read / Admin write | Public marketplace listing, plans catalog, details, live preview; admin template CRUD |
| `/api/purchases` | `verifyToken` | Checkout quote, Razorpay order initiation, free template activation, payment verification, purchase history |
| `/api/payments` | Raw webhook / `verifyToken` | Razorpay raw-body webhook + `/create-order`, `/verify`, payment history |
| `/api/create-order`, `/api/verify-payment` | `verifyToken` | Direct Razorpay order & verification compatibility endpoints |
| `/api/subscriptions` | `verifyToken` | Store subscriptions, effective entitlements, renewal checkout/verify, cancel, resume |
| `/api/invoices` | `verifyToken` | User invoices & PDF downloads (`GET /:invoiceId/download`) |
| `/api/billing` | `verifyToken` | Buyer legal name, GSTIN, and billing address profile |
| `/api/team` | `verifyToken` + `rbacMiddleware` | Store team invitations, roles/permissions updates, member removal, `ActivityLog` |
| `/api/notifications` | `verifyToken` + `requireInboxAccess` | Internal inbox mail CRUD, To/CC send, recipients autocomplete, Bin bulk delete/recover |
| `/api/upload` | `verifyToken` + `rateLimit` | Raw binary image upload (`5mb` max: PNG, JPEG, GIF, WebP), listing, deletion |
| `/api/admin` | `verifyToken` + Super/Sub-Admin RBAC | Users, inbox settings, stores, templates, global & per-template plans, subscriptions, payments, domains (Super Admin), Sub-Admins (Super Admin), admin alerts |
| `/api/admin/products` | `verifyToken` + Product Permissions | Cross-store admin product catalog CRUD & status moderation |
| `/api/health`, `/` | Public | Service health & API status endpoints |

---

## 11. Verification & Test Harness

- **Backend Automated Suites (`backend/package.json`)**:
  - `npm test` (`tests/run.js`)
  - `npm run test:phase1` (`tests/phase1.test.js`) — Core auth, store config, public routes, and RBAC checks
  - `npm run test:phase3` (`tests/phase3.test.js`) — Subscription lifecycle, expiry sweep transitions (`grace_period`, `expired`, `cancelled`, Starter downgrade, idempotency), GST/payment/invoice workflows using `tests/fakeDb.js`
- **Frontend Verification (`frontend/package.json`)**:
  - `npm run lint` (`eslint .`)
  - `npm run build` (`vite build`)
