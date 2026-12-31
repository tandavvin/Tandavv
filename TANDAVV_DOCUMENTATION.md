# TANDAVV — Technical & Architecture Documentation

This documentation covers the **TANDAVV SaaS Website Builder** codebase, architecture, frontend/backend internals, MongoDB schema design, security model, and production problem-solving strategies across all 40 core engineering questions.

---

## 1. Project Introduction and Architecture

### 1. Explain your Tandavv SaaS Website Builder project.
**TANDAVV** is a multi-tenant SaaS website and e-commerce storefront builder built with the MERN stack. Merchants sign up, browse or purchase industry-specific multi-page website templates (10 built-in designs across E-commerce, Fashion, Restaurant, Electronics, Portfolio, Creative Agency, Corporate, Healthcare, Education, and Real Estate), customize pages/sections/elements visually inside a live drag-and-drop editor (`TemplateEditor.jsx`), connect path URLs (`/s/:slug`), `*.tandavv.in` wildcard subdomains, or custom domains, manage products, orders, team members with RBAC, and isolated per-store customer authentication.

Key platform capabilities:
- **Multi-portal architecture**: `tandavv.in` (main marketing, auth, public storefront `/s/:slug/*`), `dashboard.tandavv.in` (merchant & team dashboard), `admin.tandavv.in` (Super Admin & Sub-Admin governance), and `inbox.tandavv.in` (real-time TANDAVV Internal Mail & notification inbox).
- **Plan-gated SaaS monetization**: Starter (free), Pro Storefront, and Business Growth plans with Razorpay checkout + webhooks, subscription grace/expiry lifecycle sweeps, sequential GST invoices, and 50-element editor entitlement enforcement (`config/planFeatures.js`).
- **Real-time updates**: Socket.IO (`config/socket.js`) pushes inbox messages, custom domain alerts, and store status updates instantly without polling.

---

### 2. Why did you choose the MERN stack?
1. **Unified JavaScript/JSON across the full stack**: Tandavv storefronts are stored as nested JSON page trees (`pages[]`, `sections`, `content`, `custom`, `theme`). Using MongoDB + Node.js + React eliminates impedance mismatch—the exact JSON structure saved from React is validated in Node/Express and queried in MongoDB.
2. **MongoDB's flexible document model**: Each template (`StoreConfig` and `Template`) supports arbitrary dynamic sections, per-element inline CSS/layout overrides, and multi-page arrays without rigid SQL migrations whenever a new custom section or hero variant is introduced.
3. **React component architecture**: React's declarative composition pairs naturally with a visual website builder—the exact same `WebsiteTemplateRenderer` and `Storefront` components render inside the editor canvas, live preview, and published tenant websites.
4. **Express + Socket.IO ecosystem**: Mature middleware support for HTTP-only cookies, Passport Google OAuth, `express.raw()` webhook verification for Razorpay, DNS/domain routing, and WebSocket events.

---

### 3. What problem does Tandavv solve?
Small businesses, creators, and growing D2C brands struggle with three fragmented problems:
1. **High setup complexity**: Managing separate hosting, SSL, CMS plugins, payment gateways, domain DNS, and GST invoicing takes weeks. Tandavv bundles templates, visual editing, domain binding, customer auth, and billing in one dashboard.
2. **Plan-aligned growth without rebuilds**: Businesses can start for free on `tandavv.in/s/:slug` (Starter) and upgrade in place to `myshop.tandavv.in` (Pro) or `www.example.com` (Business Growth) while preserving all store pages, theme settings, and products.
3. **Controlled team collaboration & tenant isolation**: Business owners can create employee logins with granular RBAC permissions (`StoreMember`), isolated internal inbox messaging, and per-storefront customer databases (`StoreCustomer`) so stores never leak data across tenants.

---

### 4. Explain the complete architecture of your application.

```mermaid
flowchart LR
    Browser["Browser Clients (tandavv.in, dashboard, admin, inbox, *.tandavv.in, custom domains)"]
    Vercel["Vercel SPA Hosting (React + Vite + Tailwind)"]
    Render["Render Backend (Node.js + Express + Socket.IO)"]
    Mongo["MongoDB Atlas (Users, StoreConfig, StoreMember, Templates, Subscriptions, Payments, Invoices, StoreDomain, Notifications, StoreCustomer)"]
    External["External Services: Razorpay API/Webhooks · Google OAuth · Resend/SMTP"]

    Browser -->|HTTPS / WSS| Vercel
    Browser -->|API Requests + Credentials Cookies + WebSocket| Render
    Render --> Mongo
    Render --> External
```

- **Frontend (`frontend/src`)**: React + Vite SPA with hostname detection (`utils/portalHost.js` + `App.jsx`) routing requests across Main Site, Business Dashboard, Super/Sub Admin Portal, Inbox Portal, or Tenant Public Storefront (`PublicStore.jsx`).
- **Backend (`backend/`)**: Express REST API + HTTP server wrapping Socket.IO (`server.js`), background hourly subscription expiry scheduler (`startSubscriptionExpiryScheduler`), template seeder (`seedDefaultTemplates`), and dynamic plan override loader (`loadPlanOverrides`).
- **Database (`MongoDB`)**: Stores multi-tenant platform users (`User`), storefront configurations (`StoreConfig`), merchant team RBAC links (`StoreMember`), marketplace catalog (`Template`), domain mappings (`StoreDomain`), commerce/billing (`Payment`, `TemplatePurchase`, `Subscription`, `Invoice`, `PlanConfig`), isolated store customers (`StoreCustomer`), and internal mail (`Notification`).

