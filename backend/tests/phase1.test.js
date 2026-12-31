// tests/phase1.test.js
//
// Self-contained Phase 1 verification suite (no live MongoDB or live Razorpay account required).
// Covers: plan pricing config, schema validation, zero-store signup/config, template catalog & preview,
// server-side pricing enforcement, Razorpay order creation, HMAC signature & raw-body webhook checks,
// and idempotent purchase + subscription + store activation.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const http = require("node:http");
const mongoose = require("mongoose");

process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";
process.env.API_KEY_RESEND = "re_test_dummy";
process.env.RAZORPAY_KEY_ID = "rzp_test_tandavv_123";
process.env.RAZORPAY_KEY_SECRET = "rzp_secret_tandavv_456";
process.env.RAZORPAY_WEBHOOK_SECRET = "rzp_webhook_secret_789";

const {
    getPlanPricing,
    getPlanEntitlements,
    getPlansCatalog,
    resetPlanOverrides,
} = require("../config/plans");
const {
    setRazorpayClient,
    verifyPaymentSignature,
    verifyWebhookSignature,
} = require("../config/paymentGateway");

const User = require("../models/User");
const StoreConfig = require("../models/StoreConfig");
const Template = require("../models/Template");
const Payment = require("../models/Payment");
const TemplatePurchase = require("../models/TemplatePurchase");
const Subscription = require("../models/Subscription");
const Invoice = require("../models/Invoice");
const Counter = require("../models/Counter");
const PlanConfig = require("../models/PlanConfig");
const StoreDomain = require("../models/StoreDomain");
const Notification = require("../models/Notification");
const StoreCustomer = require("../models/StoreCustomer");
const StoreMember = require("../models/StoreMember");
const ActivityLog = require("../models/ActivityLog");

const { seedDefaultTemplates, DEFAULT_TEMPLATES } = require("../utils/seedTemplates");
const subscriptionService = require("../services/subscriptionService");
const purchaseService = require("../services/purchaseService");
const domainService = require("../services/domainService");
const configService = require("../services/configService");
const entitlementService = require("../services/entitlementService");
const authController = require("../controllers/authController");
const configController = require("../controllers/configController");
const templateController = require("../controllers/templateController");
const purchaseController = require("../controllers/templatePurchaseController");
const paymentController = require("../controllers/paymentController");
const teamController = require("../controllers/teamController");
const app = require("../app");

const oid = () => new mongoose.Types.ObjectId();

const mockRes = () => {
    const r = { code: 200, body: null, headers: {}, cookies: {} };
    r.status = (c) => {
        r.code = c;
        return r;
    };
    r.json = (b) => {
        r.body = b;
        return r;
    };
    r.send = (b) => {
        r.body = b;
        return r;
    };
    r.setHeader = (k, v) => {
        r.headers[k] = v;
    };
    r.cookie = (name, val) => {
        r.cookies[name] = val;
    };
    r.clearCookie = (name) => {
        delete r.cookies[name];
    };
    return r;
};

// Lightweight in-memory model store supporting queries, sort, skip, limit, populate, distinct, and atomic findOneAndUpdate
function installPhase1InMemoryDb() {
    const store = {
        users: [],
        stores: [],
        templates: [],
        payments: [],
        purchases: [],
        subscriptions: [],
        invoices: [],
        counters: [],
        planConfigs: [],
        domains: [],
        notifications: [],
        storeCustomers: [],
        storeMembers: [],
        activityLogs: [],
    };

    const matches = (doc, filter = {}) => {
        for (const [key, cond] of Object.entries(filter)) {
            if (key === "$or") {
                if (!cond.some((sub) => matches(doc, sub))) return false;
                continue;
            }
            if (key === "$and") {
                if (!cond.every((sub) => matches(doc, sub))) return false;
                continue;
            }
            const val = doc[key];
            if (cond instanceof RegExp) {
                if (!cond.test(String(val || ""))) return false;
            } else if (cond && typeof cond === "object" && !mongoose.isValidObjectId(cond) && !(cond instanceof Date)) {
                if ("$in" in cond) {
                    const allowed = cond.$in.map(String);
                    const matchedIn = Array.isArray(val)
                        ? val.some((item) => allowed.includes(String(item)))
                        : allowed.includes(String(val));
                    if (!matchedIn) return false;
                }
                if ("$ne" in cond && String(val) === String(cond.$ne)) return false;
                if ("$nin" in cond && cond.$nin.map(String).includes(String(val))) return false;
            } else if (String(val) !== String(cond)) {
                return false;
            }
        }
        return true;
    };

    const clone = (doc) => JSON.parse(JSON.stringify(doc));

    const wrap = (collection, raw) => {
        const doc = { ...raw };
        doc.toObject = () => {
            const out = { ...doc };
            delete out.toObject;
            delete out.save;
            delete out.markModified;
            delete out.set;
            return clone(out);
        };
        doc.markModified = () => {};
        doc.set = (k, v) => {
            doc[k] = v;
        };
        doc.save = async () => {
            doc.updatedAt = new Date();
            const idx = collection.findIndex((item) => String(item._id) === String(doc._id));
            if (idx >= 0) collection[idx] = doc;
            return doc;
        };
        return doc;
    };

    const makeQuery = (rowsPromise, single = false) => {
        let selectSpec = null;
        let sortSpec = null;
        let skipN = 0;
        let limitN = null;
        const populates = [];

        const resolveRows = async () => {
            let rows = await rowsPromise;
            if (single) {
                if (!rows) return null;
                let out = rows;
                if (selectSpec) out = applySelect(out, selectSpec);
                for (const p of populates) out = applyPopulate(out, p);
                return out;
            }
            let list = [...rows];
            if (sortSpec) {
                const [[field, dir]] = Object.entries(sortSpec);
                list.sort((a, b) => {
                    const av = a[field] instanceof Date ? a[field].getTime() : a[field];
                    const bv = b[field] instanceof Date ? b[field].getTime() : b[field];
                    if (av < bv) return dir === -1 ? 1 : -1;
                    if (av > bv) return dir === -1 ? -1 : 1;
                    return 0;
                });
            }
            if (skipN) list = list.slice(skipN);
            if (limitN !== null) list = list.slice(0, limitN);
            if (selectSpec) list = list.map((r) => applySelect(r, selectSpec));
            for (const p of populates) list = list.map((r) => applyPopulate(r, p));
            return list;
        };

        const applySelect = (doc, spec) => {
            const copy = doc.toObject ? doc.toObject() : clone(doc);
            const parts = String(spec).trim().split(/\s+/);
            if (parts.every((p) => p.startsWith("+"))) {
                return doc;
            }
            const exclude = parts.every((p) => p.startsWith("-"));
            if (exclude) {
                for (const p of parts) delete copy[p.slice(1)];
                return wrap([], copy);
            }
            const picked = { _id: copy._id };
            for (const rawPart of parts) {
                const p = rawPart.startsWith("+") ? rawPart.slice(1) : rawPart;
                if (p in copy) picked[p] = copy[p];
            }
            return wrap([], picked);
        };

        const applyPopulate = (doc, { field }) => {
            const mapByField = {
                templateId: store.templates,
                storeId: store.stores,
                paymentId: store.payments,
                subscriptionId: store.subscriptions,
                userId: store.users,
                senderId: store.users,
            };
            const target = mapByField[field];
            if (!target || !doc[field]) return doc;
            const found = target.find((x) => String(x._id) === String(doc[field]));
            if (!found) return doc;
            return { ...doc, [field]: found.toObject ? found.toObject() : clone(found) };
        };

        const q = {
            select(s) {
                selectSpec = s;
                return q;
            },
            sort(s) {
                sortSpec = s;
                return q;
            },
            skip(n) {
                skipN = n;
                return q;
            },
            limit(n) {
                limitN = n;
                return q;
            },
            populate(field) {
                populates.push({ field });
                return q;
            },
            lean() {
                return resolveRows().then((res) =>
                    Array.isArray(res)
                        ? res.map((x) => (x?.toObject ? x.toObject() : x))
                        : res?.toObject
                        ? res.toObject()
                        : res
                );
            },
            then(onFulfilled, onRejected) {
                return resolveRows().then(onFulfilled, onRejected);
            },
            catch(onRejected) {
                return resolveRows().catch(onRejected);
            },
        };
        return q;
    };

    const bindModel = (Model, col, defaults = () => ({})) => {
        Model.create = async (input) => {
            const isArray = Array.isArray(input);
            const items = isArray ? input : [input];
            const created = [];
            for (const item of items) {
                const inst = new Model(item);
                await inst.validate();
                const doc = wrap(col, {
                    _id: oid(),
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    ...defaults(),
                    ...clone(item),
                });
                col.push(doc);
                created.push(doc);
            }
            return isArray ? created : created[0];
        };
        Model.find = (f = {}) => makeQuery(Promise.resolve(col.filter((d) => matches(d, f))), false);
        Model.findOne = (f = {}) => makeQuery(Promise.resolve(col.find((d) => matches(d, f)) || null), true);
        Model.findById = (id) => makeQuery(Promise.resolve(col.find((d) => String(d._id) === String(id)) || null), true);
        Model.countDocuments = async (f = {}) => col.filter((d) => matches(d, f)).length;
        Model.exists = async (f = {}) => {
            const found = col.find((d) => matches(d, f));
            return found ? { _id: found._id } : null;
        };
        Model.distinct = async (field, f = {}) => [
            ...new Set(col.filter((d) => matches(d, f)).map((d) => d[field]).filter(Boolean)),
        ];
        Model.findOneAndUpdate = async (f, upd, opts = {}) => {
            // Support $ne on array field (webhookEvents)
            const matched = col.find((d) => {
                for (const [k, v] of Object.entries(f)) {
                    if (k === "webhookEvents" && v && "$ne" in v) {
                        if ((d.webhookEvents || []).includes(v.$ne)) return false;
                    } else if (!matches(d, { [k]: v })) {
                        return false;
                    }
                }
                return true;
            });
            if (!matched) {
                if (opts.upsert) {
                    const insertData = {
                        ...(f._id ? { _id: f._id } : {}),
                        ...(upd.$setOnInsert || {}),
                        ...(upd.$set || {}),
                    };
                    if (upd.$inc) {
                        for (const [k, v] of Object.entries(upd.$inc)) {
                            insertData[k] = Number(insertData[k] || 0) + v;
                        }
                    }
                    return Model.create(insertData);
                }
                return null;
            }
            if (upd.$set) Object.assign(matched, clone(upd.$set));
            if (upd.$inc) {
                for (const [k, v] of Object.entries(upd.$inc)) {
                    matched[k] = Number(matched[k] || 0) + v;
                }
            }
            if (upd.$addToSet) {
                for (const [k, v] of Object.entries(upd.$addToSet)) {
                    matched[k] = matched[k] || [];
                    if (!matched[k].includes(v)) matched[k].push(v);
                }
            }
            matched.updatedAt = new Date();
            return matched;
        };
        Model.updateMany = async (f, upd) => {
            let modified = 0;
            for (const d of col) {
                if (matches(d, f)) {
                    if (upd.$set) Object.assign(d, clone(upd.$set));
                    d.updatedAt = new Date();
                    modified += 1;
                }
            }
            return { modifiedCount: modified };
        };
        Model.findByIdAndUpdate = async (id, upd, opts) =>
            Model.findOneAndUpdate({ _id: id }, upd, opts);
        Model.deleteOne = async (f) => {
            const idx = col.findIndex((d) => matches(d, f));
            if (idx < 0) return { deletedCount: 0 };
            col.splice(idx, 1);
            return { deletedCount: 1 };
        };
        Model.deleteMany = async (f = {}) => {
            let deleted = 0;
            for (let i = col.length - 1; i >= 0; i -= 1) {
                if (matches(col[i], f)) {
                    col.splice(i, 1);
                    deleted += 1;
                }
            }
            return { deletedCount: deleted };
        };
    };

    bindModel(User, store.users, () => ({
        status: "active",
        canUseInbox: true,
        inboxStorageLimitMb: 2048,
        refreshTokenHashes: [],
    }));
    bindModel(StoreConfig, store.stores, () => ({
        published: false,
        status: "active",
        plan: "starter",
        templateId: "default",
        storeName: "My Storefront",
    }));
    bindModel(Template, store.templates, () => ({
        currency: "INR",
        isPublished: true,
        isActive: true,
        version: "1.0.0",
    }));
    bindModel(Payment, store.payments, () => ({
        provider: "razorpay",
        currency: "INR",
        status: "created",
        webhookEvents: [],
    }));
    bindModel(TemplatePurchase, store.purchases, () => ({
        currency: "INR",
        status: "pending",
    }));
    bindModel(Subscription, store.subscriptions, () => ({
        currency: "INR",
        status: "active",
    }));
    bindModel(Invoice, store.invoices, () => ({
        currency: "INR",
        status: "paid",
    }));
    bindModel(PlanConfig, store.planConfigs);
    bindModel(StoreDomain, store.domains, () => ({
        status: "pending",
        isVerified: false,
        isRoutingReady: false,
        isPrimary: false,
    }));
    bindModel(Notification, store.notifications, () => ({
        readAt: null,
        deletedByRecipientAt: null,
        deletedBySenderAt: null,
        purgedByRecipientAt: null,
        purgedBySenderAt: null,
        sizeBytes: 0,
        metadata: {},
    }));
    bindModel(StoreCustomer, store.storeCustomers, () => ({
        phone: "",
        status: "active",
        refreshTokenHashes: [],
        lastLoginAt: null,
        metadata: {},
    }));
    bindModel(StoreMember, store.storeMembers, () => ({
        role: "employee",
        permissions: [],
        customPermissionsConfigured: false,
        status: "active",
    }));
    bindModel(ActivityLog, store.activityLogs);
    Counter.findOneAndUpdate = async (f, upd, opts = {}) => {
        let c = store.counters.find((x) => String(x._id) === String(f._id));
        if (!c && opts.upsert) {
            c = { _id: f._id, seq: 0 };
            store.counters.push(c);
        }
        if (!c) return null;
        if (upd.$inc) {
            for (const [k, v] of Object.entries(upd.$inc)) {
                c[k] = Number(c[k] || 0) + v;
            }
        }
        return c;
    };

    return store;
}

const results = [];
let passed = 0;
async function test(name, fn) {
    try {
        await fn();
        passed += 1;
        results.push(`  ok   ${name}`);
    } catch (err) {
        results.push(`  FAIL ${name}\n       ${err.stack || err.message}`);
        process.exitCode = 1;
    }
}