---

### 5. How does the frontend communicate with the backend?
1. **Centralized HTTP Client (`frontend/src/utils/api.js`)**:
   - All REST calls go through `apiFetch(path, options)`, targeting `${API_ORIGIN}/api` (`VITE_API_BASE_URL` or fallback `https://api.tandavv.in`).
   - Sends `credentials: "include"` automatically on every request so HTTP-only authentication cookies (`token`, `refresh_token`, and store customer cookies) travel securely across subdomains (`.tandavv.in` / `sameSite: "none"` in production).
   - **Automatic 401 token refresh**: If an access token expires, `apiFetch` deduplicates refresh calls through a shared promise (`refreshPlatformUserSession()` calling `POST /api/auth/refresh`) and transparently retries the failed request once.
2. **Real-Time WebSocket (`frontend/src/utils/socket.js`)**:
   - Connects to Socket.IO with cookie credentials and subscribes to events like `notification:new`, `inbox:sync`, and `store:status` for instant UI updates in `Header.jsx` and `InternalInbox.jsx`.

---

### 6. How have you structured your backend folders?
The backend follows a clean layered architecture:
- `backend/server.js` — Process startup, environment checks, DNS configuration, MongoDB connection, HTTP + Socket.IO initialization, template seeding, and hourly subscription expiry scheduler.
- `backend/app.js` — Express configuration, dynamic multi-tenant CORS validator (`corsOriginValidator`), `cookie-parser`, static uploads, raw-body Razorpay webhook mount, JSON body parser, route mounting, and global `notFound` / `errorHandler`.
- `backend/config/` — Database connection (`db.js`), Razorpay SDK wrapper (`paymentGateway.js`), Passport OAuth (`passport.js`), Socket.IO (`socket.js`), plan rules (`plans.js`), 50-element plan permissions (`planFeatures.js`), and GST invoice config (`invoice.js`).
- `backend/models/` — Mongoose schemas (`User`, `StoreConfig`, `StoreMember`, `Template`, `TemplatePurchase`, `Payment`, `Subscription`, `Invoice`, `PlanConfig`, `StoreDomain`, `StoreCustomer`, `Notification`, `ActivityLog`, `Counter`, `EmailOTP`, `GoogleAuthCode`).
- `backend/routes/` — Express routers binding URL paths and middleware (`verifyToken`, `requirePermission`, `requireStoreOwner`, `rateLimit`) to controllers.
- `backend/controllers/` — HTTP request/response extraction and centralized error forwarding via `handleServiceError`.
- `backend/services/` — Pure business logic, database transactions/queries, RBAC validation, entitlement checks, domain verification, and subscription lifecycle computation.
- `backend/middleware/` — Platform JWT/admin guards (`authMiddleware.js`), merchant store RBAC (`rbacMiddleware.js`), and error handling (`errorHandler.js`).
- `backend/utils/` — Cookie helpers (`authCookie.js`), input sanitizers (`sanitize.js`), `AppError.js`, `domainUtils.js`, email sender (`sendEmail.js`), and template seed modules (`seedTemplates.js`, `templateSeeds/`).
- `backend/tests/` & `backend/scripts/` — In-memory integration suites (`phase1.test.js`, `phase3.test.js`) and CLI utilities (`seedTemplates.js`, `seoBot.js`, `migrateStoreProducts.js`).

---

### 7. What was the most challenging feature you implemented?
**Multi-tenant Wildcard Subdomain & Custom Domain Resolution with Dynamic CORS + Plan-Gated Multi-Page Rendering**:
- Tenant stores must load seamlessly on `/s/:slug/*`, `<tenant>.tandavv.in/*`, and verified custom domains like `www.example.com/*`, while sharing a single backend and SPA bundle.
- Solving this required coordinating:
  1. Hostname parsing on the frontend (`portalHost.js` + `App.jsx`) separating platform portals (`admin`, `dashboard`, `inbox`, `www`) from tenant domains (`PublicStore.jsx` in `domainMode`).
  2. Dynamic database-backed CORS origin validation in `app.js` (`corsOriginValidator`) checking valid `*.tandavv.in` tenant slugs and verified `StoreDomain` records in real time.
  3. Entitlement enforcement (`entitlementService.js`) blocking custom domains/subdomains if a store's subscription expired or downgraded to Starter.
  4. Multi-page projection and internal link interception (`PublicStore.jsx`) so links like `/about` or `/shop` resolve cleanly inside both `/s/:slug/about` and `store1.tandavv.in/about`.

---

## 2. React.js and JavaScript