(async () => {
    const db = installPhase1InMemoryDb();

    let orderCounter = 0;
    const createdOrders = [];
    setRazorpayClient({
        orders: {
            create: async (opts) => {
                orderCounter += 1;
                const order = {
                    id: `order_rzp_test_${orderCounter}`,
                    amount: opts.amount,
                    currency: opts.currency,
                    receipt: opts.receipt,
                    notes: opts.notes,
                    status: "created",
                };
                createdOrders.push(order);
                return order;
            },
        },
    });

    // 1. Plan pricing configuration
    await test("plans config uses INR paise and rejects invalid plans/cycles", () => {
        const catalog = getPlansCatalog();
        assert.equal(catalog.starter.monthlyPricePaise, 0);
        assert.equal(catalog.pro.monthlyPricePaise, 49900);
        assert.equal(catalog.pro.yearlyPricePaise, 478800);
        assert.equal(catalog.business_growth.monthlyPricePaise, 149900);
        assert.equal(catalog.business_growth.yearlyPricePaise, 1438800);

        const proYearly = getPlanPricing("pro", "yearly");
        assert.equal(proYearly.pricePaise, 478800);
        assert.equal(proYearly.durationDays, 365);

        assert.throws(() => getPlanPricing("invalid", "monthly"), /Invalid subscription plan/);
        assert.throws(() => getPlanPricing("pro", "weekly"), /Billing cycle/);
    });

    // 2. Mongoose model validation
    await test("Phase 1 Mongoose schemas validate required fields and reject negative prices", async () => {
        const badTemplate = new Template({ name: "Bad", slug: "bad", category: "Test", price: -100 });
        await assert.rejects(() => badTemplate.validate());

        const badPayment = new Payment({ userId: oid(), orderId: "ord_1", amount: -1 });
        await assert.rejects(() => badPayment.validate());

        const badSub = new Subscription({ userId: oid(), storeId: oid(), plan: "enterprise", amount: 0 });
        await assert.rejects(() => badSub.validate());
    });

    // 3. Zero-store signup & GET /api/config behavior
    let userAId;
    let userBId;
    await test("signup starts user with zero stores and GET /config does not auto-create a store", async () => {
        const rSignup = mockRes();
        await authController.signupUser(
            { body: { name: "Bikas", username: "bikas_1", email: "bikas@example.com", password: "secret123" } },
            rSignup
        );
        assert.equal(rSignup.code, 201);
        assert.equal(db.stores.length, 0);
        userAId = String(rSignup.body.user.id);

        const rSignupB = mockRes();
        await authController.signupUser(
            { body: { name: "Riya", username: "riya_1", email: "riya@example.com", password: "secret123" } },
            rSignupB
        );
        assert.equal(rSignupB.code, 201);
        userBId = String(rSignupB.body.user.id);

        const rAll = mockRes();
        await configController.getAllStores({ user: { id: userAId }, query: {} }, rAll);
        assert.equal(rAll.code, 200);
        assert.equal(rAll.body.count, 0);
        assert.deepEqual(rAll.body.data, []);
        assert.equal(db.stores.length, 0);

        const rCfg = mockRes();
        await configController.getConfig({ user: { id: userAId }, query: {} }, rCfg);
        assert.equal(rCfg.code, 200);
        assert.equal(rCfg.body.data, null);
        assert.equal(db.stores.length, 0);
    });

    // 4. Template seed & marketplace APIs
    await test("seedDefaultTemplates prunes retired templates and idempotently seeds only Business Pro", async () => {
        await Template.create({
            name: "Electronics Store",
            slug: "electronics-store",
            category: "Electronics",
            price: 99900,
            isFree: false,
        });
        await Template.create({
            name: "Modern Store",
            slug: "modern-store",
            category: "E-Commerce",
            price: 0,
            isFree: true,
        });

        await seedDefaultTemplates();
        await seedDefaultTemplates();
        assert.equal(DEFAULT_TEMPLATES.length, 1);
        assert.equal(db.templates.length, 1);

        const bizPro = db.templates[0];
        assert.equal(bizPro.slug, "business-pro");
        assert.equal(bizPro.price, 0);
        assert.equal(bizPro.isFree, true);

        const { sanitizePages } = require("../utils/sanitize");
        const pages = bizPro.templateConfig?.pages || [];
        assert.ok(pages.length >= 4, "business-pro should define at least 4 pages");
        const sanitized = sanitizePages(pages);
        assert.ok(sanitized && sanitized.length === pages.length, "business-pro pages must survive sanitization");
        const home = pages.find((p) => p.isHomePage);
        assert.ok(home && home.slug === "/", 'business-pro must have "/" home page');
        const pageSlugs = new Set(pages.map((p) => p.slug));
        for (const link of bizPro.templateConfig?.navbar?.navLinks || []) {
            if (String(link.href || "").startsWith("/")) {
                assert.ok(pageSlugs.has(link.href), `business-pro navLink ${link.href} must match a template page`);
            }
        }

        // Existing v1 single-page DB records upgrade automatically without clobbering admin price
        await Template.findOneAndUpdate(
            { slug: "business-pro" },
            {
                $set: {
                    price: 29900,
                    isFree: false,
                    version: "1.0.0",
                    "templateConfig.pages": [pages[0]],
                },
            }
        );
        await seedDefaultTemplates();
        const upgraded = await Template.findOne({ slug: "business-pro" });
        assert.equal(upgraded.templateConfig.pages.length, pages.length);
        assert.equal(upgraded.price, 29900);
        await Template.findOneAndUpdate({ slug: "business-pro" }, { $set: { price: 0, isFree: true } });

        // Insert test-only marketplace catalog fixtures for paid/free checkout & plan override tests
        const baseCfg = bizPro.templateConfig;
        await Template.create({
            name: "Modern Store",
            slug: "modern-store",
            category: "E-Commerce",
            description: "Test free e-commerce fixture",
            price: 0,
            isFree: true,
            isPublished: true,
            isActive: true,
            templateConfig: baseCfg,
        });
        await Template.create({
            name: "Portfolio Minimal",
            slug: "portfolio-minimal",
            category: "Portfolio",
            description: "Test free portfolio fixture",
            price: 0,
            isFree: true,
            isPublished: true,
            isActive: true,
            templateConfig: baseCfg,
        });
        await Template.create({
            name: "Fashion Store",
            slug: "fashion-store",
            category: "Fashion",
            description: "Test paid fashion fixture",
            price: 49900,
            isFree: false,
            isPublished: true,
            isActive: true,
            templateConfig: { ...baseCfg, theme: { ...baseCfg.theme, brand: "rose" } },
        });
        await Template.create({
            name: "Electronics Store",
            slug: "electronics-store",
            category: "Electronics",
            description: "Test paid electronics fixture",
            price: 99900,
            isFree: false,
            isPublished: true,
            isActive: true,
            templateConfig: baseCfg,
        });
        await Template.create({
            name: "Restaurant Pro",
            slug: "restaurant-pro",
            category: "Restaurant",
            description: "Test paid restaurant fixture",
            price: 69900,
            isFree: false,
            isPublished: true,
            isActive: true,
            templateConfig: baseCfg,
        });
    });

    await test("template marketplace filtering, details and read-only preview work without touching stores", async () => {
        const rPaid = mockRes();
        await templateController.listTemplates({ query: { pricing: "paid", sort: "price_desc" } }, rPaid);
        assert.equal(rPaid.code, 200);
        assert.equal(rPaid.body.data.length, 3);
        assert.equal(rPaid.body.data[0].slug, "electronics-store");
        assert.equal(rPaid.body.data[0].templateConfig, undefined);

        const rPreview = mockRes();
        await templateController.getTemplatePreview({ params: { identifier: "fashion-store" } }, rPreview);
        assert.equal(rPreview.code, 200);
        assert.equal(rPreview.body.data.slug, "fashion-store");
        assert.equal(rPreview.body.data.templateConfig.theme.brand, "rose");
        assert.equal(db.stores.length, 0);
    });

    // 5. Server-side price enforcement (cannot spoof free activation for paid template/plan)
    await test("activateFreeTemplate rejects paid templates or paid plans even if client passes price:0", async () => {
        const r1 = mockRes();
        await purchaseController.activateFreeTemplate(
            {
                user: { id: userAId },
                body: { templateId: "fashion-store", plan: "starter", price: 0, isFree: true },
            },
            r1
        );
        assert.equal(r1.code, 402);

        const r2 = mockRes();
        await purchaseController.activateFreeTemplate(
            {
                user: { id: userAId },
                body: { templateId: "modern-store", plan: "pro", billingCycle: "monthly" },
            },
            r2
        );
        assert.equal(r2.code, 402);
        assert.equal(db.stores.length, 0);
    });

    // 6. Free template activation & snapshot isolation
    await test("activateFreeTemplate creates store snapshot, purchase and starter subscription", async () => {
        const r = mockRes();
        await purchaseController.activateFreeTemplate(
            {
                user: { id: userAId },
                body: { templateId: "modern-store", plan: "starter", storeName: "Bikas Mart" },
            },
            r
        );
        assert.equal(r.code, 201);
        assert.equal(r.body.data.store.storeName, "Bikas Mart");
        assert.equal(r.body.data.store.templateId, "modern-store");
        assert.equal(r.body.data.store.plan, "starter");
        assert.equal(r.body.data.purchase.status, "completed");
        assert.equal(r.body.data.purchase.amount, 0);
        assert.equal(r.body.data.subscription.plan, "starter");
        assert.ok(Array.isArray(r.body.data.store.pages) && r.body.data.store.pages.length >= 4);

        // Mutating source template must NOT affect already-activated store
        const sourceTpl = db.templates.find((t) => t.slug === "modern-store");
        sourceTpl.templateConfig.hero.title = "Mutated Catalog Title";
        assert.notEqual(db.stores[0].hero.title, "Mutated Catalog Title");
    });

    // 7. Paid checkout, Razorpay signature verification, cross-user guard, and idempotency
    let paidOrderId;
    await test("initiateCheckout computes server total (template + plan) and verify activates idempotently", async () => {
        // Tampered amount/price in body must be ignored; Fashion (49900) + Pro Monthly (49900) = 99800
        const rOrder = mockRes();
        await purchaseController.initiateCheckout(
            {
                user: { id: userAId },
                body: {
                    templateId: "fashion-store",
                    plan: "pro",
                    billingCycle: "monthly",
                    storeName: "Maison Bikas",
                    amount: 100,
                    price: 0,
                },
            },
            rOrder
        );
        assert.equal(rOrder.code, 200);
        assert.equal(rOrder.body.data.requiresPayment, true);
        assert.equal(rOrder.body.data.amount, 99800);
        assert.equal(rOrder.body.data.keyId, "rzp_test_tandavv_123");
        assert.equal(JSON.stringify(rOrder.body).includes("rzp_secret_tandavv_456"), false);
        paidOrderId = rOrder.body.data.orderId;

        // Cross-user verification blocked
        const rWrongUser = mockRes();
        const sigForOrder = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${paidOrderId}|pay_rzp_1`)
            .digest("hex");

        await purchaseController.verifyPurchasePayment(
            {
                user: { id: userBId },
                body: {
                    razorpay_order_id: paidOrderId,
                    razorpay_payment_id: "pay_rzp_1",
                    razorpay_signature: sigForOrder,
                },
            },
            rWrongUser
        );
        assert.equal(rWrongUser.code, 403);

        // Invalid signature rejected
        const rBadSig = mockRes();
        await purchaseController.verifyPurchasePayment(
            {
                user: { id: userAId },
                body: {
                    razorpay_order_id: paidOrderId,
                    razorpay_payment_id: "pay_rzp_1",
                    razorpay_signature: "0".repeat(64),
                },
            },
            rBadSig
        );
        assert.equal(rBadSig.code, 400);

        // Valid verification activates purchase, subscription, and new store
        const rVerify = mockRes();
        await purchaseController.verifyPurchasePayment(
            {
                user: { id: userAId },
                body: {
                    razorpay_order_id: paidOrderId,
                    razorpay_payment_id: "pay_rzp_1",
                    razorpay_signature: sigForOrder,
                },
            },
            rVerify
        );
        assert.equal(rVerify.code, 200);
        assert.equal(rVerify.body.data.alreadyActivated, false);
        assert.equal(rVerify.body.data.store.templateId, "fashion-store");
        assert.equal(rVerify.body.data.store.plan, "pro");
        assert.equal(rVerify.body.data.subscription.plan, "pro");
        assert.equal(rVerify.body.data.subscription.amount, 49900);

        const storeCountBefore = db.stores.length;
        const purchaseCountBefore = db.purchases.length;
        const subCountBefore = db.subscriptions.length;

        // Duplicate verification call must be idempotent
        const rRepeat = mockRes();
        await purchaseController.verifyPurchasePayment(
            {
                user: { id: userAId },
                body: {
                    razorpay_order_id: paidOrderId,
                    razorpay_payment_id: "pay_rzp_1",
                    razorpay_signature: sigForOrder,
                },
            },
            rRepeat
        );
        assert.equal(rRepeat.code, 200);
        assert.equal(rRepeat.body.data.alreadyActivated, true);
        assert.equal(db.stores.length, storeCountBefore);
        assert.equal(db.purchases.length, purchaseCountBefore);
        assert.equal(db.subscriptions.length, subCountBefore);
    });

    // 8. Razorpay Webhook verification against raw body + idempotent activation over HTTP
    await test("POST /api/payments/webhook/razorpay verifies raw body HMAC and activates idempotently", async () => {
        // User B starts checkout for Electronics (99900) + Business Growth Yearly (1438800) = 1538700
        const rCheckout = mockRes();
        await purchaseController.initiateCheckout(
            {
                user: { id: userBId },
                body: {
                    templateId: "electronics-store",
                    plan: "business_growth",
                    billingCycle: "yearly",
                    storeName: "Riya Tech",
                },
            },
            rCheckout
        );
        assert.equal(rCheckout.code, 200);
        assert.equal(rCheckout.body.data.amount, 1538700);
        const webhookOrderId = rCheckout.body.data.orderId;

        const server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        const { port } = server.address();

        try {
            const webhookPayload = JSON.stringify({
                event: "payment.captured",
                payload: {
                    payment: {
                        entity: {
                            id: "pay_webhook_99",
                            order_id: webhookOrderId,
                            amount: 1538700,
                            currency: "INR",
                            status: "captured",
                        },
                    },
                },
            });

            // Reject invalid webhook signature
            const badResp = await fetch(`http://127.0.0.1:${port}/api/payments/webhook/razorpay`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-razorpay-signature": "f".repeat(64),
                },
                body: webhookPayload,
            });
            assert.equal(badResp.status, 400);

            const validWebhookSig = crypto
                .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
                .update(Buffer.from(webhookPayload, "utf8"))
                .digest("hex");

            assert.equal(
                verifyWebhookSignature({ rawBody: Buffer.from(webhookPayload, "utf8"), signature: validWebhookSig }),
                true
            );
            assert.equal(
                verifyPaymentSignature({ orderId: "o", paymentId: "p", signature: "bad" }),
                false
            );

            // First webhook delivery activates store + subscription
            const okResp = await fetch(`http://127.0.0.1:${port}/api/payments/webhook/razorpay`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-razorpay-signature": validWebhookSig,
                },
                body: webhookPayload,
            });
            assert.equal(okResp.status, 200);
            const okJson = await okResp.json();
            assert.equal(okJson.captured, true);
            assert.equal(okJson.duplicate, false);

            const riyaStore = db.stores.find((s) => String(s.userId) === userBId);
            assert.ok(riyaStore);
            assert.equal(riyaStore.templateId, "electronics-store");
            assert.equal(riyaStore.plan, "business_growth");

            const storeCount = db.stores.length;

            // Duplicate webhook delivery must not create a second store
            const dupResp = await fetch(`http://127.0.0.1:${port}/api/payments/webhook/razorpay`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-razorpay-signature": validWebhookSig,
                },
                body: webhookPayload,
            });
            assert.equal(dupResp.status, 200);
            const dupJson = await dupResp.json();
            assert.equal(dupJson.duplicate, true);
            assert.equal(db.stores.length, storeCount);
        } finally {
            await new Promise((resolve) => server.close(resolve));
        }
    });

    // 9. Purchase history filters, search, pagination & cross-user details guard
    await test("GET /api/purchases filters by status and search, and isolates purchase details per user", async () => {
        const rAll = mockRes();
        await purchaseController.getUserPurchases(
            { user: { id: userAId }, query: { status: "completed", search: "fashion", page: "1", limit: "5" } },
            rAll
        );
        assert.equal(rAll.code, 200);
        assert.equal(rAll.body.data.length, 1);
        assert.equal(rAll.body.data[0].templateSlug, "fashion-store");
        assert.equal(rAll.body.pagination.total, 1);

        const userAPurchaseId = String(rAll.body.data[0]._id);

        const rBadStatus = mockRes();
        await purchaseController.getUserPurchases(
            { user: { id: userAId }, query: { status: "invalid_status" } },
            rBadStatus
        );
        assert.equal(rBadStatus.code, 400);

        const rOtherDetails = mockRes();
        await purchaseController.getPurchaseDetails(
            { user: { id: userBId }, params: { purchaseId: userAPurchaseId } },
            rOtherDetails
        );
        assert.equal(rOtherDetails.code, 404);

        const rOwnDetails = mockRes();
        await purchaseController.getPurchaseDetails(
            { user: { id: userAId }, params: { purchaseId: userAPurchaseId } },
            rOwnDetails
        );
        assert.equal(rOwnDetails.code, 200);
        assert.equal(rOwnDetails.body.data.templateSlug, "fashion-store");
    });

    // 10. Direct Standard Checkout create-order / verify-payment validation & Razorpay error handling
    await test("createPaymentOrder & verifyPayment enforce >=100 paise, map 401/500 errors, and verify HMAC signatures", async () => {
        const jwt = require("jsonwebtoken");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-jwt-secret";

        // Minimum 100 paise validation
        const rTooSmall = mockRes();
        await paymentController.createPaymentOrder(
            { user: { id: userAId }, body: { amount: 99, currency: "INR", receipt: "rcpt_small" } },
            rTooSmall
        );
        assert.equal(rTooSmall.code, 400);

        // Auth failure (401) and API error (500) mapping
        const mockSuccessClient = {
            orders: {
                create: async (opts) => {
                    orderCounter += 1;
                    return {
                        id: `order_rzp_test_${orderCounter}`,
                        amount: opts.amount,
                        currency: opts.currency,
                        receipt: opts.receipt,
                        status: "created",
                    };
                },
            },
        };

        try {
            setRazorpayClient({
                orders: {
                    create: async () => {
                        const err = new Error("Auth failed");
                        err.statusCode = 401;
                        err.error = { description: "Authentication failed" };
                        throw err;
                    },
                },
            });
            const rAuthFail = mockRes();
            await paymentController.createPaymentOrder(
                { user: { id: userAId }, body: { amount: 50000, currency: "INR" } },
                rAuthFail
            );
            assert.equal(rAuthFail.code, 401);

            setRazorpayClient({
                orders: {
                    create: async () => {
                        const err = new Error("Razorpay gateway unavailable");
                        err.statusCode = 502;
                        throw err;
                    },
                },
            });
            const rApiFail = mockRes();
            await paymentController.createPaymentOrder(
                { user: { id: userAId }, body: { amount: 50000, currency: "INR" } },
                rApiFail
            );
            assert.equal(rApiFail.code, 500);
        } finally {
            setRazorpayClient(mockSuccessClient);
        }

        // End-to-end HTTP check against POST /api/create-order & POST /api/verify-payment
        const server = app.listen(0);
        const { port } = server.address();
        const token = jwt.sign({ id: userAId }, process.env.JWT_SECRET);
        try {
            const createResp = await fetch(`http://127.0.0.1:${port}/api/create-order`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${token}`,
                },
                body: JSON.stringify({ amount: 50000, currency: "INR", receipt: "rcpt_http_1" }),
            });
            assert.equal(createResp.status, 200);
            const createJson = await createResp.json();
            assert.ok(createJson.order_id);
            assert.equal(createJson.amount, 50000);
            assert.equal(createJson.currency, "INR");

            // Missing fields -> 400
            const missingResp = await fetch(`http://127.0.0.1:${port}/api/verify-payment`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${token}`,
                },
                body: JSON.stringify({ razorpay_order_id: createJson.order_id }),
            });
            assert.equal(missingResp.status, 400);

            // Signature mismatch -> 400 and payment remains "created"
            const badSigResp = await fetch(`http://127.0.0.1:${port}/api/verify-payment`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${token}`,
                },
                body: JSON.stringify({
                    razorpay_order_id: createJson.order_id,
                    razorpay_payment_id: "pay_direct_1",
                    razorpay_signature: "f".repeat(64),
                }),
            });
            assert.equal(badSigResp.status, 400);
            const uncaptured = db.payments.find((p) => p.orderId === createJson.order_id);
            assert.equal(uncaptured.status, "created");

            // Valid HMAC-SHA256 signature -> 200 and payment marked "captured"
            const validSig = crypto
                .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
                .update(`${createJson.order_id}|pay_direct_1`)
                .digest("hex");

            const okSigResp = await fetch(`http://127.0.0.1:${port}/api/verify-payment`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${token}`,
                },
                body: JSON.stringify({
                    razorpay_order_id: createJson.order_id,
                    razorpay_payment_id: "pay_direct_1",
                    razorpay_signature: validSig,
                }),
            });
            assert.equal(okSigResp.status, 200);
            const okSigJson = await okSigResp.json();
            assert.equal(okSigJson.success, true);
            const captured = db.payments.find((p) => p.orderId === createJson.order_id);
            assert.equal(captured.status, "captured");
        } finally {
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    // 11. Free template 1-per-user limit & Primary website default/switching
    await test("enforces 1 free template limit per user, defaults first store as primary, and allows switching primary", async () => {
        // userA already activated modern-store for free in check #6 and purchased fashion-store + pro in check #7
        const rSecondFree = mockRes();
        await purchaseController.activateFreeTemplate(
            {
                user: { id: userAId },
                body: { templateId: "portfolio-minimal", plan: "starter", storeName: "Second Free" },
            },
            rSecondFree
        );
        assert.equal(rSecondFree.code, 403);
        assert.equal(rSecondFree.body.code, "FREE_TEMPLATE_LIMIT_REACHED");

        const rSecondFreeCheckout = mockRes();
        await purchaseController.initiateCheckout(
            {
                user: { id: userAId },
                body: { templateId: "portfolio-minimal", plan: "starter", storeName: "Second Free" },
            },
            rSecondFreeCheckout
        );
        assert.equal(rSecondFreeCheckout.code, 403);

        // Selecting a free template WITH a paid plan (Pro Storefront) still succeeds
        const rPaidWithPro = mockRes();
        await purchaseController.initiateCheckout(
            {
                user: { id: userAId },
                body: { templateId: "portfolio-minimal", plan: "pro", billingCycle: "monthly", storeName: "Pro Portfolio" },
            },
            rPaidWithPro
        );
        assert.equal(rPaidWithPro.code, 200);
        assert.equal(rPaidWithPro.body.data.requiresPayment, true);
        assert.equal(rPaidWithPro.body.data.amount, 49900);

        // Verify userA stores: first store is default primary, and primary can be switched to the second store
        const rAllBefore = mockRes();
        await configController.getAllStores({ user: { id: userAId }, query: {} }, rAllBefore);
        assert.equal(rAllBefore.code, 200);
        assert.ok(rAllBefore.body.data.length >= 2);
        const firstStore = rAllBefore.body.data.find((s) => s.storeName === "Bikas Mart");
        const secondStore = rAllBefore.body.data.find((s) => s.storeName === "Maison Bikas");
        assert.equal(firstStore.isPrimary, true);
        assert.equal(secondStore.isPrimary, false);

        const rSwitch = mockRes();
        await configController.setPrimaryStore(
            { user: { id: userAId }, params: { id: String(secondStore._id) } },
            rSwitch
        );
        assert.equal(rSwitch.code, 200);
        assert.equal(rSwitch.body.data.isPrimary, true);

        const rCfg = mockRes();
        await configController.getConfig({ user: { id: userAId }, query: {} }, rCfg);
        assert.equal(rCfg.code, 200);
        assert.equal(String(rCfg.body.data._id), String(secondStore._id));
        assert.equal(rCfg.body.data.isPrimary, true);
    });

    // 12. Super Admin full permissions & Sub-Admin RBAC on Templates, Subscriptions, and Payments
    await test("Super Admin has full access and Sub-Admin permissions govern /api/admin/templates, subscriptions, and payments", async () => {
        const jwt = require("jsonwebtoken");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-admin-rbac-secret";

        const superAdmin = await User.create({
            name: "Super Admin",
            username: "super_admin_1",
            email: "superadmin@example.com",
            role: "superadmin",
            status: "active",
            permissions: [],
        });

        const viewOnlySubAdmin = await User.create({
            name: "Viewer Sub",
            username: "viewer_sub_1",
            email: "viewsub@example.com",
            role: "subadmin",
            status: "active",
            permissions: ["View Templates", "View Subscriptions", "View Payments"],
        });

        const noPermSubAdmin = await User.create({
            name: "No Perm Sub",
            username: "noperm_sub_1",
            email: "noperm@example.com",
            role: "subadmin",
            status: "active",
            permissions: ["View Users"],
        });

        const superToken = jwt.sign({ id: String(superAdmin._id) }, process.env.JWT_SECRET);
        const viewToken = jwt.sign({ id: String(viewOnlySubAdmin._id) }, process.env.JWT_SECRET);
        const noPermToken = jwt.sign({ id: String(noPermSubAdmin._id) }, process.env.JWT_SECRET);

        const server = app.listen(0);
        const { port } = server.address();
        const base = `http://127.0.0.1:${port}/api/admin`;

        try {
            // Sub-Admin without View permissions is blocked (403)
            for (const path of ["/templates", "/subscriptions", "/payments"]) {
                const blocked = await fetch(`${base}${path}`, {
                    headers: { Cookie: `token=${noPermToken}` },
                });
                assert.equal(blocked.status, 403);
            }

            // View-only Sub-Admin can view all three (200)
            for (const path of ["/templates", "/subscriptions", "/payments"]) {
                const ok = await fetch(`${base}${path}`, {
                    headers: { Cookie: `token=${viewToken}` },
                });
                assert.equal(ok.status, 200);
            }

            // View-only Sub-Admin cannot mutate without Create/Manage permissions (403)
            const deniedCreate = await fetch(`${base}/templates`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${viewToken}`,
                },
                body: JSON.stringify({ name: "SubBlocked", category: "Test", price: 0 }),
            });
            assert.equal(deniedCreate.status, 403);

            // Super Admin (with empty permissions array) has ALL permissions: create, edit, delete templates; view/manage subscriptions & payments
            const createdTpl = await fetch(`${base}/templates`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${superToken}`,
                },
                body: JSON.stringify({
                    name: "Admin Test Template",
                    category: "Corporate",
                    price: 29900,
                    isFree: false,
                }),
            });
            assert.equal(createdTpl.status, 201);
            const createdTplJson = await createdTpl.json();
            const tplId = createdTplJson.data._id;

            const updatedTpl = await fetch(`${base}/templates/${tplId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${superToken}`,
                },
                body: JSON.stringify({ name: "Admin Updated Template" }),
            });
            assert.equal(updatedTpl.status, 200);

            const deletedTpl = await fetch(`${base}/templates/${tplId}`, {
                method: "DELETE",
                headers: { Cookie: `token=${superToken}` },
            });
            assert.equal(deletedTpl.status, 200);

            const superSubs = await fetch(`${base}/subscriptions`, {
                headers: { Cookie: `token=${superToken}` },
            });
            assert.equal(superSubs.status, 200);
            const subsJson = await superSubs.json();
            const paidSub = subsJson.data.find((s) => s.plan !== "starter");
            assert.ok(paidSub);

            const deniedSubManage = await fetch(
                `${base}/subscriptions/${paidSub._id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: `token=${viewToken}`,
                    },
                    body: JSON.stringify({ action: "extend", extendDays: 10 }),
                }
            );
            assert.equal(deniedSubManage.status, 403);

            const superSubManage = await fetch(
                `${base}/subscriptions/${paidSub._id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: `token=${superToken}`,
                    },
                    body: JSON.stringify({ action: "extend", extendDays: 10 }),
                }
            );
            assert.equal(superSubManage.status, 200);

            const superPayments = await fetch(`${base}/payments`, {
                headers: { Cookie: `token=${superToken}` },
            });
            assert.equal(superPayments.status, 200);
            const payJson = await superPayments.json();
            const capturedPay = payJson.data.find((p) => p.status === "captured");
            assert.ok(capturedPay);

            const deniedRefund = await fetch(
                `${base}/payments/${capturedPay._id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: `token=${viewToken}`,
                    },
                    body: JSON.stringify({ status: "refunded" }),
                }
            );
            assert.equal(deniedRefund.status, 403);

            const superRefund = await fetch(
                `${base}/payments/${capturedPay._id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: `token=${superToken}`,
                    },
                    body: JSON.stringify({ status: "refunded" }),
                }
            );
            assert.equal(superRefund.status, 200);
        } finally {
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    await test("13. Super Admin and permitted Sub-Admin modify plan prices, expiry, license, storefront, GST, SEO, and domains", async () => {
        resetPlanOverrides();

        const jwt = require("jsonwebtoken");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";

        const superAdmin = await User.create({
            name: "Plan Super Admin",
            username: "plan_super_admin",
            email: "plansuper@example.com",
            role: "superadmin",
            status: "active",
            permissions: [],
        });

        const viewOnlySubAdmin = await User.create({
            name: "Plan View Sub Admin",
            username: "plan_view_sub",
            email: "planview@example.com",
            role: "subadmin",
            status: "active",
            permissions: ["View Templates", "Edit Templates"],
        });

        const permittedPlanSubAdmin = await User.create({
            name: "Plan Manager Sub Admin",
            username: "plan_mgr_sub",
            email: "planmgr@example.com",
            role: "subadmin",
            status: "active",
            permissions: ["View Templates", "Manage Template Plans"],
        });

        const superToken = jwt.sign({ id: String(superAdmin._id) }, process.env.JWT_SECRET);
        const unpermittedSubToken = jwt.sign({ id: String(viewOnlySubAdmin._id) }, process.env.JWT_SECRET);
        const permittedSubToken = jwt.sign({ id: String(permittedPlanSubAdmin._id) }, process.env.JWT_SECRET);

        const server = app.listen(0);
        const { port } = server.address();
        const adminBase = `http://127.0.0.1:${port}/api/admin`;
        const publicBase = `http://127.0.0.1:${port}/api/templates`;

        try {
            // View-capable Sub-Admin can view plan configs
            const subGetPlans = await fetch(`${adminBase}/templates/plans`, {
                headers: { Cookie: `token=${unpermittedSubToken}` },
            });
            assert.equal(subGetPlans.status, 200);
            const subGetJson = await subGetPlans.json();
            assert.equal(subGetJson.data.length, 3);

            // Sub-Admin without "Manage Template Plans" cannot modify plan settings
            const subPutPlan = await fetch(`${adminBase}/templates/plans/pro`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${unpermittedSubToken}`,
                },
                body: JSON.stringify({
                    monthlyPricePaise: 59900,
                    yearlyPricePaise: 599900,
                    monthlyDurationDays: 45,
                    yearlyDurationDays: 400,
                }),
            });
            assert.equal(subPutPlan.status, 403);

            // Super Admin updates Starter: custom price/expiry, unlimited free templates, paid license, custom domain/subdomain, SEO disabled, 2 stores
            const updateStarter = await fetch(`${adminBase}/templates/plans/starter`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${superToken}`,
                },
                body: JSON.stringify({
                    monthlyPricePaise: 9900,
                    yearlyPricePaise: 99900,
                    monthlyDurationDays: 14,
                    yearlyDurationDays: 180,
                    allowPaidTemplates: true,
                    templateLicenseType: "single_site",
                    maxFreeTemplates: 2,
                    maxStores: 2,
                    maxProducts: 25,
                    gstRatePercent: 5,
                    gstMode: "inclusive",
                    allowSeo: false,
                    seoLevel: "none",
                    allowSubdomain: true,
                    allowCustomDomain: false,
                }),
            });
            assert.equal(updateStarter.status, 200);
            const starterJson = await updateStarter.json();
            assert.equal(starterJson.data.monthlyPricePaise, 9900);
            assert.equal(starterJson.data.monthlyDurationDays, 14);
            assert.equal(starterJson.data.allowPaidTemplates, true);
            assert.equal(starterJson.data.maxFreeTemplates, 2);
            assert.equal(starterJson.data.maxStores, 2);
            assert.equal(starterJson.data.maxProducts, 25);
            assert.equal(starterJson.data.gstRatePercent, 5);
            assert.equal(starterJson.data.allowSeo, false);
            assert.equal(starterJson.data.seoLevel, "none");
            assert.equal(starterJson.data.allowSubdomain, true);

            // Permitted Sub-Admin ("Manage Template Plans") updates Pro: 18% exclusive GST + Custom Domain + Multi-Storefront
            const updatePro = await fetch(`${adminBase}/templates/plans/pro`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${permittedSubToken}`,
                },
                body: JSON.stringify({
                    monthlyPricePaise: 69900,
                    yearlyPricePaise: 649900,
                    monthlyDurationDays: 45,
                    yearlyDurationDays: 400,
                    allowPaidTemplates: true,
                    templateLicenseType: "multi_site",
                    maxFreeTemplates: null,
                    maxStores: 4,
                    maxProducts: null,
                    gstRatePercent: 18,
                    gstMode: "exclusive",
                    allowSeo: true,
                    seoLevel: "advanced",
                    allowSubdomain: true,
                    allowCustomDomain: true,
                }),
            });
            assert.equal(updatePro.status, 200);

            // Public plans endpoint reflects all updates
            const publicPlansRes = await fetch(`${publicBase}/plans`);
            assert.equal(publicPlansRes.status, 200);
            const publicPlansJson = await publicPlansRes.json();
            const livePro = publicPlansJson.data.find((p) => p.id === "pro");
            const liveStarter = publicPlansJson.data.find((p) => p.id === "starter");
            assert.equal(livePro.monthlyPricePaise, 69900);
            assert.equal(livePro.monthlyDurationDays, 45);
            assert.equal(livePro.maxStores, 4);
            assert.equal(livePro.gstRatePercent, 18);
            assert.equal(livePro.gstMode, "exclusive");
            assert.equal(livePro.allowCustomDomain, true);
            assert.equal(livePro.templateLicenseType, "multi_site");
            assert.equal(liveStarter.monthlyPricePaise, 9900);
            assert.equal(liveStarter.allowSeo, false);
            assert.equal(liveStarter.allowSubdomain, true);

            // Dynamic domain rules honor updated plan capabilities immediately
            assert.equal(
                domainService.validatePlanDomain(
                    { slug: "myshop", plan: "starter" },
                    "subdomain",
                    "myshop.tandavv.in"
                ),
                null
            );
            assert.equal(
                domainService.validatePlanDomain(
                    { slug: "myshop", plan: "pro" },
                    "custom",
                    "www.myshop.in"
                ),
                null
            );

            // Checkout summary computes 18% exclusive GST on Pro
            const proCheckout = await purchaseService.calculateCheckoutSummary(userAId, {
                templateId: "modern-store",
                plan: "pro",
                billingCycle: "monthly",
                storeName: "GST Pro Shop",
            });
            assert.equal(proCheckout.pricing.subtotalPaise, 69900);
            assert.equal(proCheckout.pricing.gstRatePercent, 18);
            assert.equal(proCheckout.pricing.gstMode, "exclusive");
            assert.equal(proCheckout.pricing.gstAmountPaise, Math.round(69900 * 0.18));
            assert.equal(
                proCheckout.pricing.totalAmountPaise,
                69900 + Math.round(69900 * 0.18)
            );

            // SEO enforcement blocks Starter SEO update when allowSeo is set to false
            const starterStore = db.stores.find((s) => s.plan === "starter");
            if (starterStore) {
                await assert.rejects(
                    () =>
                        configService.updateConfig(
                            String(starterStore.userId),
                            String(starterStore._id),
                            { seo: { title: "Blocked SEO Title" } }
                        ),
                    (err) => err.status === 403 && err.extra?.code === "SEO_NOT_INCLUDED"
                );
            }

            // Subscription lifecycle window uses dynamic updated expiry
            const startAt = new Date("2026-12-01T00:00:00.000Z");
            const starterWindow = subscriptionService.computeSubscriptionWindow({
                planId: "starter",
                billingCycle: "monthly",
                startDate: startAt,
            });
            assert.equal(starterWindow.isLifetime, false);
            assert.equal(
                starterWindow.expiryDate.toISOString(),
                "2026-12-15T00:00:00.000Z"
            );

            const proWindow = subscriptionService.computeSubscriptionWindow({
                planId: "pro",
                billingCycle: "monthly",
                startDate: startAt,
            });
            assert.equal(proWindow.isLifetime, false);
            assert.equal(
                Math.round((proWindow.expiryDate - startAt) / (24 * 60 * 60 * 1000)),
                45
            );
        } finally {
            resetPlanOverrides();
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    await test("14. Per-template plans (price, validity, license, storefront, GST, SEO, domain) apply only to edited template", async () => {
        resetPlanOverrides();

        const jwt = require("jsonwebtoken");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";

        const superAdmin = await User.findOne({ username: "plan_super_admin" });
        const unpermittedSub = await User.findOne({ username: "plan_view_sub" });
        const permittedSub = await User.findOne({ username: "plan_mgr_sub" });
        const modernTpl = db.templates.find((t) => t.slug === "modern-store");
        assert.ok(superAdmin && unpermittedSub && permittedSub && modernTpl);

        const superToken = jwt.sign({ id: String(superAdmin._id) }, process.env.JWT_SECRET);
        const unpermittedToken = jwt.sign({ id: String(unpermittedSub._id) }, process.env.JWT_SECRET);
        const permittedToken = jwt.sign({ id: String(permittedSub._id) }, process.env.JWT_SECRET);

        const server = app.listen(0);
        const { port } = server.address();
        const adminBase = `http://127.0.0.1:${port}/api/admin`;
        const publicBase = `http://127.0.0.1:${port}/api/templates`;

        try {
            // Unpermitted Sub-Admin ("Edit Templates" only) blocked from modifying per-template plans
            const blockedPlansPut = await fetch(`${adminBase}/templates/${modernTpl._id}/plans`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${unpermittedToken}`,
                },
                body: JSON.stringify({
                    planOverrides: {
                        pro: { monthlyPricePaise: 79900 },
                    },
                }),
            });
            assert.equal(blockedPlansPut.status, 403);

            const blockedInlinePut = await fetch(`${adminBase}/templates/${modernTpl._id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${unpermittedToken}`,
                },
                body: JSON.stringify({
                    name: modernTpl.name,
                    planOverrides: { pro: { monthlyPricePaise: 79900 } },
                }),
            });
            assert.equal(blockedInlinePut.status, 403);

            // Permitted Sub-Admin ("Manage Template Plans") customizes Pro plan specifically for modern-store
            const permittedUpdate = await fetch(`${adminBase}/templates/${modernTpl._id}/plans`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${permittedToken}`,
                },
                body: JSON.stringify({
                    planOverrides: {
                        pro: {
                            monthlyPricePaise: 89900,
                            yearlyPricePaise: 899900,
                            monthlyDurationDays: 60,
                            yearlyDurationDays: 400,
                            allowPaidTemplates: true,
                            templateLicenseType: "multi_site",
                            maxFreeTemplates: null,
                            maxStores: 5,
                            maxProducts: null,
                            gstRatePercent: 18,
                            gstMode: "exclusive",
                            allowSeo: true,
                            seoLevel: "advanced",
                            allowSubdomain: true,
                            allowCustomDomain: true,
                        },
                    },
                }),
            });
            assert.equal(permittedUpdate.status, 200);

            // Public template details for modern-store reflect custom Pro plan, while fashion-store stays default
            const [modernDetailsRes, fashionDetailsRes] = await Promise.all([
                fetch(`${publicBase}/modern-store`),
                fetch(`${publicBase}/fashion-store`),
            ]);
            assert.equal(modernDetailsRes.status, 200);
            assert.equal(fashionDetailsRes.status, 200);

            const modernPro = (await modernDetailsRes.json()).data.plans.find((p) => p.id === "pro");
            const fashionPro = (await fashionDetailsRes.json()).data.plans.find((p) => p.id === "pro");

            assert.equal(modernPro.monthlyPricePaise, 89900);
            assert.equal(modernPro.monthlyDurationDays, 60);
            assert.equal(modernPro.maxStores, 5);
            assert.equal(modernPro.gstRatePercent, 18);
            assert.equal(modernPro.gstMode, "exclusive");
            assert.equal(modernPro.allowCustomDomain, true);

            assert.equal(fashionPro.monthlyPricePaise, 49900);
            assert.equal(fashionPro.allowCustomDomain, false);

            // Checkout for modern-store uses per-template custom price & 18% exclusive GST
            const modernCheckout = await purchaseService.calculateCheckoutSummary(userAId, {
                templateId: "modern-store",
                plan: "pro",
                billingCycle: "monthly",
            });
            assert.equal(modernCheckout.pricing.planAmountPaise, 89900);
            assert.equal(modernCheckout.pricing.gstRatePercent, 18);
            assert.equal(modernCheckout.pricing.gstAmountPaise, Math.round(89900 * 0.18));
            assert.equal(modernCheckout.pricing.durationDays, 60);

            // Store built from modern-store on Pro inherits custom domain & 5-store limits via entitlementService
            const customProStore = await StoreConfig.create({
                userId: userAId,
                storeName: "Modern Custom Pro Store",
                templateId: "modern-store",
                plan: "pro",
                slug: "modern-custom-pro",
            });
            const ents = await entitlementService.getStoreEntitlements(customProStore._id, customProStore);
            assert.equal(ents.allowCustomDomain, true);
            assert.equal(ents.maxStores, 5);
            assert.equal(ents.gstRatePercent, 18);

            // Super Admin can reset modern-store plan overrides back to defaults
            const resetRes = await fetch(`${adminBase}/templates/${modernTpl._id}/plans`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${superToken}`,
                },
                body: JSON.stringify({ reset: true }),
            });
            assert.equal(resetRes.status, 200);
        } finally {
            modernTpl.planOverrides = {};
            resetPlanOverrides();
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    await test("15. GET /api/domains/overview returns template purchases with entitlements and connected domains", async () => {
        const jwt = require("jsonwebtoken");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";

        const userB = await User.findById(userBId);
        assert.ok(userB);

        const riyaStore = db.stores.find((s) => String(s.userId) === userBId);
        assert.ok(riyaStore);
        riyaStore.slug = "riya-tech";
        riyaStore.published = true;

        await StoreDomain.create({
            storeId: riyaStore._id,
            userId: userB._id,
            domain: "shop.riyatech.in",
            domainType: "custom",
            plan: "business_growth",
            status: "active",
            isVerified: true,
            isRoutingReady: true,
            isPrimary: true,
        });

        const userBToken = jwt.sign({ id: String(userB._id) }, process.env.JWT_SECRET);
        const userAToken = jwt.sign({ id: String(userAId) }, process.env.JWT_SECRET);

        const server = app.listen(0);
        const { port } = server.address();

        try {
            const [resB, resA] = await Promise.all([
                fetch(`http://127.0.0.1:${port}/api/domains/overview`, {
                    headers: { Cookie: `token=${userBToken}` },
                }),
                fetch(`http://127.0.0.1:${port}/api/domains/overview`, {
                    headers: { Cookie: `token=${userAToken}` },
                }),
            ]);

            assert.equal(resB.status, 200);
            const jsonB = await resB.json();
            assert.equal(jsonB.success, true);
            assert.ok(jsonB.data.items.length >= 1);

            const riyaEntry = jsonB.data.items.find(
                (it) => it.store && String(it.store.id) === String(riyaStore._id)
            );
            assert.ok(riyaEntry);
            assert.equal(riyaEntry.template.slug, "electronics-store");
            assert.equal(riyaEntry.entitlements.allowCustomDomain, true);
            assert.equal(riyaEntry.entitlements.allowSubdomain, true);
            assert.equal(riyaEntry.activeDomain, "shop.riyatech.in");
            assert.equal(riyaEntry.domains.length, 1);
            assert.equal(jsonB.data.summary.activeDomains, 1);

            // User A isolation: must not include User B's domains or stores
            assert.equal(resA.status, 200);
            const jsonA = await resA.json();
            assert.equal(
                jsonA.data.items.some((it) => it.activeDomain === "shop.riyatech.in"),
                false
            );
        } finally {
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    await test("16. Upgrading Starter store to Business Growth preserves custom store config and upgrades plan in place", async () => {
        const starterStore = db.stores.find(
            (s) => String(s.userId) === userAId && s.plan === "starter"
        );
        assert.ok(starterStore);

        // Customize store content before upgrading
        starterStore.slug = "bikas-upgraded-shop";
        starterStore.hero = { ...(starterStore.hero || {}), title: "Custom Business Hero Kept" };
        starterStore.products = { items: [{ name: "Signature Custom Item", price: "₹499" }] };
        starterStore.seo = { title: "Custom Store SEO Title" };

        const storeCountBefore = db.stores.length;

        const rCheckout = mockRes();
        await purchaseController.initiateCheckout(
            {
                user: { id: userAId },
                body: {
                    templateId: "modern-store",
                    plan: "business_growth",
                    billingCycle: "monthly",
                    storeId: String(starterStore._id),
                    upgradeOnly: true,
                },
            },
            rCheckout
        );
        assert.equal(rCheckout.code, 200);
        assert.equal(rCheckout.body.data.requiresPayment, true);
        assert.equal(rCheckout.body.data.pricing.templateAmountPaise, 0);
        assert.equal(rCheckout.body.data.pricing.planAmountPaise, 149900);
        assert.equal(rCheckout.body.data.pricing.upgradeOnly, true);

        const orderId = rCheckout.body.data.orderId;
        const sig = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${orderId}|pay_upgrade_1`)
            .digest("hex");

        const rVerify = mockRes();
        await purchaseController.verifyPurchasePayment(
            {
                user: { id: userAId },
                body: {
                    razorpay_order_id: orderId,
                    razorpay_payment_id: "pay_upgrade_1",
                    razorpay_signature: sig,
                },
            },
            rVerify
        );
        assert.equal(rVerify.code, 200);
        assert.equal(db.stores.length, storeCountBefore);

        const upgradedStore = rVerify.body.data.store;
        assert.equal(String(upgradedStore._id), String(starterStore._id));
        assert.equal(upgradedStore.plan, "business_growth");
        assert.equal(upgradedStore.slug, "bikas-upgraded-shop");
        assert.equal(upgradedStore.hero.title, "Custom Business Hero Kept");
        assert.equal(upgradedStore.products.items[0].name, "Signature Custom Item");
        assert.equal(upgradedStore.seo.title, "Custom Store SEO Title");

        const ents = await entitlementService.getStoreEntitlements(upgradedStore._id);
        assert.equal(ents.effectivePlan, "business_growth");
        assert.equal(ents.allowCustomDomain, true);

        const overview = await domainService.getUserDomainOverview(userAId);
        const matchingOverviewEntries = overview.items.filter(
            (i) => i.store && String(i.store.id) === String(starterStore._id)
        );
        assert.equal(matchingOverviewEntries.length, 1);
        assert.equal(matchingOverviewEntries[0].entitlements.effectivePlan, "business_growth");
    });

    await test("17. Subdomain requests notify Super Admin & authorized Sub-Admins, and admins can send notifications to specific users", async () => {
        const jwt = require("jsonwebtoken");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";

        const superAdmin = await User.findOne({ username: "plan_super_admin" });
        const unauthSub = await User.findOne({ username: "noperm_sub_1" });
        const viewOnlyNotifySub = await User.create({
            name: "Notify Viewer Sub",
            username: "notify_view_sub",
            email: "notifyview@example.com",
            role: "subadmin",
            status: "active",
            permissions: ["View Notifications"],
        });
        const manageNotifySub = await User.create({
            name: "Notify Manager Sub",
            username: "notify_mgr_sub",
            email: "notifymgr@example.com",
            role: "subadmin",
            status: "active",
            permissions: ["View Notifications", "Manage Notifications"],
        });

        const userA = await User.findById(userAId);
        const userAStore = db.stores.find(
            (s) => String(s.userId) === userAId && s.slug === "bikas-upgraded-shop"
        );
        assert.ok(superAdmin && unauthSub && userA && userAStore);

        const superToken = jwt.sign({ id: String(superAdmin._id) }, process.env.JWT_SECRET);
        const unauthSubToken = jwt.sign({ id: String(unauthSub._id) }, process.env.JWT_SECRET);
        const viewSubToken = jwt.sign({ id: String(viewOnlyNotifySub._id) }, process.env.JWT_SECRET);
        const manageSubToken = jwt.sign({ id: String(manageNotifySub._id) }, process.env.JWT_SECRET);
        const userAToken = jwt.sign({ id: String(userA._id) }, process.env.JWT_SECRET);

        const server = app.listen(0);
        const { port } = server.address();
        const base = `http://127.0.0.1:${port}/api`;

        try {
            // 1. Business owner requests a TANDAVV subdomain
            const regRes = await fetch(`${base}/domains/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${userAToken}`,
                },
                body: JSON.stringify({
                    domain: `${userAStore.slug}.tandavv.in`,
                    domainType: "subdomain",
                    storeId: String(userAStore._id),
                }),
            });
            assert.equal(regRes.status, 201);

            // Super Admin and both authorized Notification Sub-Admins received the subdomain_requested notification
            for (const recipient of [superAdmin, viewOnlyNotifySub, manageNotifySub]) {
                const inboxNote = db.notifications.find(
                    (n) =>
                        String(n.userId) === String(recipient._id) &&
                        n.type === "subdomain_requested"
                );
                assert.ok(inboxNote, `Expected subdomain_requested alert for ${recipient.username}`);
                assert.equal(inboxNote.metadata.domain, `${userAStore.slug}.tandavv.in`);
            }

            // Unauthorized Sub-Admin did NOT receive it and gets 403 on admin notification routes
            const unauthNote = db.notifications.find(
                (n) =>
                    String(n.userId) === String(unauthSub._id) &&
                    n.type === "subdomain_requested"
            );
            assert.equal(unauthNote, undefined);

            const blockedGet = await fetch(`${base}/admin/notifications`, {
                headers: { Cookie: `token=${unauthSubToken}` },
            });
            assert.equal(blockedGet.status, 403);

            // 2. View-only Notification Sub-Admin can view inbox and mark read, but cannot send notifications
            const viewInboxRes = await fetch(`${base}/admin/notifications?box=inbox`, {
                headers: { Cookie: `token=${viewSubToken}` },
            });
            assert.equal(viewInboxRes.status, 200);
            const viewInboxJson = await viewInboxRes.json();
            assert.ok(viewInboxJson.data.some((n) => n.type === "subdomain_requested"));

            const viewOnlySendBlocked = await fetch(`${base}/admin/notifications/send`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${viewSubToken}`,
                },
                body: JSON.stringify({
                    targetUserId: String(userA._id),
                    title: "Blocked Notice",
                    message: "Should be forbidden without Manage Notifications",
                }),
            });
            assert.equal(viewOnlySendBlocked.status, 403);

            // 3. Super Admin and Manage-Notifications Sub-Admin can list users and send notifications to specific users
            const usersLookup = await fetch(`${base}/admin/notifications/users?search=${encodeURIComponent(userA.email)}`, {
                headers: { Cookie: `token=${manageSubToken}` },
            });
            assert.equal(usersLookup.status, 200);
            const usersLookupJson = await usersLookup.json();
            assert.ok(usersLookupJson.data.some((u) => String(u._id) === String(userA._id)));

            const sendBySub = await fetch(`${base}/admin/notifications/send`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${manageSubToken}`,
                },
                body: JSON.stringify({
                    targetUserId: String(userA._id),
                    storeId: String(userAStore._id),
                    type: "domain_update",
                    title: "Subdomain Request Under Review",
                    message: "Your subdomain request is being processed.",
                }),
            });
            assert.equal(sendBySub.status, 201);

            const sendBySuper = await fetch(`${base}/admin/notifications/send`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${superToken}`,
                },
                body: JSON.stringify({
                    targetUserId: String(userA._id),
                    type: "custom_admin_notification",
                    title: "Account Update",
                    message: "Welcome to Business Growth!",
                }),
            });
            assert.equal(sendBySuper.status, 201);

            // 4. Target business user sees both notifications via GET /api/notifications
            const userNotifsRes = await fetch(`${base}/notifications`, {
                headers: { Cookie: `token=${userAToken}` },
            });
            assert.equal(userNotifsRes.status, 200);
            const userNotifsJson = await userNotifsRes.json();
            assert.ok(userNotifsJson.data.some((n) => n.title === "Subdomain Request Under Review"));
            assert.ok(userNotifsJson.data.some((n) => n.title === "Account Update"));
        } finally {
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    await test("18. Universal TANDAVV internal mail inbox across roles and custom domain admin header alerts", async () => {
        const jwt = require("jsonwebtoken");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";

        const superAdmin = await User.create({
            name: "Inbox Super Admin",
            email: "inbox-superadmin@tandavv.in",
            username: "inboxsuperadmin",
            password: "hashed-password",
            role: "superadmin",
            status: "active",
            permissions: [],
        });

        const regularSubAdmin = await User.create({
            name: "Catalog Sub Admin",
            email: "catalog-subadmin@tandavv.in",
            username: "catalogsubadmin",
            password: "hashed-password",
            role: "subadmin",
            adminTitle: "Catalog Ops",
            status: "active",
            permissions: ["View Users", "Use Tandavv Inbox"],
        });

        const merchantUser = await User.create({
            name: "Merchant One",
            email: "merchant1@tandavv-shop.in",
            username: "merchant1",
            password: "hashed-password",
            role: "user",
            status: "active",
        });

        const merchantStore = await StoreConfig.create({
            userId: merchantUser._id,
            storeName: "Merchant One Store",
            slug: "merchant-one-store",
            plan: "business_growth",
            status: "active",
        });

        const signFor = (u) =>
            jwt.sign(
                { id: String(u._id), role: u.role },
                process.env.JWT_SECRET,
                { expiresIn: "1h" }
            );

        const superToken = signFor(superAdmin);
        const subToken = signFor(regularSubAdmin);
        const userToken = signFor(merchantUser);

        const app = require("../app");
        const server = app.listen(0);
        const base = `http://127.0.0.1:${server.address().port}/api`;

        try {
            // 1. Registering a custom domain alerts Super Admin header inbox
            const customDomainRes = await fetch(`${base}/domains/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${userToken}`,
                },
                body: JSON.stringify({
                    storeId: String(merchantStore._id),
                    domain: "customstore.example.com",
                    domainType: "custom",
                }),
            });
            assert.equal(customDomainRes.status, 201);

            const superHeaderInbox = await fetch(`${base}/notifications?box=inbox&limit=8`, {
                headers: {
                    Cookie: `token=${superToken}`,
                    Origin: "https://admin.tandavv.in",
                },
            });
            assert.equal(superHeaderInbox.status, 200);
            assert.equal(
                superHeaderInbox.headers.get("access-control-allow-origin"),
                "https://admin.tandavv.in"
            );

            for (const portalOrigin of [
                "https://dashboard.tandavv.in",
                "https://inbox.tandavv.in",
            ]) {
                const portalCorsRes = await fetch(`${base}/notifications/unread-count`, {
                    headers: {
                        Cookie: `token=${userToken}`,
                        Origin: portalOrigin,
                    },
                });
                assert.equal(portalCorsRes.status, 200);
                assert.equal(
                    portalCorsRes.headers.get("access-control-allow-origin"),
                    portalOrigin
                );
            }

            const { RESERVED_SUBDOMAINS } = require("../utils/domainUtils");
            assert.ok(RESERVED_SUBDOMAINS.has("dashboard"));
            assert.ok(RESERVED_SUBDOMAINS.has("admin"));
            assert.ok(RESERVED_SUBDOMAINS.has("inbox"));
            const superHeaderJson = await superHeaderInbox.json();
            assert.ok(
                superHeaderJson.data.some(
                    (n) =>
                        n.type === "domain_requested" &&
                        n.metadata?.domain === "customstore.example.com"
                )
            );
            assert.ok(superHeaderJson.unreadCount >= 1);

            // 2. Merchant cannot send internal mail to an unregistered / external email address
            const externalBlocked = await fetch(`${base}/notifications/send`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${userToken}`,
                },
                body: JSON.stringify({
                    recipientIdentifier: "outsider@external-gmail.com",
                    subject: "Hello Outside",
                    message: "This must be rejected",
                }),
            });
            assert.equal(externalBlocked.status, 400);

            // 3. Recipients directory lists internal TANDAVV accounts (excluding self) including superadmin without explicit status
            const legacySuperAdmin = await User.create({
                name: "Legacy Super Admin",
                email: "legacy-super@tandavv.in",
                username: "legacysuper",
                password: "hashed-password",
                role: "superadmin",
                status: undefined,
                permissions: [],
            });
            const legacyRow = db.users.find((u) => String(u._id) === String(legacySuperAdmin._id));
            if (legacyRow) delete legacyRow.status;

            const recipientsRes = await fetch(
                `${base}/notifications/recipients?search=${encodeURIComponent("legacy-super")}`,
                {
                    headers: { Cookie: `token=${userToken}` },
                }
            );
            assert.equal(recipientsRes.status, 200);
            const recipientsJson = await recipientsRes.json();
            assert.ok(recipientsJson.data.some((r) => String(r._id) === String(legacySuperAdmin._id)));
            assert.ok(!recipientsJson.data.some((r) => String(r._id) === String(merchantUser._id)));

            // 4. Merchant sends TANDAVV internal mail to Sub-Admin (even without View Notifications perm)
            const userSendRes = await fetch(`${base}/notifications/send`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${userToken}`,
                },
                body: JSON.stringify({
                    recipientId: String(regularSubAdmin._id),
                    storeId: String(merchantStore._id),
                    subject: "Need Domain Verification Help",
                    message: "Please review our custom domain setup.",
                }),
            });
            assert.equal(userSendRes.status, 201);
            const sentMail = (await userSendRes.json()).data;
            assert.equal(sentMail.type, "internal_mail");

            // 5. Sub-Admin reads inbox via /api/notifications and replies to Merchant
            const subInboxRes = await fetch(`${base}/notifications?box=inbox`, {
                headers: { Cookie: `token=${subToken}` },
            });
            assert.equal(subInboxRes.status, 200);
            const subInboxJson = await subInboxRes.json();
            const received = subInboxJson.data.find(
                (n) => n.title === "Need Domain Verification Help"
            );
            assert.ok(received);

            const subReplyRes = await fetch(`${base}/notifications/send`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${subToken}`,
                },
                body: JSON.stringify({
                    recipientId: String(merchantUser._id),
                    subject: "Re: Need Domain Verification Help",
                    message: "We received your request and verified your record.",
                    replyToNotificationId: String(received._id),
                }),
            });
            assert.equal(subReplyRes.status, 201);

            // 6. Merchant sees reply in Inbox and Sub-Admin sees reply in Sent tab
            const [merchantInboxRes, subSentRes] = await Promise.all([
                fetch(`${base}/notifications?box=inbox`, {
                    headers: { Cookie: `token=${userToken}` },
                }),
                fetch(`${base}/notifications?box=sent`, {
                    headers: { Cookie: `token=${subToken}` },
                }),
            ]);
            assert.equal(merchantInboxRes.status, 200);
            assert.equal(subSentRes.status, 200);

            const merchantInboxJson = await merchantInboxRes.json();
            const subSentJson = await subSentRes.json();
            assert.ok(
                merchantInboxJson.data.some(
                    (n) => n.title === "Re: Need Domain Verification Help"
                )
            );
            assert.ok(
                subSentJson.data.some(
                    (n) => n.title === "Re: Need Domain Verification Help"
                )
            );

            // 7. CC (Carbon Copy) sends copy to internal CC recipients without duplicating Sent folder and rejects external CC
            const ccExternalBlocked = await fetch(`${base}/notifications/send`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${userToken}`,
                },
                body: JSON.stringify({
                    recipientId: String(regularSubAdmin._id),
                    ccIdentifiers: ["external-cc@gmail.com"],
                    subject: "Blocked CC Test",
                    message: "External CC must fail",
                }),
            });
            assert.equal(ccExternalBlocked.status, 400);

            const ccSendRes = await fetch(`${base}/notifications/send`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${userToken}`,
                },
                body: JSON.stringify({
                    recipientId: String(regularSubAdmin._id),
                    ccIds: [String(superAdmin._id)],
                    subject: "CC Escalation Check",
                    message: "Looping in Super Admin via CC.",
                }),
            });
            assert.equal(ccSendRes.status, 201);
            const ccSendJson = await ccSendRes.json();
            assert.equal(ccSendJson.data.metadata.cc.length, 1);
            assert.equal(String(ccSendJson.data.metadata.cc[0]._id), String(superAdmin._id));

            const [superCcInboxRes, userSentAfterCcRes] = await Promise.all([
                fetch(`${base}/notifications?box=inbox`, {
                    headers: { Cookie: `token=${superToken}` },
                }),
                fetch(`${base}/notifications?box=sent`, {
                    headers: { Cookie: `token=${userToken}` },
                }),
            ]);
            assert.equal(superCcInboxRes.status, 200);
            assert.equal(userSentAfterCcRes.status, 200);

            const superCcInboxJson = await superCcInboxRes.json();
            const ccDelivered = superCcInboxJson.data.find(
                (n) => n.title === "CC Escalation Check"
            );
            assert.ok(ccDelivered);
            assert.equal(ccDelivered.deliveryRole, "cc");
            assert.equal(ccDelivered.metadata.recipientEmail, regularSubAdmin.email);

            const userSentAfterCcJson = await userSentAfterCcRes.json();
            const sentMatches = userSentAfterCcJson.data.filter(
                (n) => n.title === "CC Escalation Check"
            );
            assert.equal(sentMatches.length, 1);
            assert.equal(sentMatches[0].metadata.cc.length, 1);

            // 8. Delete to Bin, search Bin, recover, bulk delete/recover, and permanent delete from Bin
            assert.ok(userSentAfterCcJson.storage);
            assert.equal(userSentAfterCcJson.storage.limitMb, 2048);
            const usedBeforeDelete = userSentAfterCcJson.storage.usedBytes;
            assert.ok(usedBeforeDelete > 0);

            // Moving a message out of Inbox transfers it into Bin rather than purging immediately
            const deleteInboxRes = await fetch(
                `${base}/notifications/${received._id}?box=inbox`,
                {
                    method: "DELETE",
                    headers: { Cookie: `token=${subToken}` },
                }
            );
            assert.equal(deleteInboxRes.status, 200);
            const deleteInboxJson = await deleteInboxRes.json();
            assert.equal(deleteInboxJson.movedToBin, true);
            assert.equal(deleteInboxJson.purged, false);

            const subInboxAfterDelete = await fetch(`${base}/notifications?box=inbox`, {
                headers: { Cookie: `token=${subToken}` },
            });
            const subInboxAfterJson = await subInboxAfterDelete.json();
            assert.ok(!subInboxAfterJson.data.some((n) => String(n._id) === String(received._id)));
            assert.ok((subInboxAfterJson.statistics?.binTotal || 0) >= 1);

            const subBinList = await fetch(`${base}/notifications?box=bin&search=${encodeURIComponent(received.title)}`, {
                headers: { Cookie: `token=${subToken}` },
            });
            assert.equal(subBinList.status, 200);
            const subBinJson = await subBinList.json();
            assert.ok(subBinJson.data.some((n) => String(n._id) === String(received._id)));

            // Sender still sees message in Sent until sender deletes it
            const senderSentStillHas = await fetch(`${base}/notifications?box=sent`, {
                headers: { Cookie: `token=${userToken}` },
            });
            const senderSentStillJson = await senderSentStillHas.json();
            assert.ok(senderSentStillJson.data.some((n) => String(n._id) === String(received._id)));

            // Recover specific message from Bin back to Inbox
            const recoverSingleRes = await fetch(
                `${base}/notifications/${received._id}/recover`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: `token=${subToken}`,
                    },
                    body: JSON.stringify({ box: "inbox" }),
                }
            );
            assert.equal(recoverSingleRes.status, 200);
            const subInboxAfterRecover = await fetch(`${base}/notifications?box=inbox`, {
                headers: { Cookie: `token=${subToken}` },
            });
            const subInboxRecoveredJson = await subInboxAfterRecover.json();
            assert.ok(subInboxRecoveredJson.data.some((n) => String(n._id) === String(received._id)));

            // Bulk delete selected messages from Inbox to Bin, then bulk recover them
            const bulkDeleteInboxRes = await fetch(`${base}/notifications/bulk-delete`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${subToken}`,
                },
                body: JSON.stringify({ ids: [received._id], box: "inbox" }),
            });
            assert.equal(bulkDeleteInboxRes.status, 200);
            const bulkDeleteInboxJson = await bulkDeleteInboxRes.json();
            assert.equal(bulkDeleteInboxJson.movedToBinCount, 1);

            const bulkRecoverRes = await fetch(`${base}/notifications/bulk-recover`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${subToken}`,
                },
                body: JSON.stringify({ ids: [received._id] }),
            });
            assert.equal(bulkRecoverRes.status, 200);
            const bulkRecoverJson = await bulkRecoverRes.json();
            assert.equal(bulkRecoverJson.count, 1);

            // Move both sides into Bin, then permanently delete from Bin to remove from DB and free quota
            await fetch(`${base}/notifications/${received._id}?box=inbox`, {
                method: "DELETE",
                headers: { Cookie: `token=${subToken}` },
            });
            await fetch(`${base}/notifications/bulk-delete`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${subToken}`,
                },
                body: JSON.stringify({ ids: [received._id], box: "bin", permanent: true }),
            });

            const deleteSentToBinRes = await fetch(
                `${base}/notifications/${received._id}?box=sent`,
                {
                    method: "DELETE",
                    headers: { Cookie: `token=${userToken}` },
                }
            );
            assert.equal(deleteSentToBinRes.status, 200);

            const deleteSentPermanentRes = await fetch(
                `${base}/notifications/${received._id}?box=bin&permanent=true`,
                {
                    method: "DELETE",
                    headers: { Cookie: `token=${userToken}` },
                }
            );
            assert.equal(deleteSentPermanentRes.status, 200);
            const deleteSentJson = await deleteSentPermanentRes.json();
            assert.equal(deleteSentJson.purged, true);
            assert.ok(deleteSentJson.storage.usedBytes < usedBeforeDelete);
            const purgedRecord = await Notification.findById(received._id);
            assert.equal(purgedRecord, null);

            // 9. Sub-Admin without "Use Tandavv Inbox" is blocked; Super Admin and Manage-Inbox Sub-Admin can change quota (up to 2 GB) and inbox permission
            const noInboxSub = await User.create({
                name: "No Inbox Sub Admin",
                email: "noinbox-sub@tandavv.in",
                username: "noinboxsub",
                password: "hashed-password",
                role: "subadmin",
                status: "active",
                permissions: ["View Users", "Manage Inbox Settings"],
            });
            const noInboxSubToken = signFor(noInboxSub);

            const subBlockedRes = await fetch(`${base}/notifications`, {
                headers: { Cookie: `token=${noInboxSubToken}` },
            });
            assert.equal(subBlockedRes.status, 403);

            // Reject quota > 2048 MB (2 GB)
            const overQuotaRes = await fetch(
                `${base}/admin/users/${merchantUser._id}/inbox-settings`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: `token=${noInboxSubToken}`,
                    },
                    body: JSON.stringify({ inboxStorageLimitMb: 4096 }),
                }
            );
            assert.equal(overQuotaRes.status, 400);

            // Sub-Admin with Manage Inbox Settings changes merchant quota to 512 MB and disables inbox permission
            const updateMerchantInboxRes = await fetch(
                `${base}/admin/users/${merchantUser._id}/inbox-settings`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: `token=${noInboxSubToken}`,
                    },
                    body: JSON.stringify({ inboxStorageLimitMb: 512, canUseInbox: false }),
                }
            );
            assert.equal(updateMerchantInboxRes.status, 200);
            const updatedInboxJson = await updateMerchantInboxRes.json();
            assert.equal(updatedInboxJson.data.inboxStorageLimitMb, 512);
            assert.equal(updatedInboxJson.data.canUseInbox, false);

            // Merchant is blocked when canUseInbox is false
            const merchantBlockedRes = await fetch(`${base}/notifications`, {
                headers: { Cookie: `token=${userToken}` },
            });
            assert.equal(merchantBlockedRes.status, 403);

            // Super Admin restores merchant inbox access & 2 GB quota
            const restoreMerchantRes = await fetch(
                `${base}/admin/users/${merchantUser._id}/inbox-settings`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: `token=${superToken}`,
                    },
                    body: JSON.stringify({ inboxStorageLimitMb: 2048, canUseInbox: true }),
                }
            );
            assert.equal(restoreMerchantRes.status, 200);
            const merchantRestoredRes = await fetch(`${base}/notifications`, {
                headers: { Cookie: `token=${userToken}` },
            });
            assert.equal(merchantRestoredRes.status, 200);
        } finally {
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    await test("19. GET /api/config/check-slug verifies uniqueness against existing stores and subdomains", async () => {
        const jwt = require("jsonwebtoken");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";

        const ownerA = await User.create({
            name: "Owner A",
            email: "ownera-slug@tandavv.in",
            username: "owneraslug",
            password: "hashed-password",
            role: "user",
            status: "active",
        });
        const ownerB = await User.create({
            name: "Owner B",
            email: "ownerb-slug@tandavv.in",
            username: "ownerbslug",
            password: "hashed-password",
            role: "user",
            status: "active",
        });

        const storeA = await StoreConfig.create({
            userId: ownerA._id,
            storeName: "Alpha Craft",
            slug: "alpha-craft",
            plan: "starter",
            published: true,
        });
        const storeB = await StoreConfig.create({
            userId: ownerB._id,
            storeName: "Beta Shop",
            plan: "starter",
            published: false,
        });
        await StoreDomain.create({
            userId: ownerA._id,
            storeId: storeA._id,
            plan: "pro",
            domain: "reserved-shop.tandavv.in",
            domainType: "subdomain",
            status: "pending",
        });

        const app = require("../app");
        const server = app.listen(0);
        const port = server.address().port;
        const base = `http://127.0.0.1:${port}/api`;
        const tokenA = jwt.sign({ id: String(ownerA._id), role: "user" }, process.env.JWT_SECRET);
        const tokenB = jwt.sign({ id: String(ownerB._id), role: "user" }, process.env.JWT_SECRET);

        try {
            // Taken slug should be unavailable for Store B
            const takenRes = await fetch(
                `${base}/config/check-slug?slug=alpha-craft&storeId=${storeB._id}`,
                { headers: { Cookie: `token=${tokenB}` } }
            );
            assert.equal(takenRes.status, 200);
            const takenJson = await takenRes.json();
            assert.equal(takenJson.available, false);

            // Same slug remains available for Store A itself
            const ownRes = await fetch(
                `${base}/config/check-slug?slug=alpha-craft&storeId=${storeA._id}`,
                { headers: { Cookie: `token=${tokenA}` } }
            );
            const ownJson = await ownRes.json();
            assert.equal(ownJson.available, true);

            // Subdomain claimed in StoreDomain blocks another store
            const domainTakenRes = await fetch(
                `${base}/config/check-slug?slug=reserved-shop&storeId=${storeB._id}`,
                { headers: { Cookie: `token=${tokenB}` } }
            );
            const domainTakenJson = await domainTakenRes.json();
            assert.equal(domainTakenJson.available, false);

            // Free slug is available
            const freeRes = await fetch(
                `${base}/config/check-slug?slug=fresh-brand-2026&storeId=${storeB._id}`,
                { headers: { Cookie: `token=${tokenB}` } }
            );
            const freeJson = await freeRes.json();
            assert.equal(freeJson.available, true);

            // Publishing Store B with taken slug rejects with 409
            const conflictPub = await fetch(`${base}/config/${storeB._id}/publish`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${tokenB}`,
                },
                body: JSON.stringify({ published: true, slug: "alpha-craft" }),
            });
            assert.equal(conflictPub.status, 409);

            // Publishing Store B with available slug succeeds
            const okPub = await fetch(`${base}/config/${storeB._id}/publish`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `token=${tokenB}`,
                },
                body: JSON.stringify({ published: true, slug: "fresh-brand-2026" }),
            });
            assert.equal(okPub.status, 200);
            const okPubJson = await okPub.json();
            assert.equal(okPubJson.data.slug, "fresh-brand-2026");
            assert.equal(okPubJson.data.published, true);
        } finally {
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    await test("20. Per-store customer signup/login isolates user databases by storeId, userId, and templateSlug", async () => {
        const jwt = require("jsonwebtoken");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";

        const merchant = await User.create({
            name: "Multi Store Merchant",
            email: "multi-merchant-auth@tandavv.in",
            username: "multimerchantauth",
            password: "hashed-password",
            role: "user",
            status: "active",
        });

        const storeA = await StoreConfig.create({
            userId: merchant._id,
            storeName: "Modern Fashion Hub",
            slug: "modern-fashion-hub",
            templateId: "modern-store",
            plan: "pro",
            published: true,
        });

        const storeB = await StoreConfig.create({
            userId: merchant._id,
            storeName: "Studio Creative Web",
            slug: "studio-creative-web",
            templateId: "creative-agency",
            plan: "business_growth",
            published: true,
        });

        const app = require("../app");
        const server = app.listen(0);
        const port = server.address().port;
        const base = `http://127.0.0.1:${port}/api`;
        const merchantToken = jwt.sign(
            { id: String(merchant._id), role: "user" },
            process.env.JWT_SECRET
        );

        try {
            // Public store metadata includes _id and templateId for storefront customer auth
            const pubRes = await fetch(`${base}/public/modern-fashion-hub`);
            assert.equal(pubRes.status, 200);
            const pubJson = await pubRes.json();
            assert.equal(String(pubJson.data._id), String(storeA._id));
            assert.equal(pubJson.data.templateId, "modern-store");

            // Same email registers independently on Store A and Store B using HTTP-only cookies (never returning raw tokens in JSON)
            const parseSetCookies = (res) => {
                const rawList =
                    typeof res.headers.getSetCookie === "function"
                        ? res.headers.getSetCookie()
                        : [];
                const map = {};
                for (const header of rawList) {
                    const first = String(header || "").split(";")[0] || "";
                    const eq = first.indexOf("=");
                    if (eq > 0) {
                        map[first.slice(0, eq).trim()] = {
                            value: first.slice(eq + 1).trim(),
                            raw: header,
                        };
                    }
                }
                return map;
            };

            const signupARes = await fetch(`${base}/store-auth/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    storeId: String(storeA._id),
                    name: "Riya Store A",
                    email: "visitor@example.com",
                    phone: "9999900001",
                    password: "PasswordA123",
                }),
            });
            assert.equal(signupARes.status, 201);
            const signupAJson = await signupARes.json();
            assert.equal(signupAJson.token, undefined);
            assert.equal(signupAJson.customer.storeId, String(storeA._id));
            assert.equal(signupAJson.customer.userId, String(merchant._id));
            assert.equal(signupAJson.customer.templateSlug, "modern-store");

            const cookiesA = parseSetCookies(signupARes);
            const accessNameA = `store_customer_access_${storeA._id}`;
            const refreshNameA = `store_customer_refresh_${storeA._id}`;
            assert.ok(cookiesA[accessNameA]?.value);
            assert.ok(cookiesA[refreshNameA]?.value);
            assert.ok(/HttpOnly/i.test(cookiesA[accessNameA].raw));
            assert.ok(/HttpOnly/i.test(cookiesA[refreshNameA].raw));

            const signupBRes = await fetch(`${base}/store-auth/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    storeId: String(storeB._id),
                    name: "Riya Store B",
                    email: "visitor@example.com",
                    password: "PasswordB456",
                }),
            });
            assert.equal(signupBRes.status, 201);
            const signupBJson = await signupBRes.json();
            assert.equal(signupBJson.token, undefined);
            assert.equal(signupBJson.customer.storeId, String(storeB._id));
            assert.equal(signupBJson.customer.userId, String(merchant._id));
            assert.equal(signupBJson.customer.templateSlug, "creative-agency");
            assert.notEqual(signupAJson.customer.id, signupBJson.customer.id);

            const cookiesB = parseSetCookies(signupBRes);
            const accessNameB = `store_customer_access_${storeB._id}`;
            assert.ok(cookiesB[accessNameB]?.value);

            // Store A cookie works on Store A, fails (401 missing store B cookie) on Store B
            const meARes = await fetch(`${base}/store-auth/me?storeId=${storeA._id}`, {
                headers: {
                    Cookie: `${accessNameA}=${cookiesA[accessNameA].value}`,
                },
            });
            assert.equal(meARes.status, 200);
            const meAJson = await meARes.json();
            assert.equal(meAJson.customer.name, "Riya Store A");

            const crossStoreRes = await fetch(`${base}/store-auth/me?storeId=${storeB._id}`, {
                headers: {
                    Cookie: `${accessNameA}=${cookiesA[accessNameA].value}`,
                },
            });
            assert.equal(crossStoreRes.status, 401);

            // Refresh token rotates access + refresh cookies and rejects reused old refresh token
            const refreshRes = await fetch(`${base}/store-auth/refresh`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `${refreshNameA}=${cookiesA[refreshNameA].value}`,
                },
                body: JSON.stringify({ storeId: String(storeA._id) }),
            });
            assert.equal(refreshRes.status, 200);
            const refreshJson = await refreshRes.json();
            assert.equal(refreshJson.customer.name, "Riya Store A");
            const rotatedCookiesA = parseSetCookies(refreshRes);
            assert.ok(rotatedCookiesA[accessNameA]?.value);
            assert.ok(rotatedCookiesA[refreshNameA]?.value);
            assert.notEqual(
                rotatedCookiesA[refreshNameA].value,
                cookiesA[refreshNameA].value
            );

            // Old refresh token is revoked immediately after rotation
            const reuseOldRefresh = await fetch(`${base}/store-auth/refresh`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `${refreshNameA}=${cookiesA[refreshNameA].value}`,
                },
                body: JSON.stringify({ storeId: String(storeA._id) }),
            });
            assert.equal(reuseOldRefresh.status, 401);

            // Logout revokes active refresh token and clears cookies
            const logoutARes = await fetch(`${base}/store-auth/logout`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `${refreshNameA}=${rotatedCookiesA[refreshNameA].value}`,
                },
                body: JSON.stringify({ storeId: String(storeA._id) }),
            });
            assert.equal(logoutARes.status, 200);

            const refreshAfterLogout = await fetch(`${base}/store-auth/refresh`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `${refreshNameA}=${rotatedCookiesA[refreshNameA].value}`,
                },
                body: JSON.stringify({ storeId: String(storeA._id) }),
            });
            assert.equal(refreshAfterLogout.status, 401);

            // Store A password fails on Store B; Store B password succeeds on Store B
            const wrongLoginB = await fetch(`${base}/store-auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    slug: "studio-creative-web",
                    email: "visitor@example.com",
                    password: "PasswordA123",
                }),
            });
            assert.equal(wrongLoginB.status, 401);

            const okLoginB = await fetch(`${base}/store-auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    slug: "studio-creative-web",
                    email: "visitor@example.com",
                    password: "PasswordB456",
                }),
            });
            assert.equal(okLoginB.status, 200);
            const okLoginBJson = await okLoginB.json();
            assert.equal(okLoginBJson.customer.name, "Riya Store B");
            assert.equal(okLoginBJson.customer.templateSlug, "creative-agency");

            // Merchant customer listing isolates customers per storeId
            const listARes = await fetch(
                `${base}/store-auth/customers?storeId=${storeA._id}`,
                { headers: { Cookie: `token=${merchantToken}` } }
            );
            assert.equal(listARes.status, 200);
            const listAJson = await listARes.json();
            assert.equal(listAJson.data.customers.length, 1);
            assert.equal(listAJson.data.customers[0].name, "Riya Store A");
            assert.equal(listAJson.data.customers[0].templateSlug, "modern-store");

            const listBRes = await fetch(
                `${base}/store-auth/customers?storeId=${storeB._id}`,
                { headers: { Cookie: `token=${merchantToken}` } }
            );
            assert.equal(listBRes.status, 200);
            const listBJson = await listBRes.json();
            assert.equal(listBJson.data.customers.length, 1);
            assert.equal(listBJson.data.customers[0].name, "Riya Store B");

            // Blocking customer in Store A blocks Store A login but keeps Store B working
            const blockARes = await fetch(
                `${base}/store-auth/customers/${signupAJson.customer.id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: `token=${merchantToken}`,
                    },
                    body: JSON.stringify({ status: "blocked" }),
                }
            );
            assert.equal(blockARes.status, 200);

            const blockedLoginA = await fetch(`${base}/store-auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    storeId: String(storeA._id),
                    email: "visitor@example.com",
                    password: "PasswordA123",
                }),
            });
            assert.equal(blockedLoginA.status, 403);

            const stillOkLoginB = await fetch(`${base}/store-auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    storeId: String(storeB._id),
                    email: "visitor@example.com",
                    password: "PasswordB456",
                }),
            });
            assert.equal(stillOkLoginB.status, 200);
        } finally {
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    await test("21. Platform TANDAVV user auth issues, rotates, and revokes HTTP-only refresh tokens", async () => {
        const bcrypt = require("bcryptjs");
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";

        const hashedPassword = await bcrypt.hash("MerchantPass123!", 10);
        const user = await User.create({
            name: "Platform Refresh User",
            email: "platform-refresh@tandavv.in",
            username: "platformrefreshuser",
            password: hashedPassword,
            role: "user",
            status: "active",
        });

        const app = require("../app");
        const server = app.listen(0);
        const port = server.address().port;
        const base = `http://127.0.0.1:${port}/api`;

        const parseSetCookies = (res) => {
            const rawList =
                typeof res.headers.getSetCookie === "function"
                    ? res.headers.getSetCookie()
                    : [];
            const map = {};
            for (const header of rawList) {
                const first = String(header || "").split(";")[0] || "";
                const eq = first.indexOf("=");
                if (eq > 0) {
                    map[first.slice(0, eq).trim()] = {
                        value: first.slice(eq + 1).trim(),
                        raw: header,
                    };
                }
            }
            return map;
        };

        try {
            // Login sets both HttpOnly `token` and `refresh_token` cookies
            const loginRes = await fetch(`${base}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: "platform-refresh@tandavv.in",
                    password: "MerchantPass123!",
                }),
            });
            assert.equal(loginRes.status, 200);
            const cookies = parseSetCookies(loginRes);
            assert.ok(cookies.token?.value);
            assert.ok(cookies.refresh_token?.value);
            assert.ok(/HttpOnly/i.test(cookies.token.raw));
            assert.ok(/HttpOnly/i.test(cookies.refresh_token.raw));

            // Access cookie accesses /auth/me; refresh_token swapped into `token` is rejected
            const meOk = await fetch(`${base}/auth/me`, {
                headers: { Cookie: `token=${cookies.token.value}` },
            });
            assert.equal(meOk.status, 200);

            const refreshAsAccess = await fetch(`${base}/auth/me`, {
                headers: { Cookie: `token=${cookies.refresh_token.value}` },
            });
            assert.equal(refreshAsAccess.status, 401);

            // POST /api/auth/refresh rotates both cookies cleanly
            const refreshRes = await fetch(`${base}/auth/refresh`, {
                method: "POST",
                headers: { Cookie: `refresh_token=${cookies.refresh_token.value}` },
            });
            assert.equal(refreshRes.status, 200);
            const refreshJson = await refreshRes.json();
            assert.equal(String(refreshJson.user.id), String(user._id));

            const rotated = parseSetCookies(refreshRes);
            assert.ok(rotated.token?.value);
            assert.ok(rotated.refresh_token?.value);
            assert.notEqual(rotated.refresh_token.value, cookies.refresh_token.value);

            const meAfterRefresh = await fetch(`${base}/auth/me`, {
                headers: { Cookie: `token=${rotated.token.value}` },
            });
            assert.equal(meAfterRefresh.status, 200);

            // Reusing the old refresh_token is rejected
            const reuseOld = await fetch(`${base}/auth/refresh`, {
                method: "POST",
                headers: { Cookie: `refresh_token=${cookies.refresh_token.value}` },
            });
            assert.equal(reuseOld.status, 401);

            // Logout revokes current refresh_token and clears cookies
            const logoutRes = await fetch(`${base}/auth/logout`, {
                method: "POST",
                headers: { Cookie: `refresh_token=${rotated.refresh_token.value}` },
            });
            assert.equal(logoutRes.status, 200);

            const refreshAfterLogout = await fetch(`${base}/auth/refresh`, {
                method: "POST",
                headers: { Cookie: `refresh_token=${rotated.refresh_token.value}` },
            });
            assert.equal(refreshAfterLogout.status, 401);
        } finally {
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    // 22. Plan-Based 50-Element Permission System & Downgrade Content Preservation
    await test("22. 50-element plan permissions gate Starter (10/50), Pro (40/50), Business (50/50) and preserve existing content on downgrade", async () => {
        const planFeatures = require("../config/planFeatures");
        assert.equal(planFeatures.ELEMENTS.length, 50);
        assert.equal(planFeatures.getElementAccessSummary("starter").maxElements, 10);
        assert.equal(planFeatures.getElementAccessSummary("pro").maxElements, 40);
        assert.equal(planFeatures.getElementAccessSummary("business_growth").maxElements, 50);

        const ownerId = oid();
        const starterStore = await StoreConfig.create({
            userId: ownerId,
            storeName: "Starter Element Store",
            plan: "starter",
            slug: `starter-el-${Date.now()}`,
        });

        // Basic element (heading) is allowed on Starter
        const basicSaved = await configService.updateConfig(
            String(ownerId),
            String(starterStore._id),
            {
                customSections: {
                    "element-1": {
                        type: "element",
                        kind: "heading",
                        libraryElementId: "heading",
                        data: { text: "Allowed Basic Heading" },
                    },
                },
            }
        );
        assert.equal(basicSaved.customSections["element-1"].data.text, "Allowed Basic Heading");

        // Pro element (product-grid) is blocked on Starter
        await assert.rejects(
            () =>
                configService.updateConfig(String(ownerId), String(starterStore._id), {
                    customSections: {
                        ...basicSaved.customSections,
                        "element-2": {
                            type: "element",
                            kind: "commerce_widget",
                            libraryElementId: "product-grid",
                            data: { widgetType: "product-grid" },
                        },
                    },
                }),
            (err) => err.status === 403 && err.extra?.code === "ELEMENT_PLAN_RESTRICTED"
        );

        // Business Growth store allows premium element (mega-menu)
        const bizStore = await StoreConfig.create({
            userId: ownerId,
            storeName: "Biz Element Store",
            plan: "business_growth",
            slug: `biz-el-${Date.now()}`,
        });

        const bizSaved = await configService.updateConfig(String(ownerId), String(bizStore._id), {
            customSections: {
                "element-mega": {
                    type: "element",
                    kind: "interactive_widget",
                    libraryElementId: "mega-menu",
                    data: { widgetType: "mega-menu", title: "Existing Mega Menu" },
                },
            },
        });
        assert.equal(bizSaved.customSections["element-mega"].data.title, "Existing Mega Menu");

        // Simulate downgrade to Starter: existing mega-menu stays editable & preserved,
        // while inserting a NEW restricted element (countdown-timer) is blocked.
        bizStore.plan = "starter";
        const preservedEdit = await configService.updateConfig(
            String(ownerId),
            String(bizStore._id),
            {
                customSections: {
                    "element-mega": {
                        ...bizSaved.customSections["element-mega"],
                        data: { widgetType: "mega-menu", title: "Updated Existing Mega Menu" },
                    },
                },
            }
        );
        assert.equal(
            preservedEdit.customSections["element-mega"].data.title,
            "Updated Existing Mega Menu"
        );

        await assert.rejects(
            () =>
                configService.updateConfig(String(ownerId), String(bizStore._id), {
                    customSections: {
                        ...preservedEdit.customSections,
                        "countdown-1": {
                            type: "countdown",
                            libraryElementId: "countdown-timer",
                            heading: "Flash Sale",
                        },
                    },
                }),
            (err) => err.status === 403 && err.extra?.code === "ELEMENT_PLAN_RESTRICTED"
        );
    });

    // 23. Merchant Team Creation, RBAC Access Control & Merchant-Only Authorization Modification
    await test("23. Merchant creates team members with RBAC permissions and only merchant can modify authorizations", async () => {
        const merchantId = oid();
        await User.create({
            _id: merchantId,
            name: "Merchant Owner",
            username: `merchant_${Date.now()}`,
            email: `merchant_${Date.now()}@example.com`,
            password: "hashed_owner_pw",
            role: "user",
        });

        const merchantStore = await StoreConfig.create({
            userId: merchantId,
            storeName: "Merchant Craft Co",
            plan: "starter",
            slug: `merchant-craft-${Date.now()}`,
            products: {
                sectionTitle: "Catalog",
                items: [{ name: "Existing Mug", price: "₹499", status: "active" }],
            },
        });

        const employeeEmail = `staff_${Date.now()}@merchantcraft.example`;

        // Merchant creates a new team member with login password and specific RBAC permissions
        const rCreate = mockRes();
        await teamController.inviteEmployee(
            {
                user: { id: String(merchantId) },
                body: {
                    storeId: String(merchantStore._id),
                    name: "Riya Staff",
                    email: employeeEmail,
                    password: "StaffPass123",
                    role: "manager",
                    permissions: ["dashboard.view", "products.view", "products.create", "team.view"],
                },
            },
            rCreate
        );
        assert.equal(rCreate.code, 201);
        const createdMember = rCreate.body.data;
        const staffUserId = String(createdMember.userId._id || createdMember.userId);
        assert.equal(createdMember.role, "manager");
        assert.equal(createdMember.customPermissionsConfigured, true);

        // Team member can immediately authenticate with merchant-created credentials
        const rStaffLogin = mockRes();
        await authController.loginUser(
            { body: { email: employeeEmail, password: "StaffPass123" } },
            rStaffLogin
        );
        assert.equal(rStaffLogin.code, 200);
        assert.equal(String(rStaffLogin.body.user.id), staffUserId);

        // Team member sees shared store via getAllStores / getConfig with RBAC metadata
        const staffStores = await configService.getAllStores(staffUserId);
        assert.equal(staffStores.length, 1);
        assert.equal(staffStores[0].isStoreOwner, false);
        assert.equal(staffStores[0].accessRole, "manager");
        assert.ok(staffStores[0].accessPermissions.includes("products.create"));
        assert.ok(!staffStores[0].accessPermissions.includes("website.edit"));

        // Team member CAN add a product (products.create granted)
        const savedProducts = await configService.updateConfig(
            staffUserId,
            String(merchantStore._id),
            {
                products: {
                    sectionTitle: "Catalog",
                    items: [
                        { name: "Existing Mug", price: "₹499", status: "active" },
                        { name: "New Tote Bag", price: "₹899", status: "active" },
                    ],
                },
            }
        );
        assert.equal(savedProducts.products.items.length, 2);

        // Team member CANNOT edit website layout (website.edit NOT granted) -> 403
        await assert.rejects(
            () =>
                configService.updateConfig(staffUserId, String(merchantStore._id), {
                    hero: { title: "Unauthorized Hero Edit" },
                }),
            (err) => err.status === 403
        );

        // Escalate member role to admin via merchant, then verify EVEN an admin member CANNOT modify team or authorizations
        const prevSecret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "phase1-test-secret-phase1-test-secret";
        const server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        const base = `http://127.0.0.1:${server.address().port}/api`;
        try {
            const adminUpdateRes = mockRes();
            await teamController.updateMemberRole(
                {
                    user: { id: String(merchantId) },
                    params: { memberId: String(createdMember._id) },
                    body: {
                        storeId: String(merchantStore._id),
                        role: "admin",
                        permissions: [
                            "dashboard.view",
                            "website.edit",
                            "products.view",
                            "team.view",
                        ],
                    },
                },
                adminUpdateRes
            );
            assert.equal(adminUpdateRes.code, 200);
            assert.ok(adminUpdateRes.body.data.effectivePermissions.includes("website.edit"));
            assert.ok(!adminUpdateRes.body.data.effectivePermissions.includes("products.create"));

            // Updated permission now allows website.edit while revoked products.create blocks adding products
            const updatedHero = await configService.updateConfig(
                staffUserId,
                String(merchantStore._id),
                { hero: { title: "Authorized Manager Hero" } }
            );
            assert.equal(updatedHero.hero.title, "Authorized Manager Hero");

            // Now test HTTP routes: staff user logs in over HTTP -> can GET /team?storeId=...,
            // CANNOT POST /team/invite, PUT /team/:id, or DELETE /team/:id even with role=admin
            const loginHttp = await fetch(`${base}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: employeeEmail, password: "StaffPass123" }),
            });
            assert.equal(loginHttp.status, 200);
            const setCookies = loginHttp.headers.getSetCookie
                ? loginHttp.headers.getSetCookie()
                : [];
            const staffCookieHeader = setCookies.map((c) => c.split(";")[0]).join("; ");

            const teamViewRes = await fetch(
                `${base}/team?storeId=${String(merchantStore._id)}`,
                { headers: { Cookie: staffCookieHeader } }
            );
            assert.equal(teamViewRes.status, 200);

            const memberInviteRes = await fetch(`${base}/team/invite`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: staffCookieHeader,
                },
                body: JSON.stringify({
                    storeId: String(merchantStore._id),
                    name: "Blocked Rogue",
                    email: "rogue@example.com",
                    password: "password123",
                    role: "viewer",
                }),
            });
            assert.equal(memberInviteRes.status, 403);

            const memberEditRes = await fetch(
                `${base}/team/${String(createdMember._id)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Cookie: staffCookieHeader,
                    },
                    body: JSON.stringify({
                        storeId: String(merchantStore._id),
                        permissions: ["products.delete"],
                    }),
                }
            );
            assert.equal(memberEditRes.status, 403);

            const memberDelRes = await fetch(
                `${base}/team/${String(createdMember._id)}?storeId=${String(merchantStore._id)}`,
                {
                    method: "DELETE",
                    headers: { Cookie: staffCookieHeader },
                }
            );
            assert.equal(memberDelRes.status, 403);

            // Merchant owner CAN remove team member via HTTP
            const ownerTokenCookie = `token=${require("jsonwebtoken").sign(
                { id: String(merchantId), role: "user" },
                process.env.JWT_SECRET,
                { expiresIn: "1h" }
            )}`;
            const ownerDelRes = await fetch(
                `${base}/team/${String(createdMember._id)}?storeId=${String(merchantStore._id)}`,
                {
                    method: "DELETE",
                    headers: { Cookie: ownerTokenCookie },
                }
            );
            assert.equal(ownerDelRes.status, 200);
        } finally {
            await new Promise((resolve) => server.close(resolve));
            if (prevSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = prevSecret;
        }
    });

    // 24. Scoped TANDAVV Inbox: Team members scoped strictly to their own Merchant + Team; Merchants scoped to their Team + Tandavv Employee + Super Admin
    await test("24. Inbox isolates team member messaging to own merchant team and scopes merchant inbox to own team, subadmin & superadmin", async () => {
        const notifSvc = require("../services/notificationService");
        const teamSvc = require("../services/teamService");

        const superU = await User.create({
            name: "Scoped Super",
            username: `scoped_super_${Date.now()}`,
            email: `scoped-super-${Date.now()}@tandavv.in`,
            password: "hashed",
            role: "superadmin",
            status: "active",
        });
        const empU = await User.create({
            name: "Scoped Tandavv Employee",
            username: `scoped_emp_${Date.now()}`,
            email: `scoped-emp-${Date.now()}@tandavv.in`,
            password: "hashed",
            role: "subadmin",
            adminTitle: "Tandavv Employee",
            status: "active",
        });

        const merchA = await User.create({
            name: "Merchant Alpha",
            username: `merch_a_${Date.now()}`,
            email: `merch-a-${Date.now()}@shop.example`,
            password: "hashed",
            role: "user",
            status: "active",
        });
        const merchB = await User.create({
            name: "Merchant Beta",
            username: `merch_b_${Date.now()}`,
            email: `merch-b-${Date.now()}@shop.example`,
            password: "hashed",
            role: "user",
            status: "active",
        });

        const storeA = await StoreConfig.create({
            userId: merchA._id,
            storeName: "Alpha Store",
            slug: `alpha-inbox-${Date.now()}`,
        });
        const storeB = await StoreConfig.create({
            userId: merchB._id,
            storeName: "Beta Store",
            slug: `beta-inbox-${Date.now()}`,
        });

        const mA1 = await teamSvc.inviteEmployee({
            storeId: String(storeA._id),
            name: "Alpha Staff 1",
            email: `a1-${Date.now()}@alpha.example`,
            password: "password123",
            role: "employee",
            invitedBy: String(merchA._id),
        });
        const mA2 = await teamSvc.inviteEmployee({
            storeId: String(storeA._id),
            name: "Alpha Staff 2",
            email: `a2-${Date.now()}@alpha.example`,
            password: "password123",
            role: "manager",
            invitedBy: String(merchA._id),
        });
        const mB1 = await teamSvc.inviteEmployee({
            storeId: String(storeB._id),
            name: "Beta Staff 1",
            email: `b1-${Date.now()}@beta.example`,
            password: "password123",
            role: "employee",
            invitedBy: String(merchB._id),
        });

        const a1Id = String(mA1.userId._id || mA1.userId);
        const a2Id = String(mA2.userId._id || mA2.userId);
        const b1Id = String(mB1.userId._id || mB1.userId);

        // Merchant A sees own team (A1, A2) + Tandavv Employee + Super Admin; NOT Merchant B or B1
        const merchARecipients = await notifSvc.listInternalRecipients(String(merchA._id), {
            limit: 50,
        });
        const merchAIds = new Set(merchARecipients.map((u) => String(u._id)));
        assert.ok(merchAIds.has(a1Id));
        assert.ok(merchAIds.has(a2Id));
        assert.ok(merchAIds.has(String(empU._id)));
        assert.ok(merchAIds.has(String(superU._id)));
        assert.ok(!merchAIds.has(String(merchB._id)));
        assert.ok(!merchAIds.has(b1Id));

        // Merchant A CANNOT send mail to Merchant B or Merchant B's team member
        await assert.rejects(
            () =>
                notifSvc.sendInternalMail(String(merchA._id), {
                    recipientId: b1Id,
                    subject: "Cross-tenant block",
                    message: "Must fail",
                }),
            (err) => err.status === 403
        );

        // Team member A1 sees ONLY Merchant A and fellow team member A2
        const a1Recipients = await notifSvc.listInternalRecipients(a1Id, { limit: 50 });
        const a1Ids = new Set(a1Recipients.map((u) => String(u._id)));
        assert.ok(a1Ids.has(String(merchA._id)));
        assert.ok(a1Ids.has(a2Id));
        assert.ok(!a1Ids.has(b1Id));
        assert.ok(!a1Ids.has(String(merchB._id)));
        assert.ok(!a1Ids.has(String(empU._id)));
        assert.ok(!a1Ids.has(String(superU._id)));

        // Team member A1 CAN message Merchant A and CC fellow team member A2
        const okMail = await notifSvc.sendInternalMail(a1Id, {
            recipientId: String(merchA._id),
            ccIds: [a2Id],
            subject: "Shift Update",
            message: "Restocked inventory for Alpha Store.",
        });
        assert.equal(okMail.type, "internal_mail");

        // Team member A1 CANNOT message Team member B1 (other merchant's team)
        await assert.rejects(
            () =>
                notifSvc.sendInternalMail(a1Id, {
                    recipientId: b1Id,
                    subject: "Forbidden Peer",
                    message: "Must reject cross-merchant staff message",
                }),
            (err) => err.status === 403
        );
    });

    console.log(results.join("\n"));
    console.log(`\n${passed}/${results.length} Phase 1 checks passed`);
})();