### 8. How does your dynamic website editor work?
1. **Configuration Projection (`Editor/storeConfig.js`)**: Backend `StoreConfig` stores multi-page `pages[]` alongside shared `navbar`, `footer`, and `theme`. `configFromDoc()` normalizes pages and projects the currently selected page onto `hero`, `products`, `about`, `testimonials`, `sections`, and `custom` for live rendering.
2. **History Stack (`utils/useHistoryState.js`)**: `TemplateEditor.jsx` manages editor state using `useHistoryState`, batching rapid keystrokes (`burstMs: 600`) into single Undo/Redo entries (up to 100 steps).
3. **Interactive Canvas (`pages/Templates/Storefront.jsx` & `Website_Templates/`)**: Renders sections dynamically via `sections.map(...)`. In `editor` mode, each section is wrapped in a `Frame` with move up/down, duplicate, hide/delete controls, drag-and-drop drop zones, and sub-element click detection (`resolveClickedElement`) that maps clicked DOM nodes (headings, buttons, images, nav links, container children) to exact schema paths in `PropertiesInspector`.
4. **Plan Entitlement Gating (`Registry/componentRegistry.js` & `Registry/sectionRegistry.js`)**: Displays all 50 website elements (Starter: 10, Pro: 40, Business Growth: 50), prompting `UpgradeElementModal` when clicking locked components, while also validating writes server-side in `configService.js`.
5. **Auto-Save (`configToPayload`)**: Projects active page changes back into `pages[]` and saves via `PUT /api/config?storeId=...`.

---

### 9. How do you manage state in React?
Tandavv uses layered, pragmatic state management without unnecessary global store overhead:
- **Local UI state (`useState`)**: Modals, form inputs, viewport toggles (`desktop`/`tablet`/`mobile`), loading/error banners.
- **Custom Undo/Redo Hook (`useHistoryState`)**: Dedicated editor canvas state with ref-backed `live` snapshots, past/future stacks, and grouped burst updates.
- **Derived memoized state (`useMemo`)**: Filtered navigation menus (`Sidebar.jsx` RBAC filtering), projected active storefront page (`PublicStore.jsx`, `TemplatePreview.jsx`), and dynamic theme CSS variables (`themeStyle`).
- **Cached session & event sync (`localStorage` + Custom Events + Socket.IO)**: Non-sensitive user display metadata is cached in `localStorage` (`utils/api.js`), synchronized across components with window events (`auth:logout`, `tandavv:workspace-updated`) and live Socket.IO subscriptions (`utils/socket.js`).

---

### 10. What is the difference between `useState` and `useEffect`?
- **`useState`**: Holds reactive component state across renders. Updating it triggers a re-render with the new value (e.g., `const [members, setMembers] = useState([])` in `TeamManagement.jsx`).
- **`useEffect`**: Synchronizes a component with external systems **after** React commits the render—such as API fetching (`apiFetch("/config")` in `Sidebar.jsx`), DOM event listeners (`mousedown` outside dropdowns in `Header.jsx`), Socket.IO subscriptions, or dynamic `<link>` font injection (`useGoogleFont` in `utils/theme.js`), returning a cleanup function to prevent memory leaks or stale updates on unmount.

---

### 11. How do you prevent unnecessary component re-renders?
1. **`useMemo` and `useCallback`**: Expensive computations (RBAC sidebar grouping, page projection in `PublicStore.jsx`, scoped CSS rule generation) and event handlers (`refreshWorkspace`, `useHistoryState` `undo`/`redo`) preserve referential stability across renders.
2. **Co-located state**: Dropdown open/close states and hover dropdown indices stay inside their leaf components (`Navbar.jsx`, notification dropdown in `Header.jsx`) instead of lifting everything to `App.jsx`.
3. **React Compiler compatibility**: Followed React Compiler ESLint rules (`react-hooks/preserve-manual-memoization`, `react-hooks/set-state-in-effect`, static component rendering in `WebsiteTemplateRenderer.jsx`) so the compiler can safely memoize component subtrees.
4. **AbortController & debouncing**: Search inputs (such as recipient lookup in `InternalInbox.jsx` and marketplace search) debounce requests and abort stale fetches so superseded responses never trigger redundant state updates.

---

### 12. How do protected routes work?
Frontend route protection is handled by [RequireAuth.jsx](file:///d:/SaaS_Website_Builder_Tandav/Tandavv/frontend/src/components/RequireAuth.jsx) (and [RequireAdminPermission.jsx](file:///d:/SaaS_Website_Builder_Tandav/Tandavv/frontend/src/admin/components/RequireAdminPermission.jsx) for Sub-Admin tabs):
1. On mount, `RequireAuth` calls `GET /api/auth/me` via `apiFetch` (which sends HTTP-only cookies and auto-refreshes expired access tokens via `/auth/refresh` when needed).
2. While checking, it renders an authentication loading state so protected UI never flashes.
3. If unauthenticated, it redirects cleanly to `/login` (or to `https://tandavv.in/login` when running on `dashboard.`, `admin.`, or `inbox.` subdomains).
4. If `allowedRoles` is provided (e.g., `["superadmin", "subadmin"]`), unauthorized roles are redirected back to `/dashboard` / `dashboard.tandavv.in`.
5. **Defense-in-depth**: Frontend guards are purely UX—every backend endpoint independently verifies JWT signatures, DB account status, and RBAC permissions via `verifyToken` and `requirePermission` / `requireStoreOwner`.

---

### 13. How do you handle API errors in React?
1. **`apiFetch` + `ApiError` (`utils/api.js`)**: Every non-2xx or `{ success: false }` response parses the JSON error payload and throws a structured `ApiError(message, status, code)`. Network failures throw status `0` (`"Cannot reach the server. Is the backend running?"`).
2. **Session recovery on `401`**: Before failing with `401`, `apiFetch` attempts `POST /api/auth/refresh`. Only if refresh fails does it call `clearSession()` and emit `"auth:logout"`.
3. **Graceful per-component handling**: Components wrap async calls in `try/catch` (or `.catch()` with `AbortController` ignoring `AbortError`), display inline error banners (e.g. `TeamManagement.jsx`, `InviteMember.jsx`, `Header.jsx`), and check error `.code` for actionable flows (such as `ELEMENT_PLAN_RESTRICTED` opening the upgrade modal).

---

### 14. What is the difference between controlled and uncontrolled components?
- **Controlled component**: React state is the single source of truth via `value` + `onChange` (e.g., inputs in `InviteMember.jsx`, `EditMember.jsx`, `TeamPermissionMatrix.jsx`, and `PropertiesInspector`). Every change is validated, formatted, and synced to Undo/Redo history immediately.
- **Uncontrolled component**: The DOM holds its own state (accessed via `ref` or `FormData`, or simple native `<input>` without `value` binding). For example, `Hero/Slider.jsx` uses a DOM `ref` (`trackRef`) to imperatively scroll the carousel track smoothly, while form workflows inside `TemplateEditor` and `Team` dashboards use controlled inputs for immediate validation and state persistence.

---

### 15. How would you optimize the performance of your React application?
Currently, `vite build` bundles `2,290` modules into a `~1.5 MB` JS chunk (`~349 KB` gzipped). Key optimizations to apply next:
1. **Route-based Code Splitting (`React.lazy` + `Suspense`)**: Lazy-load heavy isolated sub-apps (`TemplateEditor`, `admin/pages/*`, `InternalInbox`, `BusinessDashboard/*`) so landing pages and public tenant storefronts (`PublicStore.jsx`) download minimal JS.
2. **Rollup `manualChunks` in `vite.config.js`**: Split vendor libraries (`lucide-react`, `react-icons`, `socket.io-client`, `react-router-dom`) into cacheable vendor chunks.
3. **Lazy/responsive images**: Set explicit dimensions, `loading="lazy"` on below-the-fold product/gallery cards, and compressed WebP assets.
4. **Virtualization & pagination**: Use server-side pagination (already implemented in `/notifications`, `/templates`, `/admin/*`) and list virtualization if product catalogs or inbox threads grow large.

---

## 3. Node.js and Express.js

### 16. Explain the request-response lifecycle in Express.
In [app.js](file:///d:/SaaS_Website_Builder_Tandav/Tandavv/backend/app.js), an incoming HTTP request flows sequentially through:
1. Proxy & security header setup (`trust proxy`, disabling `x-powered-by`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).
2. `cors({ origin: corsOriginValidator, credentials: true })` validating platform, subdomain, and verified custom-domain origins.
3. `cookieParser()` parsing `req.cookies` (`token`, `refresh_token`, customer cookies).
4. Special pre-JSON routes: `/uploads` static serving, `/api/upload` (multipart), and `POST /api/payments/webhook/razorpay` using `express.raw()` so exact raw bytes reach HMAC signature verification.
5. `express.json({ limit: "2mb" })` parsing JSON request bodies.
6. Matched Express Router (`routes/*.js`) -> route-level middleware (`rateLimit`, `verifyToken`, `requirePermission`, `requireStoreOwner`) -> Controller -> Service -> Mongoose/MongoDB -> JSON response (`res.status(...).json(...)`).
7. Unmatched routes fall through to `notFound` (404), and thrown/forwarded errors land in `errorHandler`.

---

### 17. What is middleware, and where have you used it?
Middleware functions receive `(req, res, next)` and can inspect/mutate `req`/`res`, end the response early, or call `next(err)`. In Tandavv, middleware is used for:
- **Global app pipeline**: `cors`, `cookieParser`, `express.raw` (webhooks), `express.json`, `passport.initialize`, `notFound`, `errorHandler`.
- **Rate limiting (`utils/rateLimit.js`)**: Throttling auth OTPs, domain availability checks, and public customer logins.
- **Authentication (`middleware/authMiddleware.js`)**: `verifyToken` verifies JWT signature & checks MongoDB `User.status`; `requireSuperAdmin`, `requirePermission` (Sub-Admin permissions), and `requireInboxAccess` gate platform/inbox endpoints.
- **Store RBAC (`middleware/rbacMiddleware.js`)**: `requirePermission("...")` checks store ownership or active `StoreMember` RBAC permissions; `requireStoreOwner` ensures only the merchant owner can modify team members/authorizations.

---

### 18. Why did you separate controllers and services?
- **Controllers (`backend/controllers/`)** handle strictly HTTP concerns: extracting `req.params`, `req.query`, `req.body`, `req.user.id`, setting/clearing HTTP-only cookies, and returning consistent status codes via `handleServiceError`.
- **Services (`backend/services/`)** contain pure domain logic (e.g., `purchaseService`, `subscriptionService`, `configService`, `teamService`, `notificationService`), database orchestration, sanitization, and throwing semantic `AppError(statusCode, message)` instances.
- **Benefits**:
  1. Reusable across HTTP controllers, background cron jobs (e.g., `server.js` calling `subscriptionService.processExpiredSubscriptions`), Socket events, and webhooks.
  2. Easy unit and integration testing (`phase1.test.js` & `phase3.test.js` test both service functions directly and HTTP endpoints via `app.js`).

---

### 19. How does your authentication middleware work?
`verifyToken` in [authMiddleware.js](file:///d:/SaaS_Website_Builder_Tandav/Tandavv/backend/middleware/authMiddleware.js):
1. Extracts the JWT from the HTTP-only `req.cookies.token` cookie (`401` if absent).
2. Verifies the token signature and expiry using `jwt.verify(token, process.env.JWT_SECRET)`.
3. Rejects refresh tokens (`decoded.scope === "platform_refresh"`) from being used as access tokens.
4. Queries MongoDB (`User.findById(userId).select("_id status role permissions canUseInbox inboxStorageLimitMb")`) on every request—never blindly trusting stale JWT claims.
5. Rejects `"suspended"` or `"inactive"` accounts immediately with `403`, then attaches the trusted DB user context onto `req.user`.

---

### 20. What is the difference between synchronous and asynchronous code?
- **Synchronous code** executes sequentially on the main thread, blocking subsequent operations until finished (e.g., `crypto.timingSafeEqual`, `JSON.parse`, array `map`/`filter`, validating strings).
- **Asynchronous code** initiates I/O or CPU-offloaded work (MongoDB queries, `bcrypt.hash`, SMTP/Resend email calls, Razorpay HTTP requests, DNS lookups) and registers continuations via Promises / `async-await`, freeing the Node.js event loop to serve thousands of concurrent requests while waiting for I/O.

---

### 21. How does the Node.js event loop work?
Node.js runs JavaScript on a single thread backed by **libuv**:
1. Executes synchronous top-level code and current call stack frames.
2. Processes microtask queues (**`process.nextTick`**, then **Promise `.then`/async continuations**) completely between every phase.
3. Cycles through event loop phases: **Timers** (`setTimeout`/`setInterval` such as the hourly subscription sweep) -> **Pending Callbacks** -> **Poll** (incoming Express HTTP requests, Socket.IO frames, MongoDB socket responses) -> **Check** (`setImmediate`) -> **Close Callbacks**.
4. Heavy crypto/hashing (`bcrypt`) runs in libuv's worker thread pool so API requests stay non-blocking.

---

### 22. How do you handle errors globally in Express?
Tandavv uses a two-layer strategy:
1. **Operational Domain Errors (`utils/AppError.js`)**: Services throw `new AppError(status, message, extra)`. Controllers catch errors with `handleServiceError(res, error, logLabel, fallbackMessage)`, returning exact HTTP 4xx messages cleanly and hiding unexpected 500 internals.
2. **Global Express Middleware (`middleware/errorHandler.js`)**: Mounted last in `app.js`, `notFound` catches unmatched routes with JSON 404, and `errorHandler(err, req, res, next)` normalizes `entity.too.large` (413), malformed JSON `SyntaxError` (400), Mongoose `ValidationError` (400), duplicate key `11000` (409), CORS errors, and masks 5xx stack details in production (`NODE_ENV === "production"`).

---

## 4. MongoDB

### 23. Explain your MongoDB schema design.
Key collections and their responsibilities:
- **`User`**: Platform accounts (`role`: `superadmin` | `subadmin` | `user`), unique lowercase `username` & `email`, `permissions[]`, `refreshTokenHashes[]`, `inboxStorageLimitMb` (up to 2 GB), `billingDetails`, and `createdByMerchantId` (for merchant-created employees).
- **`StoreConfig`**: Multi-tenant websites (`userId` owner, unique sparse `slug`, `published`, `templateId`, `isPrimary`, `plan`, shared `theme`/`navbar`/`footer`, and `pages[]` subdocuments holding `sections`, `content`, `custom`, and `seo`).
- **`StoreMember`**: RBAC links between `storeId` and `userId` (`role`: `owner` | `admin` | `manager` | `employee` | `viewer`, `permissions[]`, `customPermissionsConfigured`, `status`), enforced with compound unique index `{ storeId: 1, userId: 1 }`.
- **`StoreDomain`**: Custom domains & `*.tandavv.in` subdomains (`storeId`, `userId`, unique `domain`, `domainType`, `isVerified`, `isRoutingReady`, DNS instructions).
- **`Template` & `TemplatePurchase`**: Marketplace catalog (`slug`, price in INR paise, `templateConfig` snapshot, `planOverrides`) and immutable purchase ledger linked to `Payment` and `StoreConfig`.
- **`Subscription` & `Invoice`**: Subscription lifecycle (`startDate`, `expiryDate`, `graceUntil`, `cancelAtPeriodEnd`, status `active` | `grace_period` | `expired` | `cancelled`) and GST invoice snapshots (`INV-YYYY-XXXX` generated via atomic `Counter`).
- **`StoreCustomer`**: Per-website storefront customer accounts scoped by `{ storeId, email }` and `{ userId, templateSlug }`.
- **`Notification` & `ActivityLog`**: Internal system mail (`userId`, `senderId`, `ccUsers`, `deliveryRole`, `readAt`, soft-delete Bin & permanent purge timestamps, `sizeBytes`) and store team audit trails.

---

### 24. What is the difference between `find()`, `findOne()`, and `findById()`?
- **`find(filter)`**: Returns a query resolving to an **array** of all matching documents (`[]` if none)—used for lists like `StoreConfig.find({ userId })` or paginated `Notification.find(...)`.
- **`findOne(filter)`**: Returns a query resolving to the **first matching document object** (or `null`) matching any arbitrary filter—used for `{ slug }`, `{ email: cleanEmail }`, or `{ storeId, userId }`.
- **`findById(id)`**: Shorthand for `findOne({ _id: id })` optimized specifically for primary `_id` lookups (used in `User.findById`, `StoreConfig.findById`).

---

### 25. What is the difference between embedding and referencing?
- **Embedding**: Storing nested data inside the parent document. Used in `StoreConfig` for `pages[]`, `sections`, `products.items`, `hero`, `theme`, and in `Invoice` for `sellerSnapshot`/`buyerSnapshot`/`taxBreakdown`. Ideal when child data is always read together with the store page (1 single DB read renders an entire storefront!) or must remain an immutable historical snapshot (invoices).
- **Referencing (`ObjectId` + `ref`)**: Storing ID pointers to separate collections. Used across `StoreConfig -> User`, `StoreMember -> (StoreConfig, User)`, `Subscription -> (StoreConfig, Payment)`, `StoreCustomer -> StoreConfig`, and `Notification -> (User, StoreConfig)`. Essential when entities have independent lifecycles, unbounded growth (hundreds of customers or thousands of inbox messages), or many-to-many access (team members across stores).

---

### 26. How do you prevent duplicate user registrations?
1. **Normalized uniqueness**: Emails and usernames are trimmed and lowercased before checks and storage (`User.js` sets `unique: true, lowercase: true, trim: true`; `StoreCustomer.js` uses compound `{ storeId: 1, email: 1 }` unique indexes).
2. **Pre-insert check + OTP gate**: Signup (`authService.js`) checks `User.findOne({ $or: [{ email }, { username }] })` and verifies 6-digit OTPs (`EmailOTP`).
3. **Database-level enforcement**: MongoDB unique indexes enforce atomicity under concurrent requests; `error.code === 11000` is caught cleanly in both services (`AppError(409, ...)`) and `errorHandler.js` (`409 Conflict`).

---

### 27. What is indexing in MongoDB?
An **index** is a B-tree data structure storing sorted values of specific fields paired with document pointers, allowing MongoDB to locate matching documents in $O(\log n)$ time instead of scanning every document (`COLLSCAN`).

In Tandavv, indexes enforce data integrity and query speed:
- Single-field & unique indexes: `User.email`, `User.username`, `StoreConfig.slug` (unique + sparse), `StoreDomain.domain` (unique), `StoreConfig.userId`.
- Compound unique indexes: `{ storeId: 1, userId: 1 }` on `StoreMember` (prevents duplicate team memberships) and `{ storeId: 1, email: 1 }` on `StoreCustomer` (allows the same shopper email across separate merchant websites while blocking duplicates on the same store).

---

### 28. How would you optimize slow MongoDB queries?
1. **Inspect execution plans**: Run `.explain("executionStats")` to eliminate `COLLSCAN` and ensure `IXSCAN` with minimal `totalDocsExamined`.
2. **Use `.lean()` on read-only endpoints**: Returns plain JS objects instead of heavy Mongoose hydrated documents (already used across `notificationService`, `entitlementService`, and `publicService`).
3. **Field projection (`.select()`)**: Fetch only required columns (e.g., `SUMMARY_FIELDS` in `configService.getAllStores` skips megabytes of page JSON when listing store summaries).
4. **Compound indexes aligned to sort & filter**: Match query predicates + `.sort({ createdAt: -1 })` order (ESR rule: Equality -> Sort -> Range) and enforce bounded `.limit()` pagination.

---

## 5. Authentication and Security

### 29. Explain your complete JWT authentication flow.
1. **Login / Signup (`POST /api/auth/login` or `/verify-signup-otp`)**: `authService` verifies password hash (`bcryptjs`) or OTP (`crypto.timingSafeEqual`), checks `user.status`, and mints two JWTs via `issueUserSessionTokens`:
   - **Access Token** (`scope: "platform_access"`, `ACCESS_TOKEN_TTL = "7d"`), set in HTTP-only cookie `token` (`maxAge: 7 days`).
   - **Refresh Token** (`scope: "platform_refresh"`, random `jti`, `REFRESH_TOKEN_TTL = "14d"`), set in HTTP-only cookie `refresh_token` (`maxAge: 14 days`), while storing only its **SHA-256 hash** inside `User.refreshTokenHashes[]` (capped at 10 active sessions).
2. **Authenticated requests**: Browser sends cookies automatically (`credentials: "include"`). `verifyToken` validates the JWT signature, ensures `scope !== "platform_refresh"`, confirms live DB status in `User`, and populates `req.user`.
3. **Rotation (`POST /api/auth/refresh`)**: Verifies the `refresh_token` JWT, checks its SHA-256 hash exists in `User.refreshTokenHashes`, issues a new access + refresh token pair, and removes the old hash (preventing refresh token replay).
4. **Logout (`POST /api/auth/logout`)**: Removes the current refresh token's hash from `User.refreshTokenHashes` and clears both `token` and `refresh_token` cookies.

---

### 30. Why did you use HTTP-only cookies?
- Storing JWTs in `localStorage` or JS-readable storage exposes session tokens to **XSS (Cross-Site Scripting)** attacks—any injected script could read and exfiltrate the token.
- Marking cookies `httpOnly: true` (`utils/authCookie.js`) prevents `document.cookie` / JavaScript access entirely (`getToken()` returns `null` on the frontend). Combined with `secure: isProduction` and `sameSite: "none"` (in production for cross-origin portals like `dashboard.tandavv.in` -> `api.tandavv.in`), cookies stay invisible to JS while enabling seamless multi-subdomain auth.

---

### 31. What is the difference between access tokens and refresh tokens?
| Property | Access Token (`token` / `tandav_store_customer_*`) | Refresh Token (`refresh_token` / `tandav_store_customer_refresh_*`) |
|---|---|---|
| **Purpose** | Authorizes every API request cleanly (`verifyToken`) | Mints fresh access + refresh tokens on expiration (`/auth/refresh`) |
| **Lifespan** | Shorter (`7d` for platform users & store customers) | Longer (`14d` for platform users, `30d` for store customers) |
| **Server State** | Stateless signature check + live user status check | Stateful **SHA-256 hash** persisted in `User.refreshTokenHashes` / `StoreCustomer.refreshTokenHashes` |
| **Revocation** | Cannot be selectively revoked mid-TTL without changing status | Instantly revocable per session on `/logout` and rotated on every `/refresh` |

---

### 32. How does Google OAuth authentication work?
Tandavv implements a secure two-step OAuth code exchange (`config/passport.js`, `googleAuthController.js`, `googleAuthService.js`):
1. Frontend initiates `GET /api/auth/google`, redirecting the user to Google's consent screen via Passport (`passport-google-oauth20`).
2. Google redirects back to `/api/auth/google/callback`. Instead of putting raw JWTs in the browser redirect URL (where browser history or referrers could leak them), `createGoogleAuthRedirectUrl` generates a short-lived one-time `GoogleAuthCode` in MongoDB and redirects to `FRONTEND_URL/auth/google/callback?code=...`.
3. `GoogleCallback.jsx` immediately calls `POST /api/auth/google/exchange` with `{ code }` (`credentials: "include"`).
4. Backend atomically consumes the one-time code, verifies the user's status, sets HTTP-only `token` + `refresh_token` cookies via `setAuthCookies`, and returns the public user profile.

---

### 33. What is CORS, and why did you configure it?
**CORS (Cross-Origin Resource Sharing)** is a browser security boundary controlling which web origins can read responses from an API on a different origin (e.g., `https://tandavv.in` or `https://dashboard.tandavv.in` calling `https://api.tandavv.in`).

In [app.js](file:///d:/SaaS_Website_Builder_Tandav/Tandavv/backend/app.js#L92-L210), Tandavv configures `cors({ origin: corsOriginValidator, credentials: true })`:
- `credentials: true` is mandatory so browsers send HTTP-only auth cookies across `*.tandavv.in` and verified custom domains. (With `credentials: true`, wildcard `origin: "*"` is illegal and insecure, so an explicit dynamic callback validator is required.)
- `corsOriginValidator` permits official platform origins (`tandavv.in`, `www`, `dashboard`, `admin`, `inbox`, plus `CLIENT_URL`), valid single-level tenant subdomains (`*.tandavv.in`), and active/verified custom domains queried from `StoreDomain`.

---

### 34. What is the difference between authentication and authorization?
- **Authentication ("Who are you?")**: Verifies identity—handled by password/OTP/Google OAuth login and `verifyToken` validating JWT cookies against MongoDB `User` (or `StoreCustomer` for tenant storefronts). Failure returns **`401 Unauthorized`**.
- **Authorization ("What are you allowed to do?")**: Verifies permissions after identity is confirmed—handled by `requireSuperAdmin`, `requirePermission(...)` for Sub-Admins (`User.permissions`), `resolveStoreAccess` / `requireStoreOwner` in `rbacMiddleware.js` for Merchant Team RBAC (`StoreMember`), `entitlementService` for plan features, and `inbox` scope rules. Failure returns **`403 Forbidden`**.

---

### 35. How would you prevent one tenant from accessing another tenant's website data?
1. **Never trust client-supplied `userId` for ownership**: Every protected query derives `req.user.id` strictly from the verified JWT middleware (`verifyToken`), never from `req.body.userId`.
2. **Scoped ownership & membership predicates**: `configService.updateConfig`, `deleteStore`, `domainService`, and `subscriptionService` filter explicitly by `{ _id: storeId, userId: req.user.id }` (or verified active `StoreMember` + RBAC check via `resolveConfigStoreAccess`).
3. **Storefront Customer isolation**: `StoreCustomer` documents and cookies (`tandav_store_customer_<storeId>`) are isolated per `storeId`, `userId`, and `templateSlug`, preventing a customer registered on Merchant A's storefront from signing into Merchant B's store.
4. **Inbox tenant isolation**: `getInboxActorScope` prevents a merchant or their team members from listing or messaging another merchant's team members.
5. **Public endpoints read-only & sanitized**: `/api/public/*` returns only published stores (`published: true`, `status: { $ne: "suspended" }`) and omits internal owner fields.

---

## 6. Real-World Problem-Solving

### 36. Suppose your API takes 5 seconds to respond. How would you debug it?
1. **Isolate where the 5s is spent**: Measure middleware/DB/external latency by timing stages—CORS DB lookup (`StoreDomain.findOne`), `verifyToken` (`User.findById`), main query/aggregation, and third-party APIs (Razorpay, SMTP, DNS).
2. **Inspect MongoDB queries**: Enable Mongoose query profiling (`mongoose.set("debug", true)` in staging) and run `.explain("executionStats")` to catch unindexed `COLLSCAN`s on `Notification`, `StoreCustomer`, or `StoreConfig`.
3. **Check payload bloat & missing projections**: Ensure summary endpoints (like dashboard lists) use `.select(...)` and `.lean()` rather than serializing large `templateConfig.pages` blobs unnecessarily.
4. **Look for N+1 loops & synchronous blocking**: Replace sequential `await` loops over arrays with `Promise.all` or batched `$in` queries, add explicit timeouts (`AbortSignal.timeout`) to outbound HTTP/DNS calls, and check Render CPU/event-loop lag.

---

### 37. What happens if multiple users update the same website simultaneously?
Currently, `configService.updateConfig` performs `StoreConfig.findOneAndUpdate({ _id: storeId }, { $set: update })`:
- **What happens today**: **Last-write-wins**. If the merchant and a `website.edit` team member edit two different sections or pages at the same time and auto-save full `pages[]`, the second save can silently overwrite the first user's change.
- **How to prevent data loss**:
  1. **Optimistic Concurrency Control (`__v` / `expectedVersion` / `updatedAt`)**: Pass the client's loaded version (`updatedAt` or `__v`) in `PUT /api/config` and update atomically with `{ _id: storeId, __v: expectedVersion }` + `$inc: { __v: 1 }`. If 0 documents match, return **`409 Conflict`** prompting the user to merge or reload.
  2. **Granular page/section patches**: Update individual nested page fields (`$set: { "pages.$[p].content.hero": ... }`) rather than replacing the entire `pages` array on single-section edits.
  3. **Real-time editor presence**: Broadcast active editor locks over the existing Socket.IO channel per `storeId`.

---

### 38. How would you handle 10,000 users accessing Tandavv?
1. **Horizontal Scaling & Load Balancing**: Run multiple stateless Node.js instances behind a load balancer. Attach **Redis Adapter (`@socket.io/redis-adapter`)** for Socket.IO room broadcasts and a **Redis distributed lock** (`SET NX EX`) around the hourly `processExpiredSubscriptions` scheduler (currently guarded only by in-process `isRunning` in `server.js`).
2. **CDN & Edge Caching for Public Storefronts**: Put Cloudflare/Vercel Edge caching in front of static assets and read-heavy `/api/public/*` storefront JSON responses, purging cache keys via webhook/API when a merchant publishes (`publishStore`).
3. **Database Scaling**: Upgrade MongoDB Atlas cluster tier, ensure read-heavy storefront lookups hit proper indexes with `.lean()`, configure connection pooling (`maxPoolSize`), and offload non-critical writes (analytics, emails, SEO sitemaps) to a background job queue (e.g., BullMQ + Redis).
4. **CORS Optimization**: Cache `StoreDomain` positive/negative lookups in Redis/TTL memory cache so `corsOriginValidator` doesn't query MongoDB on every cross-origin preflight/request.

---

### 39. How would you implement caching?
Apply multi-layer **Cache-Aside + Explicit Invalidation**:
1. **In-Memory / Redis Cache for Hot Read Paths**:
   - **Marketplace Templates & Plans (`GET /api/templates`, `PlanConfig`)**: Rarely change; cache in Redis with a 15-minute TTL and invalidate immediately when Super Admin creates/updates templates or `updatePlan` runs (`config/plans.js` already maintains an in-memory `planOverrides` cache).
   - **Published Public Storefronts (`publicService`) & Domain Lookups (`StoreDomain` for `corsOriginValidator`)**: Key by `store:slug:<slug>` and `domain:<hostname>` (TTL 5–10 minutes).
2. **Write-Through / Explicit Invalidation**: Clear `store:slug:<slug>` and `domain:<hostname>` immediately inside `configService.updateConfig`, `configService.publishStore`, `domainService.verifyCustomDomain`, and `adminStoreService.suspendStore` so merchants see published edits instantaneously.
3. **HTTP Cache Headers**: Static `/uploads` already set `maxAge: "7d"`, while dynamic private `/api/*` responses stay uncached (`no-store`) to protect authenticated session data.

---

### 40. If your application crashes in production, how would you investigate it?
1. **Capture & inspect logs immediately**: Review Render runtime logs and stderr before/at crash time (e.g., `Unhandled error:`, `MongoDB connection` errors, `JWT_SECRET` startup exits, or Node `UnhandledPromiseRejection` / `SIGTERM` / `OOMKilled` exit codes).
2. **Reproduce & isolate root cause**: Check the exact stack trace file/line, recent deployment commits, and environment variables (`NODE_ENV`, `MONGO_URI`, `CLIENT_URL`, `RAZORPAY_*`). Verify external dependency health (MongoDB Atlas network access/DNS SRV, Razorpay/SMTP timeouts).
3. **Add crash telemetry & graceful shutdown**: Attach `process.on("unhandledRejection")` / `uncaughtException` structured logging (e.g., Sentry), expose a lightweight `GET /health` endpoint checking DB connectivity (`mongoose.connection.readyState === 1`), and close HTTP/Socket/Mongo connections gracefully on `SIGTERM`.
4. **Prevent recurrence**: Write a regression test reproducing the exact failure inside `backend/tests/phase1.test.js` or `phase3.test.js`, deploy with zero-downtime rolling health checks, and verify production logs post-deploy.
